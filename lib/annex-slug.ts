// URL segment of an annex page, from the annex file's path inside its
// document directory as stored in content/ (upstream README.md is page.md):
//   'endpoints.md'                    -> 'endpoints'
//   'CPD/page.md'                     -> 'CPD'   (subdirectory README)
//   'test-vectors/test-vector-1.md'   -> 'test-vectors-test-vector-1'
// Subdirectory READMEs keep the directory name, as before; other files in a
// subdirectory include their own name, so files sharing a directory no longer
// collide on one URL.
export function annexParam(relativePath: string): string {
  const parts = relativePath.split('/').filter(Boolean)
  const file = parts.pop()!.replace(/\.md$/i, '')
  if (parts.length === 0) return file
  const dir = parts[parts.length - 1]
  return file === 'page' || file.toUpperCase() === 'README'
    ? dir
    : `${dir}-${file}`
}

// Old single-file CIPs left a 'CIP-NNNN.md' stub that only says
// 'Moved to [CIP-NNNN/README.md](./README.md).' These are not published as
// pages; links to them point at the document itself.
// Keep in sync with scripts/checkContent.mjs
export const MOVED_STUB = /^Moved to \[[^\]]*\]\(\.\/README\.md\)\.?$/i

export function isMovedStub(markdown: string): boolean {
  return MOVED_STUB.test(markdown.trim())
}
