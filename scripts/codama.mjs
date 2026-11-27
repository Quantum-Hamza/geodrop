// Generates the typed Kit client for the Geodrop program from its Anchor IDL.
// Run after `anchor build`: node scripts/codama.mjs
import { createFromRoot } from 'codama'
import { rootNodeFromAnchor } from '@codama/nodes-from-anchor'
import { renderVisitor } from '@codama/renderers-js'
import { cpSync, readFileSync, rmSync } from 'node:fs'

const idl = JSON.parse(readFileSync(new URL('../anchor/target/idl/geodrop_program.json', import.meta.url), 'utf8'))
const out = new URL('../src/generated/geodrop', import.meta.url).pathname
const tmp = new URL('../node_modules/.codama-geodrop', import.meta.url).pathname

await createFromRoot(rootNodeFromAnchor(idl)).accept(
  renderVisitor(tmp, { formatCode: false, deleteFolderBeforeRendering: true }),
)
// The renderer emits a whole package; the app only needs the generated sources.
rmSync(out, { force: true, recursive: true })
cpSync(`${tmp}/src/generated`, out, { recursive: true })
console.log('Generated src/generated/geodrop')
