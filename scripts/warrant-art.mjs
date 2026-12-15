import sharp from 'sharp'
import { groupPlate } from './group-plate.mjs'

const source = 'brand/sources/'
const output = 'media/'
const svg = (width, height, markup) =>
  Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${markup}</svg>`
  )

await sharp(source + 'warrant-radio.webp')
  .resize(1040)
  .webp({ quality: 92, alphaQuality: 99 })
  .toFile(output + 'receiver.webp')

const terminal = await sharp(source + 'porch-landscape.webp')
  .resize(1050, 591, { fit: 'fill' })
  .extract({ left: 70, top: 264, width: 280, height: 230 })
  .ensureAlpha()
  .png()
  .toBuffer()
const terminalMask = svg(
  280,
  230,
  '<path fill="white" d="M37 18 Q61 11 184 12 L197 13 Q218 14 223 42 L234 135 Q249 143 270 177 L275 188 Q277 202 262 205 L111 222 Q83 225 66 213 L23 196 Q8 190 6 172 L7 61 Q12 35 37 18Z"/>'
)
const cutTerminal = await sharp(terminal)
  .linear([1.13, 0.63, 0.89, 1], [1, -3, 5, 0])
  .composite([{ input: terminalMask, blend: 'dest-in' }])
  .png()
  .toBuffer()
await sharp(cutTerminal)
  .resize(730)
  .webp({ quality: 92, alphaQuality: 99 })
  .toFile(output + 'minitel.webp')

const fog = (width, height) =>
  svg(
    width,
    height,
    '<defs><radialGradient id="fog"><stop stop-color="#f14473" stop-opacity=".16"/><stop offset="1" stop-color="#da2169" stop-opacity="0"/></radialGradient></defs>' +
      `<ellipse fill="url(#fog)" cx="${width * 0.56}" cy="${height * 0.8}" rx="${width * 0.45}" ry="${height * 0.15}"/>
  <ellipse fill="url(#fog)" cx="${width * 0.48}" cy="${height * 0.85}" rx="${width * 0.37}" ry="${height * 0.09}"/>`
  )

for (const variant of [
  { name: 'wide', width: 1920, height: 1080, group: 1160, left: 395, top: 210, position: 'centre' },
  { name: 'tall', width: 1080, height: 900, group: 935, left: 76, top: 155, position: 'centre' },
]) {
  const { name, width, height, group, left, top, position } = variant
  const figures = await groupPlate
    .clone()
    .resize(group)
    .linear([1.11, 0.77, 1.01, 1], [2, 0, 2, 0])
    .png()
    .toBuffer()
  const backdrop = await sharp(source + 'warrant-scene.webp')
    .resize(width, height, { fit: 'cover', position })
    .modulate({ saturation: 1.04 })
    .webp({ quality: 98 })
    .toBuffer()
  // Only the part of the foreground/shadows that fits the visible window is needed.
  const part = await sharp(figures)
    .extract({
      left: 0,
      top: 0,
      width: group,
      height: Math.min(height - top, Math.round(group * 0.8)),
    })
    .png()
    .toBuffer()
  await sharp(backdrop)
    .composite([{ input: part, left, top }, { input: fog(width, height) }])
    .webp({ quality: 93 })
    .toFile(output + 'warrant-' + name + '.webp')
}
