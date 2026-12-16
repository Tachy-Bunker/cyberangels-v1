import { chromium } from 'playwright-core'
import fs from 'node:fs'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { strict as assert } from 'node:assert'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { spawn } from 'node:child_process'
import JSZip from 'jszip'
import jsQR from 'jsqr'
import sharp from 'sharp'
import { cgiConfig, run } from '../scripts/php.mjs'

fs.mkdirSync('tmp', { recursive: true })
const base = fs.mkdtempSync(resolve('tmp/check-'))
const queue = join(base, 'queue'),
  home = join(base, 'private')
run(queue, 'server/setup.php', '--local')
console.log(run(queue, 'tests/queue.php'))
run(home, 'server/setup.php', '--local')
run(home, 'tests/chat-seed.php')
const keys = Object.values(JSON.parse(fs.readFileSync(join(home, 'operator-keys.json'))))
const free = createServer().listen(0, '127.0.0.1')
await once(free, 'listening')
const port = free.address().port
await new Promise((r) => free.close(r))
const child = spawn(process.execPath, ['scripts/local.mjs'], {
  env: { ...process.env, ...cgiConfig(home), PORT: String(port), HELLNET_HOME: home },
  stdio: ['ignore', 'inherit', 'inherit'],
})
const baseURL = 'http://127.0.0.1:' + port + '/'
const api = (action, body, key = '') =>
  fetch(baseURL + 'api.php?action=' + action, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Hellnet-Key': key },
    body: JSON.stringify(body),
  })
