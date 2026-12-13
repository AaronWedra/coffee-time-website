// @ts-nocheck
// "If Aaron can't be reached": the same on every Smartz Graphics site.
// 1. keysPage(): the plain-English page in HQ (behind the HQ sign-in), linked from the padlock in the site footer.
// 2. downloadEverything(): one zip with the site's code, its whole database and every stored file,
//    so the client can rebuild the site anywhere without Aaron or his accounts.
// Site-specific facts live in src/keys-info.js.
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

// Tables never handed out: live sign-in sessions and failed-login records.
const SKIP_TABLES = /^(sqlite_.*|_cf_.*|d1_.*)$|session|login|password|passwd|token|secret|one_time|reset/i
// D1 runs one statement at a time up to 100 KB, so big files go in files/ and stay out of database.sql.
const SQL_BLOB_LIMIT = 40000
// Stored secrets (sign-in keys, doorbell keys) are left out of settings-style tables; a rebuilt site makes new ones.
const SECRET_ROW = /secret|token|hash|password|api[_-]?key|(^|_)key$|topic|doorbell/i
// Columns that hold sign-in secrets (password hashes, session or reset tokens) are blanked in every table.
const SECRET_COL = /^pass(wd)?(_?hash)?$|password|^hash$|_hash$|token|secret|api[_-]?key|(^|_)salt$/i
const isSecretRow = (table, r) => /settings|config/i.test(table) && SECRET_ROW.test(String(r.k ?? r.key ?? r.name ?? r.id ?? ''))

const daysUntil = (d) => Math.ceil((new Date(d + 'T00:00:00Z') - Date.now()) / 86400000)
const longDate = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

export function aiPrompt(K) {
  return `I own the website ${K.site} (${K.client}). It was built by my web designer, Aaron Wedra of Smartz Graphics, and he can't be reached. I have the "Download everything" zip file from my website's HQ. Inside it are a folder called site-code (the website), a database folder (all my content and requests), a files folder, and a file called RESTORE-STEPS.md.${K.parts ? ' I also downloaded the photo zip files from the same page.' : ''}

The site runs on Cloudflare Workers with a Cloudflare D1 database. ${K.domain ? `My domain ${K.domain} is registered at ${K.registrar}.` : 'It has no domain of its own yet; it lives on a free workers.dev address.'}

Please walk me through this one small step at a time, in plain English, as if I'm not technical. Wait for me to finish each step before giving the next one. ${K.domain ? 'First help me make sure my domain stays renewed. Then help' : 'Help'} me put the website back up in a free Cloudflare account of my own, using the zip file${K.domain ? ', and connect my domain to it' : ''}. Ask me to paste in RESTORE-STEPS.md if you need the details.`
}

function domainMd(K, d) {
  if (!K.domain) return `## 1. Your web address

Your website lives at ${K.site}, a free Cloudflare address. It has no domain of its own to renew yet. If you buy one later, turn on auto-renew so it never lapses.

`
  return `## 1. The most important thing: keep your domain renewed

Your web address, ${K.domain}, is registered at ${K.registrar}.${K.renews ? ` It renews on ${longDate(K.renews)} (${d} days from when this was made).` : ''}${K.domainNote ? ' ' + K.domainNote : ''}
If it isn't renewed, your website disappears from the internet, even though nothing else is wrong.

- Sign in at ${K.registrarLogin} with the email you used for the domain.
- Make sure auto-renew is ON and the card on file is current.

`
}

function domainHtml(K, d, soon) {
  if (!K.domain) return `<section class="keys-domain">
<h2>1. Your web address</h2>
<p>Your website lives at <strong>${esc(K.site.replace(/^https:\/\//, ''))}</strong>, a free Cloudflare address. It has no domain of its own to renew yet. If you buy one later, turn on auto-renew so it never lapses.</p>
</section>`
  return `<section class="keys-domain${soon ? ' soon' : ''}">
<h2>1. The most important thing: keep your domain renewed</h2>
<p>Your web address, <strong>${esc(K.domain)}</strong>, is registered at <strong>${esc(K.registrar)}</strong>.${K.renews ? ` It renews on <strong>${esc(longDate(K.renews))}</strong>${d >= 0 ? `, ${d} days from today` : ''}.` : ''}</p>${K.domainNote ? `<p>${esc(K.domainNote)}</p>` : ''}
${soon ? '<p class="keys-alert">That is soon. Please check it this week.</p>' : ''}
<p>If it isn't renewed, your website disappears from the internet even though nothing else is wrong. Sign in at <a href="${esc(K.registrarLogin)}" rel="noopener">${esc(K.registrarLogin.replace(/^https:\/\//, ''))}</a> with the email you used for the domain. Make sure auto-renew is on and the card is current.</p>
</section>`
}

