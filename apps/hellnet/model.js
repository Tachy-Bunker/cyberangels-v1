import warrants from '../../lore/warrants.md'
import dispatches from '../../lore/dispatches.md'
import { page } from './art.js'
export const id = () => crypto.randomUUID()
export const sharedKeys = ['lore', 'shows', 'bookings', 'posts', 'drafts']
export const teamFields = [...sharedKeys, 'musicUrl']
export function create() {
  const drafts = dispatches
    .split(/^## /m)
    .slice(1, 4)
    .map((chunk, i) => {
      const [subject, body] = chunk.trim().split(/\r?\n/)
      return { uid: 'origin-0' + (i + 1), kind: 'story', subject, body, theme: 'Ember', link: '' }
    })
  return {
    version: 1,
    title: 'Hell’s Most Wanted',
    width: 1080,
    height: 1350,
    assets: {},
    musicUrl: '',
    pages: [page()],
    lore: [
      { name: 'warrants.md', text: warrants },
      { name: 'dispatches.md', text: dispatches },
    ],
    shows: [],
    bookings: [],
    posts: [],
    drafts,
  }
}
export const goodSize = (w, h) =>
  [w, h].every((n) => Number.isInteger(n) && n >= 64 && n <= 16384) && w * h <= 48000000
export function validate(data) {
  const check = (ok) => {
    if (!ok) throw Error('Invalid project. Check the file format and media.')
  }
  check(data?.version === 1 && typeof data.title === 'string' && goodSize(data.width, data.height))
  data.musicUrl ??= ''
  check(typeof data.musicUrl === 'string' && (!data.musicUrl || data.musicUrl.startsWith('https://')))
  if (data.soundtrack)
    check(
      typeof data.soundtrack.name === 'string' &&
        /^data:audio\/(mpeg|mp3|wav|x-wav|ogg|mp4|x-m4a|aac|flac);base64,/i.test(data.soundtrack.src)
    )
  check(data.assets && Array.isArray(data.pages) && data.pages.length > 0)
  for (const [key, src] of Object.entries(data.assets))
    check(
      /^[a-z0-9-]+$/.test(key) &&
        typeof src === 'string' &&
        /^data:(image\/(png|jpeg|webp|gif)|video\/(mp4|webm|quicktime));base64,/i.test(src)
    )
  for (const p of data.pages) {
    check(Object.entries(page()).every(([k, v]) => typeof p[k] === typeof v))
    check(
      p.seconds >= 1 && p.seconds <= 60 && p.zoom >= 100 && p.zoom <= 300 && p.scale >= 50 && p.scale <= 140
    )
  }
  for (const key of sharedKeys)
    check(
      Array.isArray(data[key]) &&
        data[key].every(
          (r) =>
            r &&
            typeof r === 'object' &&
            Object.values(r).every((v) => ['string', 'boolean', 'number'].includes(typeof v))
        )
    )
  check(data.lore.every((d) => typeof d.text === 'string' && typeof d.name === 'string'))
  return data
}
export function phrases(lore) {
  const rows = []
  for (const doc of lore) {
    let heading = doc.name
    for (const line of doc.text.split(/\r?\n/)) {
      if (/^#+ /.test(line)) {
        heading = line.replace(/^#+ /, '')
        continue
      }
      const text = line.replace(/^(?:[-*>+] |\d+\. )/, '').trim()
      if (text) rows.push({ source: doc.name + ' / ' + heading, text })
    }
  }
  return rows
}
let db
export async function local(mode, value) {
  if (!db)
    db = await new Promise((ok, fail) => {
      const r = indexedDB.open('cyberangel-hellnet-v1', 1)
      r.onupgradeneeded = () => r.result.createObjectStore('desk')
      r.onsuccess = () => ok(r.result)
      r.onerror = () => fail(r.error)
    })
  return new Promise((ok, fail) => {
    const tx = db.transaction('desk', mode),
      store = tx.objectStore('desk')
    const r = value ? store.put(value, 'project') : store.get('project')
    tx.oncomplete = () => ok(r.result)
    tx.onabort = () => fail(tx.error)
  })
}