let browser
try {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(baseURL)).ok) break
    } catch {}
    await new Promise((r) => setTimeout(r, 80))
  }
  assert.equal((await api('load', {})).status, 401)
  const show = {
    when: '2099-12-01T22:00',
    zone: 'Europe/Paris',
    venue: 'Test Hall',
    city: 'Test City',
    published: true,
    url: 'https://example.test/',
    notes: 'private',
  }
  const data = { shows: [show, { ...show, published: false }], bookings: [], posts: [], lore: [], drafts: [] }
  assert.equal((await api('save', { rev: 0, data }, keys[0])).status, 200)
  assert.equal((await api('save', { rev: 0, data }, keys[1])).status, 409)
  assert.equal(
    (await api('save', { rev: 1, data: { ...data, shows: [{ ...show, zone: 'bad input' }] } }, keys[1]))
      .status,
    422
  )
  const shows = await (await fetch(baseURL + 'api.php?action=shows')).json()
  assert.equal(shows.shows.length, 1)
  assert(!('notes' in shows.shows[0]))
  const ics = await (await fetch(baseURL + 'calendar.php')).text()
  assert(ics.includes('DTSTART:20991201T210000Z'))
  assert.equal(ics.match(/BEGIN:VEVENT/g)?.length, 1)
  assert(ics.split('\r\n').every((l) => Buffer.byteLength(l) <= 75))
  assert(!ics.includes('private'))
  assert(!(await (await fetch(baseURL + 'calendar.php?id=unknown')).text()).includes('BEGIN:VEVENT'))
  assert.equal((await api('moderate', {})).status, 401)
  assert.equal((await api('puzzle', { answer: 'wrong' })).status, 404)
  const unavailable = await fetch(baseURL + 'preview.mp4')
  const stub = Buffer.from(await unavailable.arrayBuffer())
  assert(
    unavailable.status === 404 || stub.equals(fs.readFileSync('dist/public/index.html')),
    'Unexpected public tape response ' +
      unavailable.status +
      ' ' +
      unavailable.headers.get('content-type') +
      ' / ' +
      stub.length
  )
  assert(!fs.existsSync('dist/public/preview.mp4'))
  assert(!fs.existsSync('dist/public/hellnet/index.html'))
  assert(!(await (await fetch(baseURL + 'hellnet/index.html')).text()).includes('id="projectFile"'))
  assert.equal(
    (await api('chat', { room: 'music', cmd: 'say', alias: 'SYS', message: '', client: crypto.randomUUID() }))
      .status,
    422
  )
  const exe =
    process.env.CHROME ||
    [
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      '/usr/bin/chromium',
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ].find((p) => fs.existsSync(p))
  browser = await chromium.launch({ executablePath: exe, headless: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 940 } })
  const errors = []
  page.setDefaultTimeout(7500)
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('dialog', (d) => d.accept())
  const el = (k) => page.locator('#' + k)
  const nav = (name) => page.locator('nav').getByText(name, { exact: true }).click()
  const shot = async (name, fullPage = false) => {
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(200)
    await page.screenshot({ path: 'tmp/' + name + '.jpg', quality: 90, fullPage })
  }
  const download = async (k, file) => {
    const event = page.waitForEvent('download', { timeout: 20000 })
    await el(k).click()
    await (await event).saveAs('tmp/' + file)
  }
  const radioBindings = JSON.parse(fs.readFileSync('apps/site/site.json')).artists.map((a) => a.audio)
  const partialAudio = await fetch(baseURL + radioBindings[0], { headers: { Range: 'bytes=0-2047' } })
  assert.equal(partialAudio.status, 206)
  assert.equal((await partialAudio.arrayBuffer()).byteLength, 2048)
  await page.addInitScript(() => {
    const createSource = AudioContext.prototype.createMediaElementSource
    window.radioTapes = []
    AudioContext.prototype.createMediaElementSource = function (tape) {
      const state = { tape, firstSeek: null }
      tape.addEventListener('seeked', () => (state.firstSeek ??= tape.currentTime))
      window.radioTapes.push(state)
      return createSource.call(this, tape)
    }
  })
  await page.goto(baseURL)
  await el('sightings').click()
  await el('dates').getByText('Test City', { exact: false }).waitFor()
  await el('close').click()
  await shot('site', true)
  assert.equal(await el('sceneArt').evaluate((img) => img.naturalWidth), 1920)
  assert.equal(await el('watch').count(), 0)
  assert.equal(await el('power').getAttribute('aria-pressed'), 'false')
  await el('tuner').focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await el('power').getAttribute('aria-pressed'), 'true')
  for (const [station, path] of radioBindings.entries()) {
    if (station > 0) {
      await el('tuner').evaluate((input, value) => {
        input.value = value
        input.dispatchEvent(new Event('input', { bubbles: true }))
      }, station * 100)
    }
    await page.waitForFunction(
      (i) => {
        const state = window.radioTapes[i]
        return state?.firstSeek !== null && state?.tape.readyState >= 3 && !state.tape.paused
      },
      station,
      { timeout: 10000 }
    )
    const settings = await page.evaluate((i) => {
      const { tape, firstSeek } = window.radioTapes[i]
      return { src: tape.currentSrc, loop: tape.loop, firstSeek, duration: tape.duration }
    }, station)
    assert.equal(settings.src, baseURL + path)
    assert(settings.loop && settings.firstSeek >= 0 && settings.firstSeek < settings.duration)
  }
  const offsets = await page.evaluate(() => window.radioTapes.map(({ firstSeek }) => firstSeek))
  assert.equal(new Set(offsets).size, 4)
  await page.evaluate(() => {
    const { tape } = window.radioTapes.at(-1)
    tape.currentTime = tape.duration - 0.1
  })
  await page.waitForFunction(() => {
    const { tape } = window.radioTapes.at(-1)
    return !tape.seeking && tape.currentTime < 1
  })
  await el('power').click()
  assert.equal(await el('power').getAttribute('aria-pressed'), 'false')
  await page.waitForFunction(() => window.radioTapes.every(({ tape }) => tape.paused))
  await el('evidence').click()
  await el('next').click()
  await el('close').click()
  for (let i = 0; i < 4; i++) {
    await page.goto(baseURL + '#signal/' + ['I', 'II', 'III', 'IV'][i])
    await el('lang').waitFor()
    await el('lang').click()
    assert.equal(await el('bio').getAttribute('lang'), 'fr')
    await el('close').click()
  }
  await el('application').click()
  await el('alias').waitFor()
  assert.equal(await page.evaluate(() => document.activeElement.id), 'alias')
  await el('alias').fill('Rehearsal')
  await download('camera', 'badge.png')
  const badge = await sharp('tmp/badge.png').ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  assert.equal(
    jsQR(new Uint8ClampedArray(badge.data), badge.info.width, badge.info.height)?.data,
    'http://cyberangels.run'
  )
  for (const [hash, selector] of [
    ['#bk', '.booking-slip'],
    ['#nw-bk', '#signup'],
    ['#nw', '#signup'],
  ]) {
    await page.goto(baseURL + hash)
    await page.locator(selector).waitFor()
    if (hash === '#nw') {
      assert.equal(await el('modalName').textContent(), 'Join the hunt!')
      assert.equal(await el('modalRss').isVisible(), true)
      assert.equal(await el('body').locator('h2').count(), 0)
      assert.equal(
        await el('body')
          .getByText(/Darksynth earthquakes will happen/)
          .count(),
        1
      )
    }
    if (hash.includes('bk'))
      assert.match(await page.locator('.booking-slip a').getAttribute('href'), /^mailto:/)
  }
  await el('close').click()
  await el('chat').click()
  await el('log').locator('p[id]').last().waitFor()
  assert.equal(await el('log').locator('p[id]').count(), 30)
  assert.match(await el('log').locator('p[id]').last().textContent(), /Archive line 068/)
  await el('log').evaluate((node) => {
    node.scrollTop = 0
  })
  await el('log')
    .getByText(/Archive line 009/)
    .waitFor()
  assert.equal(await el('log').locator('p[id]').count(), 60)
  await el('log').evaluate((node) => {
    node.scrollTop = 0
  })
  await el('log')
    .getByText(/Archive line 001/)
    .waitFor()
  assert.equal(await el('log').locator('p[id]').count(), 68)
  const permalink = await el('log').locator('.message-link').nth(8).getAttribute('href')
  await page.goto(baseURL + permalink)
  await el('log')
    .locator('.linked')
    .getByText(/Archive line 009/)
    .waitFor()
  await page.goto(baseURL + '#chat/lobby')
  await el('line').fill('Anonymous witness')
  await el('line').press('Enter')
  await el('log')
    .getByText(/Anonymous witness/)
    .waitFor()
  assert.equal(await el('sender').textContent(), 'Guest1 >')
  const guestCookie = (await page.context().cookies()).find((c) => c.name === 'hellnet_guest')
  assert(guestCookie?.httpOnly)
  const anotherGuest = await (
    await api('chat', { cmd: 'say', room: 'lobby', message: 'Second witness' })
  ).json()
  assert.equal(anotherGuest.guest, 'Guest2')
  await page.reload()
  await el('sender').getByText('Guest1 >').waitFor()
  await page.getByText('#music', { exact: true }).click()
  assert.equal(await el('line').getAttribute('placeholder'), '/signup [nickname] [password]')
  assert.equal(await page.locator('.chatdesk a[href="#case"]').count(), 0)
  assert.equal(await page.locator('.hint').isVisible(), false)
  assert.equal(await page.locator('#radioNewsletter h2').textContent(), 'Sightings newsletter')
  assert.equal(await page.locator('#radioNewsletter .newsletter-title a').textContent(), 'RSS')
  await shot('signup')
  const command = async (line, pattern) => {
    await el('line').fill(line)
    await el('line').press('Enter')
    await el('radioStatus').getByText(pattern).waitFor()
  }
  await command('/music', /not been released/)
  await command('/next', /Next Earthquake/)
  assert.match(await el('radioStatus').textContent(), /Test Hall/)
  await el('line').fill('/ear')
  await el('prompt')
    .getByText(/List all confirmed/)
    .waitFor()
  await el('line').press('Tab')
  assert.equal(await el('line').inputValue(), '/earthquakes ')
  await el('line').fill('/ea')
  await el('line').press('Space')
  assert.equal(await el('line').inputValue(), '/earthquakes ')
  await command('/earthquakes', /Confirmed Earthquakes/)
  assert.equal(await el('radioStatus').locator('a').count(), 2)
  assert.equal(
    (await api('save', { rev: 1, data: { ...data, musicUrl: 'http://example.test/invalid' } }, keys[0]))
      .status,
    422
  )
  assert.equal(
    (await api('save', { rev: 1, data: { ...data, musicUrl: 'https://example.test/collective' } }, keys[0]))
      .status,
    200
  )
  await command('/music', /Recovered recordings/)
  assert.equal(await el('radioStatus').locator('a').getAttribute('href'), 'https://example.test/collective')
  const nick = 'Rehearsal_07-X'
  const first = crypto.randomUUID(),
    last = crypto.randomUUID()
  await el('line').pressSequentially('/signup ' + nick + ' ')
  assert.equal(await el('line').getAttribute('type'), 'password')
  await command(first, /Connected as/)
  assert.equal(await el('sender').textContent(), nick + ' >')
  const session = (await page.context().cookies()).find((c) => c.name === 'hellnet_room')
  assert(session.httpOnly && session.sameSite === 'Strict')
  await command('/help', /reset deletes/)
  await command('/?', /reset deletes/)
  const register = async (nickname) =>
    api('chat', { cmd: 'signup', room: 'lobby', nickname, password: first })
  assert.equal((await register(nick.toLowerCase())).status, 422)
  for (const name of ['bad.space', 'bad name', 'ééé', '🐉', 'bad!'])
    assert.equal((await register(name)).status, 422)
  await command('Temporary note', /Transmitted/)
  await command('/logout', /Signed out/)
  await command('/login ' + nick + ' ' + last, /incorrect/)
  await command('/login ' + nick.toLowerCase() + ' ' + first, /Connected as/)
  const before = await api('chat', { cmd: 'login', room: 'lobby', nickname: nick, password: first })
  const extra = before.headers.get('set-cookie').split(';')[0]
  await command('/reset', /Account deleted/)
  const stale = await fetch(baseURL + 'api.php?action=chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: extra },
    body: JSON.stringify({ cmd: 'read', room: 'music' }),
  })
  const cleared = await stale.json()
  assert.equal(cleared.nickname, null)
  assert.equal(cleared.messages.length, 0)
  await command('/signup ' + nick + ' ' + last, /Connected as/)
  assert(!(await el('log').textContent()).includes(first))
  assert(!(await el('log').textContent()).includes(last))
  assert.equal(
    (await api('chat', { cmd: 'login', room: 'lobby', nickname: nick, password: first })).status,
    401
  )
  const blocked = await page.request.post(baseURL + 'api.php?action=chat', {
    data: { cmd: 'say', room: 'music', message: '/login nick secret' },
  })
  assert.equal(blocked.status(), 422)
  console.log('Room signup, duplicate prevention, login, help, session revocation and reset passed.')
  await el('line').fill('The last song! https://example.test/music')
  await el('say').locator('button').click()
  await el('log')
    .getByText(/The last song/)
    .waitFor()
  assert.equal(
    await el('log').locator('a:not(.message-link)').getAttribute('href'),
    'https://example.test/music'
  )
  assert(!(await el('log').textContent()).match(/#[a-f0-9]{8}/))
  await shot('chat')
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  await el('log').getByRole('button', { name: 'Copy text' }).click()
  await el('radioStatus').getByText('Text copied.').waitFor()
  assert.equal(
    await page.evaluate(() => navigator.clipboard.readText()),
    'The last song! https://example.test/music'
  )
  const chat = await (await api('chat', { room: 'music' })).json()
  assert.equal(chat.messages.length, 1)
  assert(!('sender' in chat.messages[0]) && !('tag' in chat.messages[0]))
  assert.equal((await api('chat', { room: 'shows' })).status, 422)
  await command('/case', /earthquakes/)
  assert.equal(await el('traces').count(), 0)
  for (const hash of ['#case', '#report', '#tape']) {
    await page.goto(baseURL + hash)
    await el('modal').waitFor({ state: 'hidden' })
    assert.equal(await el('reward').count(), 0)
  }
  await page.goto(baseURL + '#nw')
  await el('email').fill('reader@example.test')
  await el('signup').locator('.primary').click()
  await el('result')
    .getByText(/Check your inbox/)
    .waitFor()
  run(home, 'server/worker.php')
  const capture = () =>
    fs.readdirSync(home + '/outbox').map((p) => fs.readFileSync(home + '/outbox/' + p, 'utf8'))
  const respond = async (mode) => {
    const url = capture()
      .find((s) => s.includes('mode=' + mode))
      .match(/respond\.php[^"]+/)[0]
      .replace('&amp;', '&')
    await page.goto(baseURL + url)
    await page.locator('form button').click()
  }
  await respond('confirm')
  await page.goto(baseURL + 'hellnet/')
  assert.equal(await el('canvas').count(), 0)
  await el('operatorKey').fill(keys[2])
  await el('signIn').click()
  await el('canvas').waitFor()
  await shot('studio')
  await el('connect').click()
  await el('dismiss').click()
  await el('connect').click()
  await el('pull').click()
  await nav('Shows')
  assert.equal(await el('musicUrl').inputValue(), 'https://example.test/collective')
  await el('musicUrl').fill('https://example.test/next')
  await el('musicForm').locator('button').click()
  await el('connect').click()
  await el('push').click()
  await el('dialog').waitFor({ state: 'hidden' })
  assert.equal(
    (await (await fetch(baseURL + 'api.php?action=shows')).json()).musicUrl,
    'https://example.test/next'
  )
  await nav('Radio')
  await el('modQueue')
    .getByText(/The last song/)
    .waitFor()
  await el('mute0').click()
  await el('modQueue')
    .getByText(/The last song/)
    .waitFor({ state: 'hidden' })
  assert.equal(
    (
      await page.request.post(baseURL + 'api.php?action=chat', {
        data: { cmd: 'say', room: 'music', message: 'Muted' },
      })
    ).status(),
    403
  )
  await nav('Newsletters')
  await shot('newsletter')
  await el('subject').fill('01 · The first tremor')
  await el('body').fill('Private test newsletter')
  await el('queue').click()
  await el('events')
    .getByText(/handed off/)
    .waitFor()
  const feed = await (await fetch(baseURL + 'feed.php')).text()
  assert(
    feed.includes('The first tremor') &&
      !feed.includes('reader@example.test') &&
      !feed.includes('Witness statements')
  )
  assert.equal(
    await page.evaluate(
      (text) => new DOMParser().parseFromString(text, 'application/xml').querySelectorAll('item').length,
      feed
    ),
    1
  )
  run(home, 'server/worker.php')
  assert.equal(capture().length, 2)
  await respond('leave')
  assert.equal((await (await api('load', {}, keys[3])).json()).readers, 0)
  console.log('HTTP, consent, four operators, revision conflict and capture checks passed.')
  await page.goto(pathToFileURL(resolve('dist/windows/Hellnet.html')).href)
  await el('canvas').waitFor()
  await nav('Website')
  await el('siteSection').selectOption('poster')
  await page.getByText('Price', { exact: true }).locator('input').fill('DCC')
  await download('siteExport', 'export-site.json')
  assert.equal(JSON.parse(fs.readFileSync('tmp/export-site.json')).poster.price, 'DCC')
  await el('siteSection').selectOption('artists')
  await page
    .getByLabel('Attach asset for audio')
    .first()
    .setInputFiles({
      name: 'station.m4a',
      mimeType: 'audio/mp4',
      buffer: Buffer.from('asset export fixture'),
    })
  await el('siteStatus').getByText('Attached station.m4a').waitFor()
  await download('siteZip', 'site-content.zip')
  const siteZip = await JSZip.loadAsync(fs.readFileSync('tmp/site-content.zip'))
  const siteJson = JSON.parse(await siteZip.file('site.json').async('text'))
  assert(siteZip.file(siteJson.artists[0].audio))
  await nav('Design')
  await el('export').click()
  await download('png', 'poster.png')
  const meta = await sharp('tmp/poster.png').metadata()
  assert.deepEqual([meta.width, meta.height], [1080, 1350])
  await el('format').selectOption({ label: 'Story · 9:16' })
  await shot('story')
  await el('duplicate').click()
  await el('importMedia').setInputFiles(resolve('media/artist/dusk.mp4'))
  await page.waitForTimeout(600)
  await el('play').click()
  await page.waitForTimeout(300)
  assert.equal(await el('play').textContent(), 'Stop')
  await el('play').click()
  await el('importMedia').setInputFiles(resolve('media/artist/dusk.webp'))
  await page.waitForTimeout(400)
  await el('export').click()
  await download('zip', 'carousel.zip')
  assert.equal(Object.keys((await JSZip.loadAsync(fs.readFileSync('tmp/carousel.zip'))).files).length, 2)
  await el('width').fill('640')
  await el('height').fill('480')
  await el('height').blur()
  await el('mark').selectOption({ label: 'CyberAngels' })
  await el('motion').selectOption({ label: 'Still' })
  await el('seconds').fill('2')
  await el('play').click()
  await page.getByRole('button', { name: 'Stop', exact: true }).waitFor()
  const sealPixels = () =>
    el('canvas').evaluate((canvas) => {
      const top = Math.floor(canvas.height * 0.062)
      const height = Math.ceil(Math.min(canvas.width, canvas.height) * 0.02)
      const ctx = canvas.getContext('2d')
      return Array.from(ctx.getImageData(0, top, canvas.width, height).data)
    })
  await page.waitForTimeout(100)
  const firstFrame = await sealPixels()
  await page.waitForTimeout(300)
  assert.notDeepEqual(await sealPixels(), firstFrame, 'The halo dots should move over a still background')
  await el('play').click()
  const wav = Buffer.alloc(44144)
  wav.write('RIFF')
  wav.writeUInt32LE(wav.length - 8, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(22050, 24)
  wav.writeUInt32LE(44100, 28)
  wav.writeUInt16LE(2, 32)
  wav.writeUInt16LE(16, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(wav.length - 44, 40)
  for (let i = 44; i < wav.length; i += 2) wav.writeInt16LE(Math.round(1000 * Math.sin(i / 50)), i)
  await el('music').setInputFiles({ name: 'tone.wav', mimeType: 'audio/wav', buffer: wav })
  await el('clearMusic').waitFor()
  await el('seconds').fill('1')
  await el('export').click()
  await download('video', 'video.webm')
  assert(fs.statSync('tmp/video.webm').size > 1000)
  await nav('Lore')
  await el('importLore').setInputFiles({
    name: 'verse.md',
    mimeType: 'text/markdown',
    buffer: Buffer.from('# Test\n- Imported verse'),
  })
  await el('query').fill('Imported verse')
  await el('use0').click()
  assert.equal(await el('sub').inputValue(), 'Imported verse')
  await nav('Timeline')
  await el('title').fill('A private rehearsal')
  await el('socialForm').locator('.primary').click()
  await nav('Bookings')
  await el('city').fill('Lyon')
  await el('venue').fill('Hold only')
  await el('recordForm').locator('.primary').click()
  await nav('Shows')
  await el('city').fill('Lyon')
  await el('venue').fill('Private')
  await el('when').fill('2099-02-28T15:00')
  await el('recordForm').locator('.primary').click()
  await download('save', 'roundtrip.hellnet')
  const project = JSON.parse(fs.readFileSync('tmp/roundtrip.hellnet'))
  assert.equal(project.bookings.length, 1)
  assert.equal(project.posts.length, 1)
  assert.equal(project.shows[0].published, false)
  assert.equal(project.pages.length, 2)
  assert.equal(Object.keys(project.assets).length, 1)
  await el('projectFile').setInputFiles(resolve('tmp/roundtrip.hellnet'))
  await el('canvas').waitFor()
  await page.setViewportSize({ width: 390, height: 850 })
  await shot('studio-mobile')
  for (const name of ['Design', 'Lore', 'Newsletters', 'Timeline', 'Bookings', 'Shows']) {
    await nav(name)
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Mobile overflow on ' + name
    )
  }
  await page.goto(pathToFileURL(resolve('dist/public/index.html')).href)
  await shot('mobile', true)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(pathToFileURL(resolve('dist/public/index.html')).href + '#signal/I')
  assert(await page.locator('.crt').evaluate((v) => v.paused))
  await page.keyboard.press('Escape')
  const fonts = await page.evaluate(() => [...document.fonts].map((f) => f.family))
  assert.deepEqual(fonts.sort(), ['Fire', 'VT323'])
  for (const width of [320, 390, 768, 820, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    assert(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      'Site overflow ' + width
    )
  }
  assert.deepEqual(errors, [])
  console.log(
    'Calendar, RSS, channel separation, message links, copy, pagination, mute and hidden ARG routes passed.'
  )
  console.log('Studio, project transfer, PNG, carousel, WebM, mobile and site checks passed.')
} finally {
  await browser?.close()
  child.kill()
  fs.rmSync(base, { recursive: true, force: true })
}
