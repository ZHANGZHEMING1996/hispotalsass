import { build } from 'esbuild'
import { tmpdir } from 'os'
import { join } from 'path'
import { pathToFileURL } from 'url'

const out = join(tmpdir(), 'provinces_dump.mjs')
await build({
  entryPoints: ['./src/data/provinceHospitals.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: out,
  logLevel: 'silent',
})
const mod = await import(pathToFileURL(out).href)
process.stdout.write(JSON.stringify(mod.PROVINCES))
