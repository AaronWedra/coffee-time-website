// Runs before every deploy (the "build" step in wrangler). Packs this website's own code into
// <out>/site-code.zip so the HQ "Download everything" button can hand the client a full copy of
// their site without needing Aaron's GitHub. The worker only serves these files to someone signed
// in to HQ (assets.run_worker_first covers /_keys/*).
// Plain Node, no packages: a small zip writer using the built-in zlib.
//
// Settings (all optional, as environment variables):
//   PACK_ROOT   folder whose GitHub files are packed (default: this folder)
//   PACK_OUT    where the zips go (default: public/_keys)
//   PACK_SPLIT  files whose path starts with this go into separate photo zips instead
//               (for big photo libraries: a single file served by Cloudflare must stay under 25 MB)
//   PACK_MEDIA  set to 1 to send every photo, audio, video and PDF file into the photo zips
//   PACK_SKIP   leave out files whose path matches this pattern (old backups, screenshots)
//   PACK_PART_MB  size of each photo zip (default 20)
import { readdirSync, readFileSync, statSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { join, relative, sep, resolve } from 'node:path'
import { deflateRawSync } from 'node:zlib'
import { execSync } from 'node:child_process'

// The same settings also work as --root --out --split --media --skip --part-mb (Windows has no VAR=value prefix).
const argv = process.argv.slice(2), arg = (k) => { const i = argv.indexOf('--' + k); return i >= 0 ? (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : '1') : undefined }
for (const [k, v] of [['root', 'PACK_ROOT'], ['out', 'PACK_OUT'], ['split', 'PACK_SPLIT'], ['media', 'PACK_MEDIA'], ['skip', 'PACK_SKIP'], ['part-mb', 'PACK_PART_MB']]) if (arg(k) !== undefined) process.env[v] = arg(k)
// Or in a file next to this one, tools/pack.json: {"out": "...", "skip": "...", "media": "1", ...}
try { const j = JSON.parse(readFileSync(new URL('./pack.json', import.meta.url), 'utf8')); for (const [k, v] of [['root', 'PACK_ROOT'], ['out', 'PACK_OUT'], ['split', 'PACK_SPLIT'], ['media', 'PACK_MEDIA'], ['skip', 'PACK_SKIP'], ['partMb', 'PACK_PART_MB']]) if (j[k] !== undefined && process.env[v] === undefined) process.env[v] = String(j[k]) } catch {}
const ROOT = resolve(process.env.PACK_ROOT || process.cwd())
const OUT_DIR = resolve(process.env.PACK_OUT || join(process.cwd(), 'public', '_keys'))
const SPLIT = process.env.PACK_SPLIT || ''
const PART = (Number(process.env.PACK_PART_MB) || 20) * 1024 * 1024
const MEDIA = process.env.PACK_MEDIA === '1' ? /\.(jpe?g|png|webp|gif|avif|svg|ico|mp3|wav|m4a|mp4|mov|webm|pdf|woff2?|ttf|otf|zip)$/i : null
const SKIPPAT = process.env.PACK_SKIP ? new RegExp(process.env.PACK_SKIP) : null
const outRel = relative(ROOT, OUT_DIR).split(sep).join('/') + '/'
const SKIP = new Set(['.git', 'node_modules', '.wrangler', '.dev.vars', '_keys'])

// Only files that are in GitHub: never anything private that lives only on Aaron's computer
// (doorbell tokens, .dev.vars, logs). Without git, walk the folder but skip anything private-looking.
const PRIVATE = /(^|\/)(\.dev\.vars|\.env[^/]*|[^/]*\.private\.[^/]*|\.board\.env|\.doorbell|\.wrangler|node_modules|\.git)(\/|$)/
let files = []
try {
  files = execSync('git ls-files -z', { cwd: ROOT }).toString().split('\0').filter(Boolean)
    .filter((f) => !f.startsWith(outRel) && !f.includes('/_keys/') && !PRIVATE.test(f))
    .filter((f) => { try { return statSync(join(ROOT, f)).isFile() } catch { return false } })
} catch {
  ;(function walk(dir) {
    for (const name of readdirSync(dir)) {
      if (SKIP.has(name)) continue
      const p = join(dir, name), rel = relative(ROOT, p).split(sep).join('/')
      if (PRIVATE.test(rel)) continue
      const st = statSync(p)
      if (st.isDirectory()) walk(p)
      else if (st.isFile()) files.push(rel)
    }
  })(ROOT)
}
if (SKIPPAT) files = files.filter((f) => !SKIPPAT.test(f))
files.sort()

const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }

// Photos are already compressed, so they are stored as they are (method 0); code is squeezed (method 8).
function makeZip(list, squeeze) {
  const local = [], central = []
  let offset = 0
  for (const f of list) {
    const name = Buffer.from('site-code/' + f)
    const data = readFileSync(join(ROOT, f))
    const packed = squeeze ? deflateRawSync(data, { level: 9 }) : data
    const method = squeeze ? 8 : 0
    const crc = crc32(data)
    const h = Buffer.alloc(30)
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(method, 8)
    h.writeUInt32LE(0, 10); h.writeUInt32LE(crc, 14); h.writeUInt32LE(packed.length, 18); h.writeUInt32LE(data.length, 22)
    h.writeUInt16LE(name.length, 26); h.writeUInt16LE(0, 28)
    local.push(h, name, packed)
    const c = Buffer.alloc(46)
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(method, 10)
    c.writeUInt32LE(0, 12); c.writeUInt32LE(crc, 16); c.writeUInt32LE(packed.length, 20); c.writeUInt32LE(data.length, 24)
    c.writeUInt16LE(name.length, 28); c.writeUInt32LE(offset, 42)
    central.push(c, name)
    offset += 30 + name.length + packed.length
  }
  const cd = Buffer.concat(central)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(list.length, 8); end.writeUInt16LE(list.length, 10)
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16)
  return Buffer.concat([...local, cd, end])
}

rmSync(OUT_DIR, { recursive: true, force: true })
mkdirSync(OUT_DIR, { recursive: true })
const big = files.filter((f) => (SPLIT && f.startsWith(SPLIT)) || (MEDIA && MEDIA.test(f)))
const bigSet = new Set(big)
const code = files.filter((f) => !bigSet.has(f))
writeFileSync(join(OUT_DIR, 'site-code.zip'), makeZip(code, true))

const parts = []
let cur = [], size = 0
for (const f of big) {
  const s = statSync(join(ROOT, f)).size
  if (cur.length && size + s > PART) { parts.push(cur); cur = []; size = 0 }
  cur.push(f); size += s
}
if (cur.length) parts.push(cur)
parts.forEach((list, i) => writeFileSync(join(OUT_DIR, `site-photos-${i + 1}.zip`), makeZip(list, false)))
writeFileSync(join(OUT_DIR, 'parts.json'), JSON.stringify({ parts: parts.length }))
console.log(`pack-source: ${code.length} files -> site-code.zip${parts.length ? `, ${big.length} photos -> ${parts.length} photo zips` : ''}`)
