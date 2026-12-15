import { resolve } from 'node:path'
import fs from 'node:fs'
import { run, serve } from './php.mjs'
const home = resolve('tmp/local')
if (!fs.existsSync('dist/public/index.html')) throw Error('Build first with npm run build.')
run(home, 'server/setup.php', '--local')
if (run(home, '-r', 'require "server/core.php"; echo settings()["mode"];') !== 'capture')
  throw Error('Only capture mode is supported locally.')
const child = serve(home, 8787)
const timer = setInterval(() => run(home, 'server/worker.php'), 5000)
child.on('spawn', () =>
  console.log(
    'Local site http://127.0.0.1:8787/ · studio /hellnet/ · private keys tmp/local/operator-keys.json · test mail tmp/local/outbox/'
  )
)
child.on('exit', (code) => {
  clearInterval(timer)
  process.exitCode = code || 0
})
process.on('SIGINT', () => child.kill())