export function keysMarkdown(K) {
  const d = K.renews ? daysUntil(K.renews) : null
  return `# If Aaron can't be reached: ${K.client}

Your website keeps running on its own, for free, even if Aaron Wedra (Smartz Graphics) can't be reached. Everything he built for you is yours. This note tells you how to keep it and how to get all of it back.

${domainMd(K, d)}## 2. Your HQ sign-in

Your HQ is at ${K.hqUrl || K.site + (K.hqPath || '/portal')}. Sign-in name: ${K.hqNames.join(' or ')}. Keep your password written down somewhere safe.

## 3. Download everything

On this page in your HQ, press "Download everything". You get one zip file with your whole website${K.parts ? ` and all your content and requests. Your photo library is big, so it comes in ${K.parts} more zip files, right under that button: download each one too` : ', all your content and requests, and every photo and file'}. You do not need to keep a copy or remember to do this. Your website is already backed up for you, and the file is made fresh every time the button is pressed, so it is always up to date. It is here for the day you, or the next person who runs your website, need it.

## 4. What Aaron built for you, and where it lives

${K.built.map((b) => '- ' + b).join('\n')}
- It runs on Cloudflare (free plan), the code is kept on GitHub, and your content is in a Cloudflare database.
- Those accounts are Aaron's. That's why the Download everything file matters: it lets anyone rebuild your site without them.

## 5. If you need changes and Aaron can't help

- Give any web developer the zip file. Everything they need is in RESTORE-STEPS.md inside it.
- Or use an AI such as Claude (claude.ai). Copy the prompt below, paste it in, and it will walk you through every step.

### Prompt to paste into Claude or any AI

${aiPrompt(K)}
`
}

const numbered = (items) => items.filter(Boolean).map((t, i) => `${i + 1}. ${t}`).join('\n')

