/* Read-only share links, stored in Supabase.
 *
 * Link format:  <site address>#view-<share id>-<key>
 *   share id  96-bit random. Names the row in public.map_shares.
 *   key       256-bit random. Decrypts the snapshot (AES-GCM). It travels in the link;
 *             the owner's copy is in the same row, readable only by the owner (RLS), so the
 *             link can be copied from any device the owner signs in on.
 *
 * Who can do what (enforced by the database, not by hiding buttons):
 *   owner    create / update / turn off / replace the link for their own maps (RLS on map_shares)
 *   visitor  can only call get_shared_map(share id), which returns that one encrypted snapshot.
 *            Visitors cannot read, list or change any table, and they never sign in.
 *
 * One active link per map (unique map_id). "New link" atomically replaces the row’s id and key
 * with a new id and key, so the old link stops working at once.
 * Photos are copied to the public bucket shared-assets under random names that appear only
 * inside the encrypted snapshot.
 */
import { supabase, explain, randomName, BUCKET_SHARED } from './supabase';
import { requireUserId } from './auth';

export interface ShareState {
  id: string; key: string; mapId: string;
  photos: Record<string, string>; // photo id → path in shared-assets
  contentHash: string; createdAt: number; updatedAt: number;
}

/* ---------- crypto (Web Crypto, AES-GCM 256) ---------- */
const hex = (b: Uint8Array) => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
const unhex = (s: string) => Uint8Array.from((s.match(/../g) || []).map(h => parseInt(h, 16)));
const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000) as unknown as number[]); return btoa(s); };
const unb64 = (s: string) => { const bin = atob(s), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return a; };
export const newShareId = () => hex(crypto.getRandomValues(new Uint8Array(12)));
export const newShareKey = () => hex(crypto.getRandomValues(new Uint8Array(32)));
function requireSecureCrypto() {
  if (!globalThis.crypto?.subtle) throw new Error('Secure sharing requires HTTPS (or localhost for testing). Open the published HTTPS site and try again.');
}
const cryptoKey = (k: string) => { requireSecureCrypto(); return crypto.subtle.importKey('raw', unhex(k), 'AES-GCM', false, ['encrypt', 'decrypt']); };
export async function seal(obj: unknown, key: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cryptoKey(key), new TextEncoder().encode(JSON.stringify(obj))));
  return JSON.stringify({ v: 1, alg: 'AES-GCM', iv: b64(iv), data: b64(ct) });
}
export async function unseal(text: string, key: string): Promise<any> {
  const o = JSON.parse(text);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, await cryptoKey(key), unb64(o.data));
  return JSON.parse(new TextDecoder().decode(pt));
}

/* ---------- addresses ---------- */
export const VIEW_HASH = /^#view-([0-9a-f]{24})-([0-9a-f]{64})$/;
export function parseViewHash(h: string) { const m = h.match(VIEW_HASH); return m ? { id: m[1], key: m[2] } : null; }
/** The link always points at the site's own address (no #, no ?code…). */
export function shareBaseUrl(): URL {
  const configured = (import.meta.env.VITE_PUBLIC_SITE_URL || '').trim();
  const url = configured ? new URL(configured) : new URL(location.href);
  if (configured && (url.protocol !== 'https:' || url.username || url.password)) throw new Error('VITE_PUBLIC_SITE_URL must be the public HTTPS site address.');
  url.search = ''; url.hash = '';
  return url;
}
export function shareUrl(id: string, key: string) {
  const url = shareBaseUrl(); url.hash = `view-${id}-${key}`; return url.href;
}
export function shareAddressWarning(): string {
  const url = shareBaseUrl();
  const h = url.hostname;
  if (url.protocol !== 'https:' || /^(localhost|127\.|0\.0\.0\.0|\[::1\]|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h))
    return 'This is a local or non-HTTPS address. Other devices may not be able to open it. Open the deployed GitHub Pages site to create links that other devices can open.';
  return '';
}

