import { resolve } from 'node:path'
import fs from 'node:fs'
import { cgiConfig, run } from './php.mjs'
import { listen } from './production.mjs'

const home = resolve('tmp/local')
if (!fs.existsSync('dist/public/index.html')) throw Error('Build first with npm run build.')
run(home, 'server/setup.php', '--local')
if (run(home, '-r', 'require "server/core.php"; echo settings()["mode"];') !== 'capture')
  throw Error('Only capture mode is supported locally.')

Object.assign(process.env, cgiConfig(home), { HELLNET_HOME: home })
const site = listen(8787, '127.0.0.1')
const timer = setInterval(() => run(home, 'server/worker.php'), 5000)
site.on('listening', () =>
  console.log(
    'Local site http://127.0.0.1:8787/ · studio /hellnet/ · private keys tmp/local/operator-keys.json · test mail tmp/local/outbox/'
  )
)
site.on('close', () => clearInterval(timer))
process.on('SIGINT', () => site.close())