function restoreSteps(K) {
  return `# Restore steps for ${K.site} (for a web developer or an AI)

This zip holds everything needed to run ${K.client}'s website without Aaron Wedra or his accounts.

- site-code.zip: the full website: a Cloudflare Worker (wrangler.jsonc, src/, public/). Unzip it first; it makes a folder called site-code.
${K.database ? '- database/database.sql: the whole D1 database (tables and rows). Sign-in sessions and saved passwords are left out on purpose.\n- database/*.json: the same rows as readable JSON.\n' : ''}- files/: every stored photo and file, as normal files.
${K.kv ? `- kv/: everything the HQ kept in its Cloudflare KV store (people, requests, photos), one file per key. kv/_keys.json maps each file back to its key. Put them back with "npx wrangler kv key put KEY --path FILE --binding ${K.kv}". Sign-in passwords and secrets are left out: set new ones.\n` : ''}${K.parts ? `- The website's photo library comes as ${K.parts} separate zip files (photos part 1, 2...). Unzip them into the same place as site-code.zip: they fill in the photos inside site-code/.\n` : ''}
## Put the site back up in your own free Cloudflare account

${numbered([
  'Create a free account at https://dash.cloudflare.com/sign-up and install Node.js (https://nodejs.org).',
  'In site-code/: run "npm install", then "npx wrangler login".',
  'Run "npx wrangler whoami" and put your account ID into wrangler.jsonc as "account_id".',
  K.database && `Run "npx wrangler d1 create ${K.database}". Copy the database_id it prints into the d1_databases entry in wrangler.jsonc.`,
  K.database && `Run "npx wrangler d1 execute ${K.database} --remote --file=../database/database.sql".`,
  K.kv && `Create a KV namespace ("npx wrangler kv namespace create ${K.kv}"), put its id in wrangler.jsonc, and load the files in kv/ as described above.`,
  'Run "npx wrangler deploy". The site is now live on a workers.dev address.',
  K.media && 'Photos and files: create an R2 bucket ("npx wrangler r2 bucket create NAME"), put its name in wrangler.jsonc, and upload everything in files/storage/ keeping the same paths ("npx wrangler r2 object put NAME/PATH --file=files/storage/PATH --remote", or any S3 tool).',
  K.domain && `Connect the domain: add ${K.domain} to the Cloudflare account (Websites → Add a domain) and change its nameservers at ${K.registrar} to the two Cloudflare gives you. The custom-domain routes in wrangler.jsonc then attach it.`,
])}

## Notes

${K.restoreNote ? `- ${K.restoreNote}\n` : ''}
${K.database ? '- Files larger than about 40 KB are not inside database.sql (D1 only takes statements up to 100 KB). Their rows are there with an empty "data" value; the real files are in files/, named after the table and row id.\n' : ''}- Saved HQ passwords are NOT in this zip, on purpose, so the file is safe to hand to a developer. After restoring, set a new HQ password: have any AI read site-code/src and write a new salted hash in the same format (or use the site's own first-time setup, if it has one).
`
}

export function keysPage(shell, ctx, K) {
  const { body, script } = keysParts(K)
  return shell(ctx, "If Aaron can't be reached", body, script)
}

export function keysParts(K, back = '/portal') {
  const d = K.renews ? daysUntil(K.renews) : 9999
  const soon = d < 60
  const body = `
<style>.keys{max-width:760px;margin:0 auto;padding:28px 20px 60px;font-size:1.05rem;line-height:1.55}.keys h1{font-size:1.9rem;margin:0 0 12px}.keys h2{font-size:1.25rem;margin:32px 0 8px}.keys a{overflow-wrap:anywhere}.keys-domain{background:#fff6cc;border-radius:12px;padding:4px 20px 14px;margin-top:24px}.keys-alert{color:#b00020;font-weight:700}.keys-prompt{width:100%;box-sizing:border-box;font:inherit;font-size:.95rem;padding:12px;border-radius:8px;border:1px solid #bbb;background:#fff;color:#111}.keys-btn{display:inline-block;background:#ffd400;color:#111;border:3px solid #111;border-radius:999px;padding:10px 22px;font-weight:800;text-decoration:none;cursor:pointer;font-size:1rem}.keys-btn.sm{padding:6px 14px;font-size:.9rem;background:#fff}.keys-parts{display:flex;flex-wrap:wrap;gap:8px}</style>
<main class="keys">
<p><a class="keys-btn sm" href="${back}">&larr; Back to HQ</a></p>
<h1><span aria-hidden="true">&#128274;</span> If Aaron can't be reached</h1>
<p class="lead">Your website keeps running on its own, for free, even if Aaron can't be reached. Everything he built for you is yours. Here's how to keep it and how to get all of it back.</p>

${domainHtml(K, d, soon)}

<h2>2. Download everything</h2>
<p>One zip file with your whole website${K.parts ? ' and all your content and requests' : ', all your content and requests, and every photo and file'}. You do not need to keep a copy: your website is already backed up for you. The file is made fresh every time you press the button, so it is always up to date, ready for the day you or your next web person need it.</p>
<p><a class="keys-btn" href="${K.downloadUrl || '/api/hq/keys/download'}">Download everything</a></p>${K.parts ? `
<p>Your photo library is big, so the photos come in ${K.parts} more ${K.parts === 1 ? 'file' : 'files'}. Download ${K.parts === 1 ? 'it' : 'each one'} and keep ${K.parts === 1 ? 'it' : 'them'} with the zip above.</p>
<p class="keys-parts">${Array.from({ length: K.parts }, (_, i) => `<a class="keys-btn sm" href="${K.downloadUrl || '/api/hq/keys/download'}?part=${i + 1}">Photos, part ${i + 1} of ${K.parts}</a>`).join(' ')}</p>` : ''}

<h2>3. Your HQ sign-in</h2>
<p>Your HQ is at <strong>${esc((K.hqUrl || K.site + (K.hqPath || '/portal')).replace(/^https:\/\//, ''))}</strong>. Sign-in name: <strong>${K.hqNames.map(esc).join('</strong> or <strong>')}</strong>. Keep your password written down somewhere safe.</p>

<h2>4. What Aaron built for you</h2>
<ul>${K.built.map((b) => `<li>${esc(b)}</li>`).join('')}
<li>It runs on Cloudflare (free plan), the code is kept on GitHub, and your content is in a Cloudflare database. Those accounts are Aaron's. That's why the download matters: it lets anyone rebuild your site without them.</li></ul>

<h2>5. If you need changes and Aaron can't help</h2>
<ul><li>Give any web developer the zip file. Everything they need is in <em>RESTORE-STEPS.md</em> inside it.</li>
<li>Or use an AI such as Claude (claude.ai). Copy this prompt, paste it in, and it will walk you through every step.</li></ul>
<textarea id="ai" class="keys-prompt" readonly rows="9">${esc(aiPrompt(K))}</textarea>
<p><button class="keys-btn sm" type="button" id="copy">Copy the prompt</button> <span id="copied" class="small" role="status"></span></p>
</main>`
  const script = `document.getElementById('copy').onclick=function(){var t=document.getElementById('ai');t.select();(navigator.clipboard?navigator.clipboard.writeText(t.value):Promise.reject()).catch(function(){document.execCommand('copy')}).finally(function(){document.getElementById('copied').textContent='Copied.'})}`
  return { body, script }
}

// ---------- the zip ----------
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
const crc32 = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
const te = new TextEncoder()

function zip(entries) {
  const parts = [], central = []
  let offset = 0
  for (const { name, data } of entries) {
    const n = te.encode(name), crc = crc32(data)
    const h = new DataView(new ArrayBuffer(30))
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true)
    h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, n.length, true)
    parts.push(new Uint8Array(h.buffer), n, data)
    const c = new DataView(new ArrayBuffer(46))
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true)
    c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, n.length, true); c.setUint32(42, offset, true)
    central.push(new Uint8Array(c.buffer), n)
    offset += 30 + n.length + data.length
  }
  const cdLen = central.reduce((s, p) => s + p.length, 0)
  const e = new DataView(new ArrayBuffer(22))
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, entries.length, true); e.setUint16(10, entries.length, true)
  e.setUint32(12, cdLen, true); e.setUint32(16, offset, true)
  return new Blob([...parts, ...central, new Uint8Array(e.buffer)])
}

const toBytes = (v) => v instanceof Uint8Array ? v : v instanceof ArrayBuffer ? new Uint8Array(v) : ArrayBuffer.isView(v) ? new Uint8Array(v.buffer, v.byteOffset, v.byteLength) : Array.isArray(v) ? Uint8Array.from(v) : null
const isBlob = (v) => v != null && typeof v === 'object'
const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
const sqlValue = (v) => v == null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`
const safeName = (s) => String(s || 'file').replace(/[^\w.\- ]+/g, '_').slice(0, 80)

export async function downloadEverything(env, req, url, K) {
  url = url || new URL(req.url)
  // A big photo library comes as extra zips made at deploy time (tools/pack-source.mjs, PACK_SPLIT).
  const part = Number(url.searchParams.get('part') || 0)
  if (part) {
    const res = await env.ASSETS.fetch(new Request(new URL(`/_keys/site-photos-${part}.zip`, url.origin)))
    if (!res.ok || !Number.isInteger(part) || part < 1) return new Response('Not found', { status: 404 })
    return new Response(res.body, { headers: { 'content-type': 'application/zip', 'content-disposition': `attachment; filename="${(K.domain || K.worker).replace(/\./g, '-')}-photos-part-${part}.zip"`, 'cache-control': 'no-store' } })
  }
  const entries = []
  const today = new Date().toISOString().slice(0, 10)
  entries.push({ name: "IF-AARON-CANT-BE-REACHED.md", data: te.encode(keysMarkdown(K)) })
  entries.push({ name: 'RESTORE-STEPS.md', data: te.encode(restoreSteps(K)) })

  // The site's own code, packed at deploy time (tools/pack-source.mjs).
  const DB = env[K.db || 'DB']
  const code = await env.ASSETS.fetch(new Request(new URL('/_keys/site-code.zip', url.origin)))
  if (code.ok) entries.push({ name: 'site-code.zip', data: new Uint8Array(await code.arrayBuffer()) })

  // The whole database.
  const tables = !DB ? [] : (await DB.prepare("SELECT name, type, sql FROM sqlite_master WHERE type IN ('table','index') AND sql IS NOT NULL ORDER BY type DESC, name").all()).results
  const sql = ['-- Full copy of the ' + K.client + ' database, ' + today + '. Restore with: npx wrangler d1 execute ' + K.database + ' --remote --file=database.sql']
  for (const t of tables.filter((t) => t.type === 'table' && !SKIP_TABLES.test(t.name) && !(K.skipTables && K.skipTables.test(t.name)))) {
    sql.push(t.sql + ';')
    const rows = []
    const pageSize = /\bBLOB\b/i.test(t.sql) ? 25 : 2000 // free-plan Workers allow ~50 database calls per request
    let last = 0
    for (;;) {
      const batch = (await DB.prepare(`SELECT rowid AS __rowid, * FROM "${t.name}" WHERE rowid > ? ORDER BY rowid LIMIT ${pageSize}`).bind(last).all()).results
      if (!batch.length) break
      for (const r of batch) {
        last = r.__rowid
        delete r.__rowid
        if (isSecretRow(t.name, r)) continue
        const cols = Object.keys(r), vals = []
        const plain = {}
        for (const c of cols) {
          const v = SECRET_COL.test(c) && r[c] != null ? '' : r[c] // blank, not NULL: some columns are NOT NULL
          if (isBlob(v)) {
            const b = toBytes(v) || new Uint8Array()
            const fname = `files/${safeName(t.name)}/${r.id ?? last}-${safeName(r.filename || c)}`
            entries.push({ name: fname, data: b })
            plain[c] = { file: fname, bytes: b.length }
            vals.push(b.length <= SQL_BLOB_LIMIT ? `X'${hex(b)}'` : "X''")
          } else { plain[c] = v; vals.push(sqlValue(v)) }
        }
        rows.push(plain)
        sql.push(`INSERT INTO "${t.name}" (${cols.map((c) => `"${c}"`).join(', ')}) VALUES (${vals.join(', ')});`)
      }
    }
    entries.push({ name: `database/${t.name}.json`, data: te.encode(JSON.stringify(rows, null, 2)) })
  }
  for (const i of tables.filter((t) => t.type === 'index' && !SKIP_TABLES.test(t.name) && !(K.skipTables && K.skipTables.test(t.name)))) sql.push(i.sql + ';')
  if (DB) entries.push({ name: 'database/database.sql', data: te.encode(sql.join('\n') + '\n') })

  // Photos and files kept in R2 storage (some sites), copied as normal files.
  if (K.media && env[K.media] && typeof env[K.media].list === 'function') {
    let cursor
    do {
      const page = await env[K.media].list({ cursor, limit: 500 })
      for (const o of page.objects) {
        const obj = await env[K.media].get(o.key)
        if (obj) entries.push({ name: 'files/storage/' + o.key.replace(/^\/+/, ''), data: new Uint8Array(await obj.arrayBuffer()) })
      }
      cursor = page.truncated ? page.cursor : undefined
    } while (cursor)
  }

  // Sites that keep their HQ in a KV store instead (K.kv = binding name): every key, sign-in secrets left out.
  if (K.kv && env[K.kv]) {
    const SKIP_KV = /secret|token|invite|session|^rl:|reset|password/i
    const scrub = (v) => Array.isArray(v) ? v.map(scrub) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, SECRET_COL.test(k) ? '' : scrub(x)])) : v
    const manifest = []
    let cursor
    do {
      const page = await env[K.kv].list({ cursor, limit: 1000 })
      for (const k of page.keys) {
        if (SKIP_KV.test(k.name)) continue
        const buf = new Uint8Array(await env[K.kv].get(k.name, 'arrayBuffer') || new ArrayBuffer(0))
        let json = null
        try { json = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(buf)) } catch {}
        const name = 'kv/' + safeName(k.name.replace(/:/g, '__')) + (json !== null ? '.json' : '')
        entries.push({ name, data: json !== null ? te.encode(JSON.stringify(scrub(json), null, 2)) : buf })
        manifest.push({ key: k.name, file: name, json: json !== null })
      }
      cursor = page.list_complete ? undefined : page.cursor
    } while (cursor)
    entries.push({ name: 'kv/_keys.json', data: te.encode(JSON.stringify(manifest, null, 2)) })
  }

  // Anything else a site keeps somewhere unusual (a Durable Object, say): K.extra(env) returns [{name, data}].
  if (typeof K.extra === 'function') for (const e of (await K.extra(env, req)) || []) entries.push({ name: e.name, data: typeof e.data === 'string' ? te.encode(e.data) : e.data })

  const file = `${(K.domain || K.worker).replace(/\./g, '-')}-everything-${today}.zip`
  return new Response(zip(entries), { headers: { 'content-type': 'application/zip', 'content-disposition': `attachment; filename="${file}"`, 'cache-control': 'no-store' } })
}
