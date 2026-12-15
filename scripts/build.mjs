import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { build } from 'esbuild'
import JSZip from 'jszip'
import './identity.mjs'
import './proof.mjs'

const read = (p) => fs.readFileSync(p, 'utf8')
const write = (p, v) => fs.writeFileSync(p, v)

const encode = (p, type) => 'data:' + type + ';base64,' + fs.readFileSync(p).toString('base64')
const pub = 'dist/public'
const files = new Set()
function publish(name, contents) {
  write(pub + '/' + name, contents)
  files.add(name)
}
const include = (file, name = file) => publish(name, fs.readFileSync(file))
for (const dir of [pub + '/brand', pub + '/hellnet', pub + '/licenses', 'dist/windows'])
  fs.mkdirSync(dir, { recursive: true })
fs.mkdirSync(pub + '/media/artist', { recursive: true })
for (const n of [
  'road.webp',
  'porch-wide.webp',
  'porch-tall.webp',
  'stone.webp',
  'grain.webp',
  '713.webp',
  '716.webp',
  '718.webp',
  'transmission.mp4',
  'Firebunker-Regular.ttf',
])
  include('media/' + n)
for (const name of ['zomby', 'dusk', 'hysten', 'tachy'])
  for (const ext of ['webp', 'mp4']) include('media/artist/' + name + '.' + ext)
for (const n of ['authority.svg', 'tales.svg', 'cyberangels.svg', 'sinners.svg', 'cinder.svg', 'ink.png'])
  include('brand/' + n)
for (const name of ['core', 'api', 'respond', 'worker', 'setup', 'radio', 'feed', 'calendar'])
  include('server/' + name + '.php', name + '.php')
const siteConfig = JSON.parse(read('apps/site/site.json'))
publish('site.json', JSON.stringify(siteConfig, null, 2) + String.fromCharCode(10))
for (const path of [
  ...Object.values(siteConfig.assets),
  ...siteConfig.artists.flatMap((artist) => [artist.portrait, artist.clip, artist.audio]),
]) {
  if (!path || files.has(path)) continue
  if (
    !/^(media|brand)\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:webp|png|jpe?g|svg|avif|mp4|webm|m4a|aac|opus|ogg)$/i.test(
      path
    ) ||
    path.includes('..')
  )
    throw Error('Unsupported public asset path: ' + path)
  if (!fs.statSync(path, { throwIfNoEntry: false })?.isFile()) throw Error('Missing public asset: ' + path)
  fs.mkdirSync(pub + '/' + path.slice(0, path.lastIndexOf('/')), { recursive: true })
  include(path)
}
const htmlEscape = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
let fonts = read('apps/fonts.css').replace(
  'Firebunker-Regular.ttf',
  encode('media/Firebunker-Regular.ttf', 'font/ttf')
)
const vt323 = 'node_modules/@fontsource/vt323/'
fonts = fonts.replace('vt323.woff2', encode(vt323 + 'files/vt323-latin-400-normal.woff2', 'font/woff2'))
include(vt323 + 'LICENSE', 'licenses/vt323.txt')
for (const obsolete of ['anton', 'rye', 'ibm-plex-mono', 'bitter']) {
  const old = pub + '/licenses/' + obsolete + '.txt'
  if (fs.existsSync(old)) fs.unlinkSync(old)
}
include('node_modules/jszip/LICENSE.markdown', 'licenses/jszip.txt')
include('node_modules/qrcode/license', 'licenses/qrcode.txt')
const license = ['jszip', 'vt323', 'qrcode'].map((f) => read(pub + '/licenses/' + f + '.txt')).join('\n')
for (const [app, base, dest] of [
  ['site', 'site', pub + '/index.html'],
  ['hellnet', 'studio', pub + '/hellnet/index.html'],
]) {
  const dir = 'apps/' + app + '/'
  if (!fs.existsSync(dir + base + '.js')) throw new Error('Missing ' + app + ' entry point')
  const bundle = await build({
    entryPoints: [dir + base + '.js'],
    define: app === 'site' ? { PUBLIC_SITE: JSON.stringify(siteConfig) } : {},
    bundle: true,
    format: 'iife',
    write: false,
    minify: true,
    loader: { '.md': 'text', '.svg': 'dataurl', '.webp': 'dataurl' },
  })
  const html = read(dir + 'index.html')
    .replace('/*TITLE*/', () => htmlEscape(siteConfig.page.title))
    .replace('/*DESCRIPTION*/', () => htmlEscape(siteConfig.page.description))
    .replace(
      '/*STYLE*/',
      () => fonts + read(dir + base + '.css') + (app === 'site' ? read(dir + 'terminal.css') : '')
    )
    .replace('/*APP*/', () => bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
    .replace(
      '</body>',
      () =>
        '<template id="licenses">' +
        license.replaceAll('&', '&amp;').replaceAll('<', '&lt;') +
        '</template></body>'
    )
  if (app === 'site') publish('index.html', html)
  else {
    // Retire the public prototype if present. Only the PHP gate serves the studio.
    if (fs.existsSync(dest)) fs.unlinkSync(dest)
    publish(
      'hellnet/index.php',
      read('server/gate.php')
        .trimEnd()
        .replace('/*FONTS*/', () => fonts) + html
    )
    write('dist/windows/Hellnet.html', html)
  }
}
if (fs.existsSync('dist/windows/Hellnet.html') && process.platform === 'win32') {
  const csc = process.env.WINDIR + '\\Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe'
  execFileSync(
    csc,
    [
      '/nologo',
      '/target:winexe',
      '/out:dist\\windows\\CyberAngel Hellnet.exe',
      '/resource:dist\\windows\\Hellnet.html,Studio',
      '/reference:System.Windows.Forms.dll',
      'scripts\\launcher.cs',
    ],
    { stdio: 'inherit' }
  )
}
const zip = new JSZip()
for (const name of [...files].sort()) zip.file(name, fs.readFileSync(pub + '/' + name))
write('dist/hostinger.zip', await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }))
console.log('Packaged ' + pub + ' and portable studio outputs.')
