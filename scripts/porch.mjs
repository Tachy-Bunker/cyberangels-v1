import fs from 'node:fs'
import sharp from 'sharp'
// Original collage plates. Dimensions and masks are in source-image or artboard pixels.
// No concept renders are read by this script.
let seed = 666
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const rect = (x, y, w, h, c, r = 0, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" ${extra}/>`
const path = (d, c, extra = '') => `<path d="${d}" fill="${c}" ${extra}/>`
const line = (d, c, w = 1, o = 1) => path(d, 'none', `stroke="${c}" stroke-width="${w}" opacity="${o}"`)
const dot = (x, y, r, c, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`
const group = (t, body, o = 1) => `<g transform="${t}" opacity="${o}">${body}</g>`
const grad = (id, colors, type = 'v') => {
  const tag = type === 'r' ? 'radialGradient' : 'linearGradient'
  return `<${tag} id="${id}" ${type === 'v' ? 'x2="0" y2="1"' : ''}>${colors
    .split(' ')
    .map(
      (col, i, a) =>
        `<stop offset="${i / (a.length - 1)}" stop-color="#${col.split(':')[0]}" stop-opacity="${col.split(':')[1] || 1}"/>`
    )
    .join('')}</${tag}>`
}
const img = (data, x, y, w, h, extra = '') =>
  `<image x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" xlink:href="${data}" ${extra}/>`
const svg = (w, h, markup) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${markup}</svg>`
  )
const raster = async (input) => 'data:image/png;base64,' + (await input.png().toBuffer()).toString('base64')
const jpg = async (input) =>
  'data:image/jpeg;base64,' + (await input.jpeg({ quality: 92 }).toBuffer()).toString('base64')
const stock = (n) => sharp('brand/sources/' + n + '.jpg')
const stone = await jpg(stock('stone').resize(900).greyscale().linear(1.7, -40))
const wood = await jpg(stock('wood').resize(1400).greyscale().linear(2, -74).tint('#98442d'))

const clouds = await jpg(
  stock('smoke')
    .resize(1440, 810, { fit: 'cover', position: 'north' })
    .modulate({ saturation: 0.72, brightness: 0.7 })
    .linear([1.13, 0.83, 0.69], [-6, -7, -8])
)
const minitelMask = svg(
  500,
  563,
  path(
    'M86 63Q92 45 147 45L370 43Q424 45 427 78L432 284 462 414 465 450Q462 469 441 468L70 470Q49 468 54 444L72 314 86 274Z',
    'white'
  )
)
const minitel = await raster(
  stock('minitel')
    .resize(500, 563, { fit: 'fill' })
    .modulate({ saturation: 0.46 })
    .linear([0.88, 0.71, 0.54], [-28, -28, -29])
    .composite([{ input: minitelMask, blend: 'dest-in' }])
)
const radioMask = svg(480, 302, path('M35 32L446 33 453 254 38 264 31 246Z', 'white'))
const radioPhoto = await raster(
  stock('radio')
    .resize(480, 302, { fit: 'fill' })
    .modulate({ saturation: 0.53 })
    .linear([0.96, 0.72, 0.54], [-10, -11, -10])
    .composite([{ input: radioMask, blend: 'dest-in' }])
)
function field(x, y, cycle) {
  // Smooth noise varies the opacity of layered smoke.
  const hash = (i, j) => {
    const a = Math.sin(i * 194.71 + j * 298.35 + cycle) * 43681.223
    return a - Math.floor(a)
  }
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j
  const p = u * u * (3 - 2 * u),
    q = v * v * (3 - 2 * v)
  return (
    (hash(i, j) * (1 - p) + hash(i + 1, j) * p) * (1 - q) +
    (hash(i, j + 1) * (1 - p) + hash(i + 1, j + 1) * p) * q
  )
}
async function haze(cycle, center, thickness, strength, color) {
  const width = 550,
    height = 310,
    data = Buffer.alloc(width * height * 4)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const u = x / width,
        v = y / height,
        i = (y * width + x) * 4
      const base = field(u * 7, v * 14, cycle)
      const noise = base * 0.64 + field(u * 19, v * 31, cycle) * 0.25 + field(u * 42, v * 73, cycle) * 0.11
      const plume = center + 0.12 * (field(u * 6, 2, cycle) - 0.5)
      const breath = Math.exp(-(((v - plume) / thickness) ** 2))
      const opacity = Math.max(0, noise - 0.18) * strength * breath
      data[i] = color[0]
      data[i + 1] = color[1]
      data[i + 2] = color[2]
      data[i + 3] = 255 * Math.min(0.92, opacity)
    }
  return raster(sharp(data, { raw: { width, height, channels: 4 } }))
}
const fogBehind = await haze(823, 0.55, 0.21, 0.94, [177, 101, 63])
const fogFront = await haze(312, 0.64, 0.14, 0.76, [164, 107, 79])
const smudge = await haze(65, 0.38, 0.29, 1.05, [26, 15, 16])
const roadFade = await haze(537, 0.88, 0.17, 0.7, [24, 14, 13])

const fire = await raster(
  await stock('fire')
    .resize(960)
    .linear([1.25, 1.08, 0.87], [-23, -33, -44])
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
    .then(({ data, info }) => {
      for (let i = 0; i < data.length; i += 4) {
        const y = Math.floor(i / 4 / info.width) / info.height,
          x = ((i / 4) % info.width) / info.width
        data[i + 3] =
          255 * Math.min(1, data[i] / 160, Math.max(0, 1.5 - Math.hypot((x - 0.51) * 3.2, (y - 0.56) * 2.65)))
      }
      return sharp(data, { raw: info })
    })
)

const churchMask = svg(
  480,
  632,
  path(
    'M19 394L26 378 88 311 267 289 274 253 269 224 279 209 291 186 303 209 320 226 316 271 340 311 373 395 369 440 391 456 424 461 432 493 438 513 347 524 279 502 15 480Z',
    'white'
  )
)
const church = await raster(
  sharp('brand/sources/bodie.jpg')
    .resize(480, 632, { fit: 'fill' })
    .greyscale()
    .linear(1.04, -48)
    .tint('#ba5838')
    .composite([{ input: churchMask, blend: 'dest-in' }])
)
const radioSource = await jpg(
  sharp('brand/sources/radio.jpg')
    .resize(480, 302, { fit: 'fill' })
    .extract({ left: 61, top: 61, width: 206, height: 167 })
    .greyscale()
    .linear(2.4, -12)
    .tint('#d88751')
)
const silhouettes = [
  'M130 354L132 346 139 323 139 294 134 285 136 235 130 225 132 190 139 180 152 173 145 164 144 153 149 139 157 133 173 132 185 139 189 149 186 167 177 173 189 176 199 202 194 204 194 222 189 229 192 245 189 253 194 268 200 306 199 317 209 342 199 348 177 348 172 323 167 279 163 328 165 338 159 350Z',
  'M209 294L205 256 216 198 224 171 238 165 236 151 242 126 253 130 264 143 258 163 274 169 288 203 304 245 294 256 302 281 296 291 291 316 280 314 282 330 288 335 283 339 266 341 269 333 268 312 247 313 248 334 251 342 227 346 229 338 239 328 235 313 218 314Z',
  'M306 230L309 189 312 165 333 153 325 145 323 126 330 115 347 110 359 118 362 133 354 151 370 158 379 201 372 238 367 264 371 320 381 332 379 335 358 337 354 321 348 247 343 312 340 324 345 334 340 338 326 337 329 325 329 301 324 251 316 228Z',
  'M393 219L391 183 394 151 407 135 412 133 407 121 411 106 420 101 430 106 434 122 429 132 451 141 461 178 455 217 450 227 449 256 454 314 465 327 446 328 439 317 428 233 421 266 418 313 422 328 401 329 406 318 404 271 401 228Z',
]
const cut = svg(
  1220,
  976,
  group(
    'scale(2)',
    silhouettes.map((d) => path(d, 'white')).join('') +
      path(
        'M0 375L148 347 181 346 210 342 216 354 233 341 251 339 266 335 288 334 262 359 330 333 345 333 362 353 361 332 376 331 415 357 403 325 418 325 445 335 449 325 458 325 610 345V488H0Z',
        'white'
      )
  )
)
const matte = await sharp(cut).blur(1.3).png().toBuffer()
const artistCut = await stock('karakht-713')
  .resize(1220, 976, { fit: 'fill' })
  .modulate({ saturation: 0.78 })
  .linear([1.05, 0.87, 0.8], [4, 3, 3])
  .composite([{ input: matte, blend: 'dest-in' }])
  .png()
  .toBuffer()
const { data: mask, info: spec } = await sharp(artistCut).raw().toBuffer({ resolveWithObject: true })
for (let j = 0; j < mask.length; j += 4) {
  const x = (j / 4) % 1220,
    y = Math.floor(j / 4 / 1220)
  mask[j + 3] *= Math.min(1, x / 200, (1220 - x) / 200, (976 - y) / 150)
}
const artists = await raster(sharp(mask, { raw: spec }))
const tower = (x, y, s) =>
  group(
    `translate(${x} ${y}) scale(${s})`,
    path(
      'M-87 69 -80 -5 -74 -7 -65 -67 -60 -19 -45 -41 -40 -165 -37 -160 -27 -230 -19 -171 -15 -157 -10 -60 3 -91 8 -218 13 -216 26 -344 35 -232 39 -238 44 -128 49 -137 55 -62 65 -105 71 -16 86 -36 94 76Z',
      '#250d0e'
    ) +
      path('M-15 33V-4Q-4 -46 10 -58Q23 -42 29 -6V34Z', '#ff5221') +
      many(35, (i) => {
        let xx = (i % 3) * 7 + 14,
          y = -208 + Math.floor(i / 3) * 15
        return rect(xx, y, 2 + rnd() * 3, 4 + rnd() * 11, i % 4 ? '#b32c13' : '#ffb239')
      }) +
      many(9, (i) => rect(-32, -144 + i * 12, 5, 8, '#de3916')) +
      line('M-80 -2l42 -30 29 -46 40 22 42 46M-47 -93l83 -54 17 20M-43 -109l40 56 50 -54', '#170d0a', 5)
  )
function poles(x, y, s) {
  return group(
    `translate(${x} ${y}) scale(${s})`,
    many(5, (i) =>
      group(
        `translate(${-170 * i} ${-20 * i}) scale(${1 - i * 0.17})`,
        rect(-5, -322, 10, 358, '#210c0a') +
          rect(-51, -300, 102, 7, '#210c0a') +
          rect(-33, -265, 66, 5, '#210c0a') +
          many(5, (j) => rect(-42 + j * 21, -308, 4, 12, '#210c0a')) +
          line('M-26 -294L0 -271 27 -295', '#1a0909', 3)
      )
    ) +
      line(
        'M-42 -306Q-140 -233 -205 -274Q-251 -216 -368 -241Q-458 -195 -531 -210L-692 -178M20 -306Q-65 -226 -151 -274Q-236 -200 -326 -241Q-415 -183 -500 -210L-670 -178M21 -264Q-82 -174 -153 -239Q-253 -179 -329 -214M-42 -307Q115 -359 253 -454M20 -306Q112 -339 274 -468',
        '#230d0d',
        2
      )
  )
}
const defs =
  grad('sky', '2b090d 8f160d f96721 ffce71 3a0c08') +
  grad('sun', 'fff5ad ff831c ff4916') +
  grad('flare', 'ff9e38:0.76 fc3c0e:0', 'r') +
  grad('dirt', '653628 3b2420 180e0c') +
  grad('dark', '190602:0 100302:1') +
  grad('vignette', '170607:0 190403:0 090305:0.34', 'r')
function ridge(level, shade, steep) {
  let h = 0
  return path(
    'M0 740' +
      many(261, (i) => {
        h = h * 0.93 + (rnd() - 0.5) * 16
        return (
          'L' +
          i * 6 +
          ' ' +
          (level + h + Math.sin(i / 15) * 21 - steep * Math.pow(Math.abs(i * 6 - 805) / 720, 1.8))
        )
      }) +
      'V740Z',
    shade
  )
}
const landscape = svg(
  1440,
  810,
  `<defs>${defs}</defs>` +
    rect(0, 0, 1440, 810, 'url(#sky)') +
    img(clouds, 0, 0, 1440, 810) +
    dot(923, 291, 313, 'url(#flare)', 0.43) +
    dot(923, 291, 107, 'url(#sun)', 0.66) +
    img(clouds, 0, 0, 1440, 810, 'opacity=".45" style="mix-blend-mode:multiply"') +
    img(smudge, 0, 0, 1440, 810, 'opacity=".72"') +
    many(80, () =>
      rect(rnd() * 1440, 100 + rnd() * 340, rnd() * 380, rnd() * 5, '#671009', 2, `opacity="${rnd() * 0.18}"`)
    ) +
    ridge(442, '#3c2326', 131) +
    ridge(481, '#472b2a', 92) +
    many(12, (i) =>
      tower(i < 6 ? 130 + rnd() * 240 : 1120 + rnd() * 260, 440 + rnd() * 55, 0.14 + rnd() * 0.22)
    ) +
    tower(310, 442, 0.93) +
    tower(1210, 464, 0.86) +
    tower(1340, 433, 0.48) +
    img(fogBehind, 0, 0, 1440, 810) +
    many(17, (i) => {
      const x = i < 8 ? 50 + rnd() * 450 : 1050 + rnd() * 350
      const sz = 23 + rnd() * 122
      return img(
        fire,
        x - sz * 0.5,
        485 - sz * 0.62 - Math.abs(x - 760) * 0.047,
        sz,
        sz * 0.81,
        'opacity=".8"'
      )
    }) +
    ridge(525, '#261513', 50) +
    rect(0, 499, 1440, 311, 'url(#dirt)') +
    many(110, () =>
      rect(
        rnd() * 1440,
        494 + rnd() * 312,
        rnd() * 33,
        0.4 + rnd() * 3,
        '#320b06',
        1,
        `opacity="${rnd() * 0.65}"`
      )
    ) +
    img(stone, 0, 486, 1440, 324, 'opacity=".36" style="mix-blend-mode:multiply"') +
    img(stone, 0, 0, 1440, 490, 'opacity=".12" style="mix-blend-mode:screen"') +
    poles(1326, 534, 0.77) +
    group('translate(1440 0) scale(-1 1)', poles(969, 524, 0.59)) +
    img(fogBehind, 0, 0, 1440, 810, 'opacity=".81"') +
    img(artists, 345, 43, 950, 760) +
    img(fogFront, 0, 0, 1440, 810) +
    img(roadFade, 0, 0, 1440, 810) +
    rect(0, 620, 1440, 190, 'url(#dark)') +
    rect(0, 0, 1440, 810, 'url(#vignette)')
)
const sky = await jpg(sharp(landscape).linear([1.01, 0.96, 0.93], [0, -1, 0]))
const grain = async (buf, amount = 16) => {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  for (let i = 0; i < data.length; i += 4) {
    const n = (rnd() + rnd() - 1) * amount + (rnd() > 0.997 ? 78 : 0)
    for (let j = 0; j < 3; j++) data[i + j] = Math.min(255, Math.max(0, data[i + j] + n))
  }
  return sharp(data, { raw: info })
}
await (await grain(landscape, 8)).webp({ quality: 90 }).toFile('media/road.webp')
await (
  await grain(
    svg(
      1860,
      846,
      rect(0, 0, 1860, 846, '#100706') +
        img(sky, 384, 0, 1504, 846) +
        `<defs>${grad('veil', '100706 100706 100706:0', 'h')}</defs>` +
        rect(0, 0, 1070, 846, 'url(#veil)')
    ),
    18
  )
)
  .png()
  .toFile('brand/road.png')
const grainLayer = Buffer.alloc(384 * 384)
for (let i = 0; i < grainLayer.length; i++) grainLayer[i] = rnd() * 255
await sharp(grainLayer, { raw: { width: 384, height: 384, channels: 1 } })
  .webp({ quality: 76 })
  .toFile('media/grain.webp')
await stock('stone')
  .resize(620)
  .modulate({ saturation: 0.65 })
  .webp({ quality: 87 })
  .toFile('media/stone.webp')

const fill =
  grad('brass', '4e2617 e8b06a 6d331c 32150d b55e2c f3bb73 40190d', 'h') +
  grad('cream', 'ffcb88 a77147 60402d 3e2118') +
  grad('rim', '613521 2e140a 0c0806 764327 d8a262') +
  grad('tube', '594031 321b10 1d0d06 0b0706') +
  grad('wax', '8b3313 f5ad5d ffdb87 b75520 6a2915', 'h') +
  grad('lamp', 'fff9cd ffa622 ff5506:0', 'r') +
  grad('glow', 'ff8e27:0.7 f64607:0', 'r') +
  grad('table', '310d06:1 611906:0.31 250902:0.35 0b0303:0.7') +
  grad('paper', 'b27342 ffdb89 c48d51 a96638', 'h')
const screw = (x, y) =>
  dot(x + 1, y + 1, 6, '#160806') +
  dot(x, y, 5, 'url(#brass)') +
  line(`M${x - 3} ${y + 2}l6 -4`, '#210c03', 2)
function terminal() {
  const monitor = group('translate(-65 -53) scale(1.22 1.18)', img(minitel, 0, 0, 500, 563))
  return group(
    'skewY(-6.3)',
    path('M17 16L70 35 73 300 48 466 1 472 7 28Z', '#493324') +
      monitor +
      path('M75 48Q103 36 378 41Q420 43 417 79L414 242Q407 270 354 283L125 292Q74 295 73 248Z', '#040b07') +
      path(
        'M75 48Q103 36 378 41Q420 43 417 79L414 242Q407 270 354 283L125 292Q74 295 73 248Z',
        'url(#tube)',
        'opacity=".37"'
      )
  )
}
function radio() {
  return group(
    'skewY(-6.3) skewX(5)',
    line('M80 107V45Q80 13 111 13L411 20Q442 21 442 50V118', '#190b07', 22) +
      line('M80 107V45Q80 13 111 13L411 20Q442 21 442 50V118', 'url(#brass)', 12) +
      line('M136 14L384 20', '#3c1a0e', 19) +
      line('M137 6L385 12', '#e99854', 2) +
      line('M417 88L470 -106', '#1b0c06', 8) +
      line('M420 88L473 -106', '#ffc084', 3) +
      dot(472, -108, 7, 'url(#brass)') +
      rect(24, 350, 68, 31, '#15100e', 8) +
      rect(400, 350, 66, 31, '#15100e', 8) +
      rect(4, 77, 485, 291, 'url(#brass)', 25) +
      rect(9, 74, 471, 288, 'url(#tube)', 25, 'stroke="#f8954d" stroke-width="3"') +
      rect(22, 87, 444, 259, '#231008', 14, 'stroke="#ac6d36" stroke-width="3"') +
      img(radioPhoto, -32, 54, 554, 344) +
      rect(32, 98, 424, 89, '#0d0703', 9) +
      rect(38, 102, 412, 79, 'url(#rim)', 4) +
      rect(44, 110, 400, 65, '#efaa57', 2) +
      many(49, (i) => rect(53 + i * 7.9, 112, 1.8, i % 4 ? 7 : 13, '#401909')) +
      line('M46 151H443', '#431606', 3) +
      img(radioSource, 33, 200, 288, 133, 'opacity=".80"') +
      many(
        16,
        (j) =>
          line(`M35 ${204 + j * 8}H320`, '#93582d', 4) + line(`M35 ${202 + j * 8}H320`, '#cf975f', 0.95, 0.55)
      ) +
      many(44, (j) => line(`M${39 + j * 6.4} 200v132`, '#20130b', 1.6, 0.64)) +
      rect(326, 193, 5, 148, 'url(#brass)') +
      screw(37, 94) +
      screw(452, 94) +
      screw(33, 341) +
      screw(456, 341)
  )
}
const candle = (x, y, s) =>
  group(
    `translate(${x} ${y}) scale(${s})`,
    `<ellipse cx="0" cy="0" rx="66" ry="22" fill="url(#brass)"/><ellipse cx="0" cy="-7" rx="58" ry="16" fill="#260e07"/>` +
      rect(-32, -144, 66, 143, 'url(#wax)', 10) +
      many(9, (i) => rect(-32 + i * 7, -136 + rnd() * 7, 11, 22 + rnd() * 88, 'url(#wax)', 6)) +
      `<ellipse cx="0" cy="-134" rx="32" ry="10" fill="#ffb550"/>` +
      dot(0, -153, 135, 'url(#glow)') +
      line('M0 -134v-18', '#3d1304', 5) +
      path('M0 -139Q-27 -154 6 -220Q6 -192 14 -166Q18 -149 0 -139Z', '#ff7620') +
      path('M0 -143Q-13 -152 3 -196Q15 -153 0 -143Z', '#ffffb0')
  )
const lp = group(
  'scale(1 .60)',
  dot(200, 201, 192, '#100809') +
    many(
      48,
      (i) =>
        `<circle cx="200" cy="201" r="${80 + i * 2.2}" fill="none" stroke="#ad7e58" stroke-width=".8" opacity="${rnd() * 0.67}"/>`
    ) +
    dot(200, 201, 75, '#ad2912') +
    dot(200, 201, 9, '#0e0606') +
    path('M145 145L75 54 12 131 129 179ZM266 233L380 276 333 338 243 267Z', '#ffdaab', 'opacity=".14"')
)
const plate = group(
  'scale(1 .51)',
  `<ellipse rx="216" ry="202" fill="#311008"/><ellipse cy="-13" rx="209" ry="197" fill="url(#cream)" stroke="#d3a66d" stroke-width="8"/><ellipse cy="-13" rx="193" ry="178" fill="none" stroke="#9e2f0e" stroke-width="7"/>` +
    many(2, (i) =>
      group(
        'rotate(' + (i * 69 - 73) + ')',
        path('M-100 -144Q0 -191 101 -141L0 39Z', '#c17425', 'stroke="#6b260c" stroke-width="7"') +
          path('M-91 -126Q-2 -158 91 -120L0 33Z', '#ffb43d') +
          many(
            6,
            (j) =>
              dot(((j % 3) - 1) * (j < 3 ? 47 : 23), j < 3 ? -105 : -50, 19, '#9b220b') +
              dot(((j % 3) - 1) * (j < 3 ? 47 : 23) + 4, j < 3 ? -110 : -45, 4, '#e76320')
          ) +
          many(57, () => dot((rnd() - 0.5) * 95, -124 + rnd() * 92, 1 + rnd() * 4, '#903707', 0.8))
      )
    )
)
const skate = group(
  'rotate(-10)',
  path(
    'M8 9L111 0Q91 110 192 147Q271 160 273 212Q244 242 19 218Q-14 186 9 115Z',
    'url(#cream)',
    'stroke="#280c07" stroke-width="9"'
  ) +
    path('M35 192L117 100 135 118 72 197ZM93 200L149 128 165 136 120 202Z', '#881705') +
    line('M3 192Q53 209 264 201', '#faad61', 14) +
    line('M25 218L242 225', '#211007', 18) +
    many(7, (i) => {
      let x = 74 + i * i * 2,
        y = 33 + 18 * i
      return dot(x, y, 8, '#2c1309') + line(`M${x} ${y}l40 -5`, '#f8cb8c', 5)
    }) +
    many(
      2,
      (i) =>
        dot(54 + i * 156, 253, 42, '#321104') +
        dot(54 + i * 156, 250, 34, '#c04414') +
        dot(54 + i * 156, 250, 16, 'url(#brass)') +
        dot(54 + i * 156, 250, 6, '#170805')
    )
)
const relic =
  path('M0 25L233 0 249 46Q75 74 0 25Z', 'url(#cream)', 'stroke="#291108" stroke-width="5"') +
  line('M0 26L220 10', '#ffd5a1', 3) +
  many(4, (i) =>
    group('translate(' + (72 + i * 40) + ' 28)', line('M0 -15L9 12 -14 -5 14 -5 -9 12Z', '#62200e', 2.4))
  ) +
  rect(235, 0, 226, 45, 'url(#brass)', 15) +
  rect(247, 2, 193, 39, '#341409', 14) +
  many(18, (i) => line(`M${254 + i * 10} 6l12 32`, '#91603f', 4)) +
  rect(224, -17, 18, 79, 'url(#brass)', 8)
const scratch = many(1200, () =>
  rect(
    rnd() * 1920,
    rnd() * 1920,
    rnd() * 18,
    1 + rnd() * 2,
    rnd() > 0.4 ? '#1b0807' : '#ffc081',
    0,
    `opacity="${rnd() * 0.36}"`
  )
)
fs.mkdirSync('tmp/porch-prototype', { recursive: true })
const compose = async (tall) => {
  const w = tall ? 1080 : 1920,
    h = tall ? 1920 : 1080,
    wall = tall ? 452 : 678,
    top = tall ? 800 : 675
  const timber = (x, y, b, d) => img(wood, x, y, b, d) + rect(x, y, b, d, '#220804', 0, 'opacity=".51"')
  const sit = (x, y, s, obj, rot = 0) => group(`translate(${x} ${y}) rotate(${rot}) scale(${s})`, obj)
  const rail = (a, b, count) => {
    const [x, y, yy] = a,
      [xx, yyy, yyyy] = b
    return (
      many(count, (i) => {
        const t = i / (count - 1),
          px = x + (xx - x) * t,
          py = y + (yyy - y) * t,
          depth = yy + (yyyy - yy) * t
        const size = i === 0 || i === count - 1 ? 17 : 8
        return timber(px - size * 0.5, py, size, depth) + rect(px - size * 0.5, py, 2, depth, '#d98748')
      }) +
      path('M' + x + ' ' + y + 'L' + xx + ' ' + yyy + 'v10L' + x + ' ' + (y + 13) + 'Z', '#321609') +
      line('M' + x + ' ' + y + 'L' + xx + ' ' + yyy, '#e1a56f', 3)
    )
  }
  const stairs = (ox, oy, scale) =>
    sit(
      ox,
      oy,
      scale,
      // Each landing edge moves towards a shared vanishing point down the road.
      many(7, (i) => {
        const near = 1 - i * 0.083,
          far = near - 0.07,
          x = 138 - i * 8,
          y = 19 + i * 16,
          w = 318 * near
        return (
          path('M' + x + ' ' + y + 'h' + w + 'l-10 11h' + -318 * far + 'Z', '#a15a32') +
          path('M' + (x - 10) + ' ' + (y + 11) + 'h' + 318 * far + 'v5h' + -318 * far + 'Z', '#392011') +
          line('M' + (x - 10) + ' ' + (y + 11) + 'h' + 318 * far, '#d58955', 2)
        )
      }) +
        rail([124, 22, 32], [86, 111, 12], 5) +
        rail([453, 23, 36], [263, 117, 12], 5)
    )
  const facade = (x, y, n, s) =>
    sit(
      x,
      y,
      s,
      many(n, (i) => {
        const x = i * 56,
          y = 10 + ((i * 29) % 22),
          h = 54 + ((i * 39) % 48)
        return (
          path('M' + x + ' ' + (y + 94) + 'v-' + h + 'l14 -9 16 6h20v' + (h + 3) + 'Z', '#311610') +
          rect(x + 3, y + 98 - h, 45, h - 4, 'url(#table)') +
          rect(x + 30, y + 119 - h, 7, 10, '#b34c22') +
          rect(x + 7, y + 117 - h, 9, 13, '#60351c') +
          rect(x + 15, y + 76, 14, 18, '#1c0c06') +
          line('M' + (x - 3) + ' ' + (y + 65) + 'h56', '#b45d36', 4) +
          rect(x + 4, y + 64, 2, 37, '#9b4d2a') +
          rect(x + 46, y + 64, 2, 35, '#9b4d2a')
        )
      })
    )
  const lowerSteps = group(
    'translate(1095 896)',
    many(7, (i) => {
      const x = i * 31,
        y = 128 - i * 16,
        span = 425 - i * 28
      return (
        path('M' + x + ' ' + y + 'h' + span + 'l12 -11h-' + (span - 10) + 'Z', '#7f492e') +
        timber(x, y, span, 6) +
        line('M' + x + ' ' + y + 'h' + span, '#c28658', 2)
      )
    }) +
      rail([1, 50, 78], [193, 24, 16], 5) +
      rail([425, 45, 79], [467, 20, 19], 5)
  )
  const body =
    rect(0, 0, w, h, '#120504') +
    (tall ? img(sky, 191, 9, 973, 705) : img(sky, 498, -14, 1491, 960)) +
    (tall
      ? img(church, 748, 344, 307, 336) + facade(443, 478, 3, 0.6)
      : img(church, 653, 242, 418, 460) + img(church, 1602, 307, 305, 338) + facade(1700, 399, 4, 0.79)) +
    (tall ? stairs(656, 654, 0.85) + rail([458, 698, 88], [743, 748, 53], 7) : lowerSteps) +
    group('rotate(-90)', timber(-top - 104, 0, top + 135, wall)) +
    timber(wall - 44, -8, 52, top + 120) +
    rect(wall + 5, 0, 5, top, '#c55d30') +
    group('rotate(-5 ' + wall + ' 0)', timber(wall - 27, -52, w, 111) + rect(wall, 59, w, 6, '#c15a2a')) +
    group('rotate(-44 ' + wall + ' 150)', timber(wall - 12, 112, 197, 35)) +
    many(16, (i) => screw(wall - 23, i * 119 + 41)) +
    (tall
      ? group('rotate(90)', img(wood, top, -w, h - top + 250, w)) + rect(0, top, w, h - top, 'url(#table)')
      : '<defs><clipPath id="deck"><path d="M0 571 563 552 1034 808 1103 992 1490 1024 1558 1080H0Z"/></clipPath></defs><g clip-path="url(#deck)">' +
        group('rotate(90)', img(wood, top - 125, -w, h - top + 300, w)) +
        rect(0, top - 125, w, h - top + 125, 'url(#table)') +
        line('M0 571L563 552 1034 808 1103 992 1490 1024 1558 1080', '#8c4629', 6) +
        '</g>' +
        path('M0 1032H1012L1280 1080H0Z', '#1b0d06')) +
    (tall ? line(`M0 ${top}h${w}`, '#ed8043', 5) : rail([688, 683, 126], [992, 754, 63], 7)) +
    (tall ? many(12, (i) => rect(0, top + i * 104, w, 2, '#130908')) : '') +
    (tall
      ? sit(43, 1372, 1.16, lp, -8) +
        sit(796, 1420, 0.69, plate, 3) +
        sit(53, 1559, 0.77, skate, -5) +
        sit(563, 1824, 1.03, relic, -6)
      : sit(614, 842, 0.61, lp, -5) +
        sit(902, 1022, 0.65, plate, -9) +
        sit(11, 864, 0.53, skate, 7) +
        sit(375, 1062, 0.46, relic, -7)) +
    (tall
      ? candle(567, 1140, 1.1) + candle(610, 1549, 0.65) + candle(1012, 1540, 0.92)
      : candle(26, 854, 0.95) + candle(651, 872, 0.73) + candle(724, 851, 0.52)) +
    (tall
      ? `<ellipse cx="544" cy="1317" rx="517" ry="45" fill="#130504" opacity=".8"/>`
      : `<ellipse cx="453" cy="927" rx="439" ry="34" fill="#100501" opacity=".86"/>`) +
    (tall
      ? sit(27, 865, 1.06, terminal()) + sit(622, 925, 0.9, radio())
      : sit(86, 524, 0.91, terminal()) + sit(614, 636, 0.66, radio())) +
    img(stone, 0, 0, w, h, 'opacity=".22" style="mix-blend-mode:soft-light"') +
    img(fogFront, 0, 0, w, h, 'opacity=".12"') +
    scratch +
    rect(0, 0, w, h, 'url(#vignette)')
  const image = await grain(svg(w, h, `<defs>${defs + fill}</defs>` + body), 9)
  await image.webp({ quality: 91 }).toFile('tmp/porch-prototype/porch-' + (tall ? 'tall' : 'wide') + '.webp')
}
await compose(false)
await compose(true)
