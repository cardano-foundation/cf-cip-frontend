// rehype-sanitize prefixes every id and name in a document's HTML (and the
// aria references to them) with this, as GitHub does, so author HTML cannot
// shadow globals the page's scripts read (an id="__next_f" would break
// hydration). See lib/rehype-user-content-ids.ts.
export const USER_CONTENT_PREFIX = 'user-content-'
