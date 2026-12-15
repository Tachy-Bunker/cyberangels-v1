import { execFileSync, spawn } from 'node:child_process'
import { dirname, join } from 'node:path'
const php = process.env.PHP_BINARY || 'php'
const probe = (s) => execFileSync(php, ['-r', s], { encoding: 'utf8' }).trim()
const args =
  probe('echo extension_loaded("pdo_sqlite") ? "yes":"no";') === 'yes'
    ? []
    : process.platform === 'win32'
      ? [
          '-d',
          'extension_dir=' + join(dirname(probe('echo PHP_BINARY;')), 'ext'),
          '-d',
          'extension=pdo_sqlite',
        ]
      : ['-d', 'extension=pdo_sqlite']
export function run(home, ...cmd) {
  return execFileSync(php, [...args, ...cmd], {
    env: { ...process.env, HELLNET_HOME: home },
    encoding: 'utf8',
  })
}
export function serve(home, port) {
  const child = spawn(php, [...args, '-S', '127.0.0.1:' + port, '-t', 'dist/public'], {
    env: { ...process.env, HELLNET_HOME: home },
    stdio: ['ignore', 'ignore', 'pipe'],
    windowsHide: true,
  })
  // Request logs may contain one-use links. Don't print them or keep a copy.
  child.stderr.resume()
  return child
}
