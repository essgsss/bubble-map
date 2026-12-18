/** Copy only on an explicit user gesture. Success means a browser confirmed the copy.
 * The input remains selectable when both clipboard mechanisms are unavailable. */
export async function copyLink(input: HTMLInputElement): Promise<'copied' | 'selected'> {
  const select = () => {
    input.focus({ preventScroll: true });
    input.select();
    input.setSelectionRange(0, input.value.length);
  };
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(input.value); return 'copied'; }
  } catch { /* permissions, embedded browsers, or non-secure context */ }
  select();
  try { if (document.execCommand('copy')) return 'copied'; } catch { /* browser disallows it */ }
  return 'selected';
}
