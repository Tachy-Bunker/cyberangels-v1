import sharp from 'sharp'

// Only the vacant physical setting comes from the two ImageGen plates.
// Retain the pixels of the figures, reflected light and shadows from Karakht 713.
const outlines = [
  'M130 354L132 346 139 323 139 294 134 285 136 235 130 225 132 190 139 180 152 173 145 164 144 153 149 139 157 133 173 132 185 139 189 149 186 167 177 173 189 176 199 202 194 204 194 222 189 229 192 245 189 253 194 268 200 306 199 317 209 342 199 348 177 348 172 323 167 279 163 328 165 338 159 350Z',
  'M209 294L205 256 216 198 224 171 238 165 236 151 242 126 253 130 264 143 258 163 274 169 288 203 304 245 294 256 302 281 296 291 291 316 280 314 282 330 288 335 283 339 266 341 269 333 268 312 247 313 248 334 251 342 227 346 229 338 239 328 235 313 218 314Z',
  'M306 230L309 189 312 165 333 153 325 145 323 126 330 115 347 110 359 118 362 133 354 151 370 158 379 201 372 238 367 264 371 320 381 332 379 335 358 337 354 321 348 247 343 312 340 324 345 334 340 338 326 337 329 325 329 301 324 251 316 228Z',
  'M393 219L391 183 394 151 407 135 412 133 407 121 411 106 420 101 430 106 434 122 429 132 451 141 461 178 455 217 450 227 449 256 454 314 465 327 446 328 439 317 428 233 421 266 418 313 422 328 401 329 406 318 404 271 401 228Z',
]
const svg = (width, height, markup) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 610 488">${markup}</svg>`
  )
const mask = await sharp(svg(1220, 976, outlines.map((d) => `<path fill="white" d="${d}"/>`).join('')))
  .blur(3.1)
  .ensureAlpha()
  .raw()
  .toBuffer()
const pixels = await sharp('brand/sources/karakht-713.jpg')
  .rotate()
  .resize(1220, 976, { fit: 'fill' })
  .ensureAlpha()
  .raw()
  .toBuffer()

for (let offset = 0; offset < pixels.length; offset += 4) {
  const x = ((offset / 4) % 1220) / 2
  const y = Math.floor(offset / 4 / 1220) / 2
  const red = pixels[offset]
  const green = pixels[offset + 1]
  const blue = pixels[offset + 2]
  const cast = Math.min(1, Math.max(0, (y - (352 - (x - 130) * 0.075)) / 22))
  const edge = Math.min(1, x / 102, (610 - x) / 91, (488 - y) / 57)
  const luma = (red * 0.23 + green * 0.64 + blue * 0.13) / 255
  // Taper the original foreground into the base plate. Dark rays carry through
  // as shadows, while bright tarmac is only present immediately at their feet.
  const darkShadow = Math.max(0, 1 - luma * 3.2) ** 2.8
  const ground = cast * edge * darkShadow * 0.39
  const object = mask[offset + 3] / 255
  const mix = Math.max(object, ground)
  const fog = Math.max(0, Math.min(1, (y - 258) / 120)) * (0.42 + 0.2 * Math.sin(x * 0.021 + y * 0.039))
  const gray = luma * 255
  const shade = 0.72 - fog * 0.25
  const colorWeight = 0.32
  const tint = fog * 30
  pixels[offset] = (gray * (1 - colorWeight) + red * colorWeight) * shade + 8 + tint
  pixels[offset + 1] = (gray * (1 - colorWeight) + green * colorWeight) * shade * 0.86 + 3 + tint * 0.71
  pixels[offset + 2] = (gray * (1 - colorWeight) + blue * colorWeight) * shade * 0.81 + 3 + tint * 0.6
  pixels[offset + 3] = 255 * mix * (1 - fog * 0.27)
}

const plate = sharp(pixels, { raw: { width: 1220, height: 976, channels: 4 } })
for (const options of [
  { name: 'landscape', kind: 'wide', width: 1920, height: 1080, left: 1003, top: 259, group: 757 },
  { name: 'portrait', kind: 'tall', width: 1080, height: 1920, left: 405, top: 430, group: 658 },
]) {
  const { name, kind, width, height, left, top, group } = options
  const figures = await plate.clone().resize(group).png().toBuffer()
  await sharp('brand/sources/porch-' + name + '.webp')
    .resize(width, height, { fit: 'cover', position: 'centre' })
    .composite([{ input: figures, left, top }])
    .webp({ quality: 93 })
    .toFile('media/porch-' + kind + '.webp')
}
