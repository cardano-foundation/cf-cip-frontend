import fs from 'fs'
import path from 'path'

// Serves the machine-readable files that ship with each CIP (JSON Schemas,
// CDDL, JSON-LD, registries) from this site, at the legacy path
// /cips/cip<N>/<file>. CIPs declare these URLs themselves, e.g. CIP-0057's
// schemas use $id https://cips.cardano.org/cips/cip57/schemas/plutus-blueprint.json,
// and blueprint tooling writes that URL into every generated plutus.json.
//
// Only inert data formats are copied: images and SVGs stay on GitHub, because
// anything that can carry script must not be served from this origin.
const SOURCE = './content/cip'
const TARGET = './public/cips'
const EXTENSIONS = new Set(['.json', '.jsonld', '.cddl', '.nq', '.csv', '.txt'])

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name)
    return entry.isDirectory() ? walk(full) : [full]
  })
}

fs.rmSync(TARGET, { recursive: true, force: true })

let copied = 0
if (fs.existsSync(SOURCE)) {
  for (const dirName of fs.readdirSync(SOURCE)) {
    const match = dirName.match(/^CIP-(\d+)$/)
    if (!match) continue
    const legacyDir = `cip${parseInt(match[1], 10)}`
    for (const file of walk(path.join(SOURCE, dirName))) {
      if (!EXTENSIONS.has(path.extname(file).toLowerCase())) continue
      const relative = path.relative(path.join(SOURCE, dirName), file)
      const destination = path.join(TARGET, legacyDir, relative)
      fs.mkdirSync(path.dirname(destination), { recursive: true })
      fs.copyFileSync(file, destination)
      copied++
    }
  }
}

console.log(`Copied ${copied} specification files to ${TARGET}.`)
