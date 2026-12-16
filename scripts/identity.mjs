import fs from 'node:fs'
import opentype from 'opentype.js'
import sharp from 'sharp'

const rotaryHalo = fs.readFileSync('brand/cyberangels-core.svg', 'utf8')
fs.writeFileSync(
  'brand/cyberangels.svg',
  rotaryHalo.replace('</svg>', '  <circle cx="73" cy="18" r="2"/>\n  <circle cx="67" cy="18" r="2"/>\n</svg>')
)

function lettering(file, font, label, tracking, color, italic = 0) {
  let x = 0,
    paths = []
  for (const ch of label) {
    const glyph = font.charToGlyph(ch)
    const p = glyph.getPath(x, 0, 100)
    if (p.commands.length) paths.push(p)
    x += (glyph.advanceWidth / font.unitsPerEm) * 100 + tracking
  }
  const boxes = paths.map((p) => p.getBoundingBox())
  const edge = (fn, key) => fn(...boxes.map((b) => b[key]))
  const x1 = edge(Math.min, 'x1') - 2,
    y1 = edge(Math.min, 'y1') - 2
  const w = edge(Math.max, 'x2') - x1 + 2,
    h = edge(Math.max, 'y2') - y1 + 2
  fs.writeFileSync(
    'brand/' + file + '.svg',
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' +
      [x1, y1, w + italic, h].join(' ') +
      '"><title>' +
      label +
      '</title><g fill="' +
      color +
      '" transform="skewX(' +
      -italic / 2 +
      ')">' +
      paths.map((p) => '<path d="' + p.toPathData(2) + '"/>').join('') +
      '</g></svg>'
  )
}
lettering(
  'authority',
  opentype.loadSync('node_modules/@fontsource/vt323/files/vt323-latin-400-normal.woff'),
  'CYBERANGELS',
  0.8,
  '#f1e7cf',
  14
)
lettering(
  'tales',
  opentype.loadSync('media/Firebunker-Regular.ttf'),
  'Tales of the Dark Sinners',
  1.8,
  '#ff492b'
)
// Repeatable ink pinholes for large type. Never apply this to body text.
let seed = 2333
const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const data = Buffer.alloc(660 * 660 * 4, 255)
for (let i = 0; i < 26000; i++) {
  const p = Math.floor(rand() * 660 * 660),
    n = rand() ** 5 * 10
  for (let j = 0; j <= n; j++)
    data[4 * (p + Math.floor(rand() * 4) + 660 * Math.floor(rand() * 3)) + 3] = Math.floor(rand() * 208)
}
await sharp(data, { raw: { width: 660, height: 660, channels: 4 } })
  .png({ palette: true, colours: 16 })
  .toFile('brand/ink.png')