/* ---------- owner ---------- */
const toState = (r: any): ShareState => ({
  id: r.id, key: r.link_key, mapId: r.map_id, photos: r.photos || {}, contentHash: r.content_hash || '',
  createdAt: Date.parse(r.created_at), updatedAt: Date.parse(r.updated_at),
});

/** The map's active link, or null. */
export async function getShare(mapId: string): Promise<ShareState | null> {
  await requireUserId();
  const { data, error } = await supabase().from('map_shares').select('id,link_key,map_id,photos,content_hash,created_at,updated_at').eq('map_id', mapId).maybeSingle();
  if (error) throw explain(error, 'Checking the share link');
  return data ? toState(data) : null;
}

/** Ids of the signed-in owner's maps that have an active link (for the home page). */
export async function sharedMapIds(): Promise<Set<string>> {
  await requireUserId();
  const { data, error } = await supabase().from('map_shares').select('map_id');
  if (error) throw explain(error, 'Checking share links');
  return new Set((data || []).map((r: any) => r.map_id));
}

/** Insert a new link, or update/rotate the current row in one database statement.
 * Never revoke before committing a replacement. The previous id is a concurrency guard. */
export async function writeShare(st: ShareState, sealed: string, previous: ShareState | null): Promise<void> {
  const uid = await requireUserId();
  const row = {
    id: st.id, map_id: st.mapId, owner_id: uid, link_key: st.key, sealed, photos: st.photos, content_hash: st.contentHash,
    created_at: new Date(st.createdAt).toISOString(), updated_at: new Date(st.updatedAt).toISOString(),
  };
  const table = supabase().from('map_shares');
  const query = previous
    ? table.update(row).eq('id', previous.id).eq('map_id', st.mapId)
        .eq('updated_at', new Date(previous.updatedAt).toISOString())
    : table.insert(row);
  const { data, error } = await query.select('id').single();
  if (error?.code === '23505' || error?.code === 'PGRST116')
    throw new Error('The share link changed on another device. Close and reopen sharing to load the current link.');
  if (error) throw explain(error, 'Publishing the shared map');
  if (data?.id !== st.id) throw new Error('The share link could not be confirmed. Reopen sharing and try again.');
}

/** Turns a link off: deletes its row (the link stops working at once), then its photo copies. */
export async function deleteShare(st: Pick<ShareState, 'id' | 'photos' | 'updatedAt'>): Promise<void> {
  await requireUserId();
  const { error } = await supabase().from('map_shares').delete().eq('id', st.id).eq('updated_at',new Date(st.updatedAt).toISOString()).select('id').single();
  if(error?.code==='PGRST116')throw new Error('The link changed on another device. Check the current link and try again.');
  if (error) throw explain(error, 'Turning off the link');
  await deleteSharedPhotos(Object.values(st.photos || {}));
}

export async function uploadSharedPhoto(blob: Blob): Promise<string> {
  const uid = await requireUserId();
  const ext = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' } as Record<string, string>)[blob.type] || 'img';
  const path = `${uid}/${randomName()}.${ext}`;
  const { error } = await supabase().storage.from(BUCKET_SHARED).upload(path, blob, { contentType: blob.type, upsert: false });
  if (error) throw explain(error, 'Uploading a photo');
  return path;
}

export async function deleteSharedPhotos(paths: string[]): Promise<void> {
  if (!paths.length) return;
  try { await supabase().storage.from(BUCKET_SHARED).remove(paths); } catch { /* already gone */ }
}

/* ---------- visitor ---------- */
export const sharedPhotoUrl = (path: string) => supabase().storage.from(BUCKET_SHARED).getPublicUrl(path).data.publicUrl;

/** The encrypted snapshot for a link; null when the link was turned off or never existed. */
export async function readSnapshot(id: string): Promise<string | null> {
  const { data, error } = await supabase().rpc('get_shared_map', { p_id: id });
  if (error) throw explain(error, 'Opening the shared map');
  return typeof data === 'string' ? data : null;
}
