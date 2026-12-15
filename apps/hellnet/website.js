import JSZip from 'jszip'
import { download } from './art.js'
import { normalize, template, assetPath } from '../site/config.js'

const labels = {
  page: 'Page & dialogs',
  poster: 'Warrant & reward',
  assets: 'Scene assets',
  artists: 'Artists & radio tapes',
  radio: 'Porch equipment',
  booking: 'Investigation & booking',
  sightings: 'Earthquakes & music',
  card: 'Hunter card',
  credits: 'Credits & privacy',
  newsletter: 'Newsletter signup',
  terminal: 'Minitel',
  hints: 'Command hints',
  puzzle: 'Case file & clues',
  splash: 'Rotating dispatches',
}
const kindFor = (key) => (key === 'audio' ? 'audio' : ['film', 'clip'].includes(key) ? 'video' : 'image')
const isAsset = (path) =>
  path[0] === 'assets' || (path[0] === 'artists' && ['audio', 'portrait', 'clip'].includes(path.at(-1)))
const by = (path, root) => path.reduce((value, part) => value[part], root)
const jsonFile = (data) => new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' })

export function website() {
  return `<section class="panel block web-editor">
    <div class="tabs">
      <button id="siteImport" class="btn">Import site.json</button>
      <button id="siteTemplate" class="btn">Download template</button>
      <button id="siteExport" class="btn primary">Export site.json</button>
      <button id="siteZip" class="btn">Export JSON + attached assets</button>
    </div>
    <input id="siteFile" type="file" accept=".json,application/json" hidden>
    <label>Section<select id="siteSection">${Object.entries(labels)
      .map(([key, name]) => '<option value="' + key + '">' + name + '</option>')
      .join('')}</select></label>
    <div id="siteFields"></div><p id="siteStatus" role="status"></p>
  </section>`
}

export function editWebsite(project, save) {
  const section = document.getElementById('siteSection')
  const fields = document.getElementById('siteFields')
  const file = document.getElementById('siteFile')
  const status = document.getElementById('siteStatus')
  const get = (id) => document.getElementById(id)
  project.website ??= { content: normalize({}, template), media: {} }
  const draft = project.website
  draft.content = normalize(draft.content)
  draft.media ??= {}

  function showField(path, parent, value) {
    const key = path.at(-1)
    if (key === 'id') return
    const wrap = document.createElement('label')
    wrap.textContent =
      typeof key === 'number'
        ? 'Dispatch ' + (key + 1)
        : key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase())
    const control = document.createElement(value.length > 78 ? 'textarea' : 'input')
    control.value = value
    const target = by(path.slice(0, -1), draft.content)
    control.oninput = () => {
      target[key] = control.value
      save()
    }
    wrap.append(control)
    if (isAsset(path)) {
      const upload = document.createElement('input')
      upload.type = 'file'
      const kind = kindFor(key)
      // M4A and Opus may be reported by the OS as generic binary files.
      upload.accept =
        kind === 'audio'
          ? '.m4a,.aac,.opus,.ogg'
          : kind === 'video'
            ? '.mp4,.webm'
            : '.webp,.png,.jpeg,.jpg,.avif,.svg'
      upload.setAttribute('aria-label', 'Attach asset for ' + key)
      upload.onchange = () => {
        const input = upload.files[0]
        if (!input) return
        const base = input.name
          .toLowerCase()
          .replace(/[^a-z0-9._-]/g, '-')
          .replace(/\.+(?=\.)/g, '')
        const filename =
          'media/custom/' +
          (path[0] === 'artists' ? draft.content.artists[path[1]].id + '-' : '') +
          key +
          '-' +
          base
        if (!assetPath(filename, kind)) {
          status.textContent = 'The file type is unsupported for this field.'
          return
        }
        const reader = new FileReader()
        reader.onload = () => {
          draft.media[filename] = String(reader.result)
          control.value = target[key] = filename
          status.textContent = 'Attached ' + base
          save()
        }
        reader.onerror = () => {
          status.textContent = 'The file could not be read.'
        }
        reader.readAsDataURL(input)
      }
      wrap.append(upload)
    }
    parent.append(wrap)
  }
  function draw() {
    fields.replaceChildren()
    const key = section.value
    if (key === 'artists') {
      for (const [index, artist] of draft.content.artists.entries()) {
        const group = document.createElement('details')
        group.open = !index
        group.className = 'web-fields'
        const summary = document.createElement('summary')
        summary.textContent = artist.name
        group.append(summary)
        for (const [field, value] of Object.entries(artist)) showField([key, index, field], group, value)
        fields.append(group)
      }
    } else {
      const group = document.createElement('div')
      group.className = 'web-fields'
      const values = draft.content[key]
      for (const [field, value] of Object.entries(values))
        showField([key, Array.isArray(values) ? Number(field) : field], group, value)
      fields.append(group)
    }
    if (key === 'splash') {
      const add = document.createElement('button')
      add.className = 'btn'
      add.textContent = 'Add dispatch'
      add.onclick = () => {
        draft.content.splash.push('')
        save()
        draw()
      }
      fields.append(add)
    }
  }
  function validContent() {
    const content = normalize(draft.content)
    const paths = [
      ...Object.entries(draft.content.assets),
      ...draft.content.artists.flatMap((artist) =>
        ['portrait', 'clip', 'audio'].map((key) => [key, artist[key]])
      ),
    ]
    for (const [key, value] of paths) {
      if (key === 'audio' && !value) continue
      if (!assetPath(value, kindFor(key)))
        throw Error('Use a relative media/ or brand/ path for ' + key + '.')
    }
    if (content.booking.email !== draft.content.booking.email) throw Error('Enter a booking email address.')
    return content
  }
  section.onchange = draw
  get('siteImport').onclick = () => file.click()
  file.onchange = async () => {
    const input = file.files[0]
    file.value = ''
    if (!input) return
    try {
      const parsed = JSON.parse(await input.text())
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !(parsed.page || parsed.poster))
        throw Error('Choose a CyberAngels site.json file.')
      draft.content = normalize(parsed, template)
      status.textContent = 'Imported site.json'
      save()
      draw()
    } catch (error) {
      status.textContent = error.message
    }
  }
  get('siteTemplate').onclick = () => download(jsonFile(template), 'site.template.json')
  get('siteExport').onclick = () => {
    try {
      download(jsonFile(validContent()), 'site.json')
    } catch (error) {
      status.textContent = error.message
    }
  }
  get('siteZip').onclick = async () => {
    const button = get('siteZip')
    button.disabled = true
    try {
      const content = validContent()
      const zip = new JSZip()
      zip.file('site.json', jsonFile(content))
      const paths = new Set([
        ...Object.values(content.assets),
        ...content.artists.flatMap((artist) => [artist.portrait, artist.clip, artist.audio]),
      ])
      for (const path of paths) {
        const url = draft.media[path]
        if (!path || !url?.includes(';base64,')) continue
        zip.file(path, url.split(';base64,')[1], { base64: true })
      }
      download(await zip.generateAsync({ type: 'blob' }), 'cyberangels-site-content.zip')
    } catch (error) {
      status.textContent = error.message
    } finally {
      button.disabled = false
    }
  }
  draw()
}
