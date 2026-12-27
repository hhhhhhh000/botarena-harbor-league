import { cpSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildDossier } from './vendor/makefun-game.ts'

const output = process.env.MAKEFUN_OUTPUT_DIR || '/output'
mkdirSync(output, { recursive: true })
if (readdirSync(output).length) throw Error('Choose an empty output directory')
for (const part of ['game', 'screenshots']) {
  cpSync(fileURLToPath(new URL(part, import.meta.url)), join(output, part), {recursive: true})
}
const dossier = buildDossier(output, {
  text_max_bytes: 163840,
  screenshots: {max: 4, max_bytes: 262144},
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000
})
if (Buffer.byteLength(dossier) > 1572864) throw Error('Dossier too large')
writeFileSync(join(output, 'dossier.json'), dossier)
