import { mkdir, readFile, writeFile } from 'node:fs/promises'
import * as firstRound from './logo-designs.mjs'
import * as nextRound from './logo-refinements.mjs'
import { buildArtistLockups } from './logo-artist-lockups.mjs'

const root = new URL('../brand/', import.meta.url)
const family = [
  { key: 'CA', name: 'CyberAngels', context: 'Hell Police issuer', ink: '#ff5e7d', lettering: 'authority.svg', designs: firstRound.cyberAngels, refinements: nextRound.cyberAngels },
  { key: 'DS', name: 'Tales of the Dark Sinners', context: 'The four artists', ink: '#bda3ff', lettering: 'tales.svg', designs: firstRound.darkSinners, refinements: nextRound.darkSinners },
]
const url = (file) => new URL(file, root)
const read = (file) => readFile(url(file), 'utf8')
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;')
const svg = (view, title, art, color) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" color="${color}" fill="currentColor"><title>${escape(title)}</title>${art}</svg>`

await mkdir(url('logo-studies/symbols/'), { recursive: true })
await mkdir(url('logo-studies/lockups/'), { recursive: true })
await mkdir(url('logo-studies/with-artists/'), { recursive: true })
const [terminalFont, displayFont, template] = await Promise.all([
  readFile(url('../node_modules/@fontsource/vt323/files/vt323-latin-400-normal.woff2')),
  readFile(url('../media/Firebunker-Regular.ttf')),
  read('../scripts/logo-gallery.html'),
])

for (const set of family) {
  const wordmark = await read(set.lettering)
  const view = wordmark.match(/viewBox="([^"]+)"/)[1]
  const shape = wordmark.replace(/^[\s\S]*?<\/title>/, '').replace(/<\/svg>\s*$/, '').replace(/fill="#[a-f0-9]+"/gi, 'fill="currentColor"')
  set.wordmark = { view, shape }
  for (const [index, mark] of [...set.designs, ...set.refinements].entries()) {
    mark.id = set.key + '-' + String(index + 1).padStart(2, '0')
    const label = `${set.name} · ${mark.name}`
    const lockup = `<g transform="translate(137 13)">${mark.art}</g><svg x="23" y="126" width="348" height="43" viewBox="${view}">${shape}</svg>`
    await Promise.all([
      writeFile(url(`logo-studies/symbols/${mark.id}.svg`), svg('0 0 120 104', label, mark.art, set.ink) + '\n'),
      writeFile(url(`logo-studies/lockups/${mark.id}.svg`), svg('0 0 394 184', label, lockup, set.ink) + '\n'),
    ])
  }
}

const logo = (id, useClass = '') =>
  `<svg viewBox="0 0 120 104" class="${useClass}" fill="currentColor" aria-hidden="true"><use href="#${id}"/></svg>`

function row(set, pick, designs) {
  return `<div class="tiles">${designs.map((mark) => `<button class="tile" data-family="${set.key}" data-id="${mark.id}" data-name="${escape(mark.name)}" aria-pressed="${mark.id === pick.id}">
    <span class="code">${mark.id}</span><span class="tile-art">${logo(mark.id, 'mark')}${logo(mark.id, 'mini')}</span>
    <strong>${escape(mark.name)}</strong><span class="description">${escape(mark.detail)}</span>
  </button>`).join('\n')}</div>`
}

const groups = {
  CA: [{ title: 'CA-01 · The warrant eye', size: 4 }, { title: 'CA-02 · The Switchboard Choir', size: 4 }],
  DS: [
    { title: 'DS-01 · Four strikes', size: 3 },
    { title: 'DS-04 · The outlaw monogram', size: 3 },
    { title: 'DS-12 · Black procession', size: 3 },
  ],
}

async function writeGallery(file, refined, artistProofs = { definitions: '', html: '' }) {
  const sets = family.map((set) => {
    const active = refined ? set.refinements : set.designs
    const pick = active[0]
    return { ...set, active, pick }
  })
  const definitions = sets.map((set) =>
    set.active.map((mark) => `<symbol id="${mark.id}" viewBox="0 0 120 104">${mark.art}</symbol>`).join('')
  ).join('')

  const selected = sets.map((set) => `<article class="selected ${set.key.toLowerCase()}" data-ink="${set.ink}">
    <div class="selected-art">${logo(set.pick.id, 'choice-mark')}<svg class="wordmark" fill="currentColor" viewBox="${set.wordmark.view}" aria-label="${set.name}" role="img">${set.wordmark.shape}</svg></div>
    <div class="selected-info"><b>${set.pick.id} · ${set.pick.name}</b>
    <a class="save-vector" href="logo-studies/lockups/${set.pick.id}.svg" download>SVG</a></div>
  </article>`).join('')

  const rows = sets.map((set) => {
    let start = 0
    const content = refined
      ? groups[set.key].map(({ title, size }) => {
          const designs = set.active.slice(start, start + size)
          start += size
          return `<h3 class="direction">${title}</h3>${row(set, set.pick, designs)}`
        }).join('')
      : row(set, set.pick, set.active)
    return `<section class="family ${set.key.toLowerCase()}" aria-labelledby="heading-${set.key}">
      <div class="family-title"><h2 id="heading-${set.key}">${set.name}</h2><p>${set.context}</p></div>
      ${content}
    </section>`
  }).join('\n')

  const gallery = template
    .replace('VT323_FONT', () => terminalFont.toString('base64'))
    .replace('FIREBUNKER_FONT', () => displayFont.toString('base64'))
    .replace('GALLERY_TITLE', () => refined ? 'The shortlist, refined' : 'Choose the marks')
    .replace('GALLERY_INTRO', () => refined ? 'Pick a halo and a Sinners mark to compare them.' : 'Pick one from each group to compare them here.')
    .replace('MARK_DEFINITIONS', () => definitions)
    .replace('ARTIST_DEFINITIONS', () => artistProofs.definitions)
    .replace('SELECTED_LOGOS', () => selected)
    .replace('DEFAULT_PICKS', () => sets.map((set) => set.pick.id).join(' + '))
    .replace('LOGO_CHOICES', () => rows)
    .replace('ARTIST_PROOFS', () => artistProofs.html)
  await writeFile(url(file), gallery)
}

const darkSinners = family.find((set) => set.key === 'DS')
const artistProofs = await buildArtistLockups(
  { ...darkSinners, designs: darkSinners.refinements },
  (id) => readFile(url(`logo-studies/artist-art/${id}.png`)),
  (id, svg) => writeFile(url(`logo-studies/with-artists/${id}.svg`), svg),
)
await Promise.all([
  writeGallery('choices.html', false),
  writeGallery('refinements.html', true, artistProofs),
])
console.log('Wrote both logo galleries, 41 standalone marks and three optional artist lockups.')
