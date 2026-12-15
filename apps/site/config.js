import template from './site.template.json'

export { template }
export const roman = ['I', 'II', 'III', 'IV']
export const $ = (key) => document.getElementById(key)
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  )
export const isFile = location.protocol === 'file:'

export function assetPath(value, kind) {
  const relative =
    typeof value === 'string' && /^(media|brand)\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.[a-z0-9]+$/i.test(value)
  if (!relative || value.includes('..')) return false
  const allowed = {
    image: /\.(webp|png|jpe?g|svg|avif)$/i,
    video: /\.(mp4|webm)$/i,
    audio: /\.(m4a|aac|opus|ogg)$/i,
  }
  return allowed[kind].test(value)
}
export function normalize(source, fallback = template) {
  function merge(value, original) {
    if (typeof original === 'string') return typeof value === 'string' ? value : original
    if (Array.isArray(original)) {
      if (original === fallback.splash) {
        const lines = Array.isArray(value) ? value.filter((v) => typeof v === 'string' && v.trim()) : []
        return lines.length ? lines : [...original]
      }
      return original.map((item, index) => merge(value?.[index], item))
    }
    return Object.fromEntries(Object.entries(original).map(([key, item]) => [key, merge(value?.[key], item)]))
  }
  const site = merge(source, fallback)
  for (const [key, path] of Object.entries(site.assets)) {
    if (!assetPath(path, key === 'film' ? 'video' : 'image')) site.assets[key] = fallback.assets[key]
  }
  for (const [i, artist] of site.artists.entries()) {
    artist.id = fallback.artists[i].id
    if (!assetPath(artist.portrait, 'image')) artist.portrait = fallback.artists[i].portrait
    if (!assetPath(artist.clip, 'video')) artist.clip = fallback.artists[i].clip
    if (!assetPath(artist.audio, 'audio')) artist.audio = ''
    if (!/^(100|\d{1,2})%$/.test(artist.position)) artist.position = fallback.artists[i].position
  }
  if (!/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(site.booking.email)) site.booking.email = fallback.booking.email
  return site
}

const embedded = typeof PUBLIC_SITE === 'undefined' ? template : PUBLIC_SITE
export let config = normalize(embedded)
export const copy = (key) => key.split('.').reduce((value, part) => value?.[part], config) ?? ''
export const h = (key) => esc(copy(key))
export const words = (key, values) => copy(key).replace(/\{(\w+)\}/g, (_, field) => values[field] ?? '')
export const asset = (key) => config.assets[key]
export function bind(root = document) {
  for (const node of root.querySelectorAll('[data-copy]')) node.textContent = copy(node.dataset.copy)
  for (const node of root.querySelectorAll('[data-asset]')) node.src = asset(node.dataset.asset)
  for (const node of root.querySelectorAll('[data-aria]'))
    node.setAttribute('aria-label', copy(node.dataset.aria))
}
export async function readConfig() {
  if (!isFile) {
    try {
      const response = await fetch('site.json', { cache: 'no-cache' })
      if (response.ok) config = normalize(await response.json(), config)
    } catch {
      /* The built HTML carries an offline fallback. */
    }
  }
  document.title = copy('page.title')
  document.querySelector('meta[name=description]').content = copy('page.description')
  document.querySelector('meta[property="og:image"]').content = 'https://cyberangels.run/' + asset('wide')
  bind()
}
export async function send(action, payload, media = false) {
  if (isFile) throw Error(copy('terminal.offline'))
  const response = await fetch('api.php?action=' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    const body = await response.json().catch(() => ({}))
    throw Error(body.error || copy('terminal.failure'))
  }
  return media ? response.blob() : response.json()
}
export async function shows() {
  const response = await fetch('api.php?action=shows')
  if (!response.ok || isFile) throw Error(copy('sightings.offline'))
  return response.json()
}
export function stamp(when) {
  return new Date(when * 1000).toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' })
}
export function clipCopy(text) {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text)
  const field = document.createElement('textarea')
  field.value = text
  field.style.cssText = 'position:fixed;opacity:0'
  const root = document.querySelector('dialog[open]') || document.body
  root.append(field)
  field.select()
  const okay = document.execCommand('copy')
  field.remove()
  return okay ? Promise.resolve() : Promise.reject(Error())
}
