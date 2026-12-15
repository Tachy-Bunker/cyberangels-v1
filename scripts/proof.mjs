import fs from 'node:fs'
const uri = (file, mime) => 'data:' + mime + ';base64,' + fs.readFileSync(file).toString('base64')
const options = [
  ['vt323', 'VT323', 24],
  ['departure-mono', 'Departure Mono', 17],
  ['share-tech-mono', 'Share Tech Mono', 19],
  ['chakra-petch', 'Chakra Petch', 17],
]
const fonts = options
  .map(
    ([name], i) =>
      '@font-face{font-family:Choice' +
      i +
      ';src:url(' +
      uri(
        'node_modules/@fontsource/' +
          name +
          '/files/' +
          name +
          '-latin-' +
          (i === 3 ? 500 : 400) +
          '-normal.woff2',
        'font/woff2'
      ) +
      ')}'
  )
  .join('')
const svg = (name) => uri('brand/' + name + '.svg', 'image/svg+xml')
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync(
  'dist/type-proof.html',
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Hell Police · Terminal type proofs</title>
<style>${fonts}
*{box-sizing:border-box}body{margin:0;color:var(--foreground,#ddd);font-family:var(--font-sans,sans-serif)}
article{background:radial-gradient(ellipse at 100% 0%,#3e150c,transparent 58%),#100905;color:#f7e7c7;padding:8px 22px 4px;border-radius:var(--radius,8px)}
header{display:flex;align-items:center;gap:20px;padding:14px 0 20px}
header img{width:60px}header .act{width:min(74%,408px)}section{padding:15px 0 18px;border-top:1px dashed #7b3c23;line-height:1.35}p{margin:3px 0}b{font-weight:400;color:#ff7954}strong{font:600 13px var(--font-sans,sans-serif);color:#bfafa0;letter-spacing:.04em;display:block;margin-bottom:8px}section div{font-size:.87em;color:#d5c9b8}
@media(max-width:480px){article{padding:6px 12px}section{font-size:.87em}header{gap:12px}header img{width:42px}}
</style>
<article><header><img src="${svg('cyberangels')}" alt="CyberAngels"><img class="act" src="${svg('tales')}" alt="Tales of the Dark Sinners"></header>
${options.map(([slug, name, sz], i) => '<section style="font-family:Choice' + i + ';font-size:' + sz + 'px"><strong>0' + (i + 1) + ' &nbsp; ' + name + '</strong><p><b>[03:17] DISPATCH</b> Four signals. One fault line.</p><p><b>&gt; </b>Did anyone record the last song in Lyon?</p><div>Case 01 / HELLNET &nbsp; · &nbsp; 66.6 MHz &nbsp; · &nbsp; Étage B1</div></section>').join('')}</article></html>`
)
