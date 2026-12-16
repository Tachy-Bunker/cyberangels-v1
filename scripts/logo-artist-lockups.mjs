const artists = [
  { id: 'zomby', name: 'zombyKlr' },
  { id: 'dusk', name: 'DuskDriver.xo' },
  { id: 'hysten', name: 'HYSTEN' },
  { id: 'tachy', name: 'Tachy Bunker' },
]

// Coordinates define print areas for artist art. The band's own symbol remains intact.
const layouts = [
  {
    id: 'DS-13',
    name: 'Evidence strip',
    detail: 'A wide artist strip for the foot of a warrant or flyer.',
    viewBox: '0 0 640 239',
    icon: [24, 18, 123, 108],
    wordmark: [172, 48, 437, 57],
    rule: 'M20 133H620',
    slots: [[22, 151, 139, 73], [175, 151, 139, 73], [328, 151, 139, 73], [481, 151, 139, 73]],
  },
  {
    id: 'DS-16',
    name: 'Four corners',
    detail: 'Four artist plates frame one central monogram.',
    viewBox: '0 0 640 239',
    icon: [190, 18, 260, 151],
    wordmark: [93, 186, 454, 35],
    rule: 'M184 25V166M456 25V166',
    slots: [[22, 19, 147, 74], [471, 19, 147, 74], [22, 103, 147, 74], [471, 103, 147, 74]],
  },
  {
    id: 'DS-19',
    name: 'Artist placards',
    detail: 'Four placards echo the four figures in the group mark.',
    viewBox: '0 0 640 239',
    icon: [254, 5, 132, 108],
    wordmark: [85, 109, 470, 43],
    rule: 'M22 124H78M562 124H618',
    slots: [[50, 165, 121, 62], [190, 165, 121, 62], [330, 165, 121, 62], [470, 165, 121, 62]],
  },
]

const view = ([x, y, w, h]) => `x="${x}" y="${y}" width="${w}" height="${h}"`

export async function buildArtistLockups(set, readAsset, writeAsset) {
  const data = await Promise.all(artists.map((artist) => readAsset(artist.id)))
  const definitions = artists.map((artist, i) =>
    `<symbol id="artist-${artist.id}" viewBox="0 0 144 100"><title>${artist.name} artwork</title><image width="144" height="100" href="data:image/png;base64,${data[i].toString('base64')}"/></symbol>`
  ).join('')

  const proofs = await Promise.all(layouts.map(async (layout) => {
    const mark = set.designs.find((design) => design.id === layout.id)
    if (!mark) throw Error(`Missing base mark for ${layout.id}`)
    const panels = layout.slots.map((slot, i) => {
      const [x, y, width, height] = slot
      return `<g id="${layout.id}-${artists[i].id}" transform="translate(${x} ${y})">
        <title>Artist artwork · ${artists[i].name}</title>
        <path d="M8 0H${width}V${height - 8}L${width - 8} ${height}H0V8Z" fill="#160d1f" stroke="currentColor" stroke-width="1.5"/>
        <use href="#artist-${artists[i].id}" ${view([7, 5, width - 14, height - 10])}/>
      </g>`
    }).join('')
    const art = `<svg ${view(layout.icon)} viewBox="0 0 120 104">${mark.art}</svg>
      <svg ${view(layout.wordmark)} viewBox="${set.wordmark.view}">${set.wordmark.shape}</svg>
      <path d="${layout.rule}" stroke="currentColor" fill="none" stroke-width="1" opacity=".65"/>
      ${panels}`
    await writeAsset(
      layout.id,
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${layout.viewBox}" color="${set.ink}" fill="currentColor"><title>${mark.name} with four artist plates</title><defs>${definitions}</defs>${art}</svg>\n`
    )
    return `<article class="artist-proof ds">
      <div class="artist-proof-title"><h3>${layout.id} · ${layout.name}</h3>
      <a data-artist-download href="logo-studies/with-artists/${layout.id}.svg" download="${layout.id}-with-artists.svg">SVG</a></div>
      <svg viewBox="${layout.viewBox}" class="artist-plate" role="img" aria-label="${mark.name} with four artist plates" fill="currentColor" data-ink="${set.ink}">${art}</svg>
      <p>${layout.detail}</p></article>`
  }))

  return {
    definitions,
    html: `<section class="family artist-family" aria-labelledby="artistTitle">
    <div class="family-title"><h2 id="artistTitle">With the artist marks</h2><p>Optional lockups</p></div>
    <div class="artist-grid">${proofs.join('\n')}</div>
    <p class="artist-note">The proofs use supplied artist artwork. DuskDriver.xo’s skyline holds his spot until a standalone logo is supplied.</p>
    </section>`,
  }
}
