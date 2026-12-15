// Write only the tested archive to a separate local branch. Do not switch
// the user's checkout, alter the source index or send anything over the wire.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import JSZip from 'jszip'
const git = (args, input) => execFileSync('git', args, { input, encoding: 'utf8' }).trim()
const zip = await JSZip.loadAsync(fs.readFileSync('dist/hostinger.zip'))
const files = Object.values(zip.files).filter((f) => !f.dir)
if (!zip.file('hellnet/index.php') || !zip.file('index.html')) throw Error('Missing built site.')
const root = new Map()
for (const file of files) {
  if (
    file.name.includes('..') ||
    !/^(?:index\.html|site\.json|(?:api|calendar|core|feed|radio|respond|setup|worker)\.php|hellnet\/index\.php|licenses\/(?:jszip|vt323|qrcode)\.txt|(?:brand|media)\/(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:webp|png|jpe?g|svg|avif|ttf|mp4|webm|m4a|aac|opus|ogg))$/i.test(
      file.name
    )
  )
    throw Error('Unexpected public path ' + file.name)
  const parts = file.name.split('/'),
    name = parts.pop()
  let dir = root
  for (const p of parts) {
    if (!dir.has(p)) dir.set(p, new Map())
    dir = dir.get(p)
  }
  dir.set(name, git(['hash-object', '-w', '--stdin'], await file.async('nodebuffer')))
}
function tree(dir) {
  const entries = [...dir.entries()].map(
    ([key, v]) => (v instanceof Map ? '040000 tree ' + tree(v) : '100644 blob ' + v) + '\t' + key + '\n'
  )
  return git(['mktree'], entries.join(''))
}
const ref = 'refs/heads/hostinger'
const parent =
  git(['for-each-ref', '--format=%(objectname)', ref]) ||
  git(['for-each-ref', '--format=%(objectname)', 'refs/remotes/origin/hostinger'])
const id = tree(root)
if (parent && git(['rev-parse', parent + '^{tree}']) === id) {
  console.log('The current release matches the prepared branch.')
  if (!git(['for-each-ref', '--format=%(objectname)', ref])) git(['update-ref', ref, parent])
} else {
  const args = ['commit-tree', id]
  if (parent) args.push('-p', parent)
  const commit = git(
    args,
    'Package public CyberAngels release from ' + git(['rev-parse', '--short', 'HEAD']) + '\n'
  )
  git(['update-ref', ref, commit])
  console.log('Prepared hostinger at ' + commit + ' with ' + files.length + ' files. Review before pushing.')
}
