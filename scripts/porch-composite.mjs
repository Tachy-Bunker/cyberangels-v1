import sharp from 'sharp'
import { groupPlate } from './group-plate.mjs'

for (const options of [
  { name: 'landscape', kind: 'wide', width: 1920, height: 1080, left: 1003, top: 259, group: 757 },
  { name: 'portrait', kind: 'tall', width: 1080, height: 1920, left: 405, top: 430, group: 658 },
]) {
  const { name, kind, width, height, left, top, group } = options
  const figures = await groupPlate.clone().resize(group).png().toBuffer()
  await sharp('brand/sources/porch-' + name + '.webp')
    .resize(width, height, { fit: 'cover', position: 'centre' })
    .composite([{ input: figures, left, top }])
    .webp({ quality: 93 })
    .toFile('media/porch-' + kind + '.webp')
}
