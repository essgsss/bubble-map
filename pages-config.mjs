/** Convert configure-pages' public base_url to the canonical URL used in share links.
 * Works for user sites, project sites, and custom HTTPS domains. */
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export function normalizePagesUrl(value) {
  let url;
  try { url = new URL(String(value || '').trim()); }
  catch { throw new Error('GitHub Pages did not return a valid website address. Enable Pages with GitHub Actions in repository settings.'); }
  if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash)
    throw new Error('The public GitHub Pages address must use HTTPS and contain no credentials, query or fragment. Enable HTTPS in Pages settings.');
  url.pathname = url.pathname.replace(/\/+$/, '') + '/';
  return url.href;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try {
    const url = normalizePagesUrl(process.env.PAGES_BASE_URL);
    if (!process.env.GITHUB_ENV) throw new Error('GITHUB_ENV is missing; run this configuration step inside GitHub Actions.');
    appendFileSync(process.env.GITHUB_ENV, 'VITE_PUBLIC_SITE_URL=' + url + '\n', 'utf8');
    console.log('Public share-link address: ' + url);
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}
