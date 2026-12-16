import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { delimiter, dirname, join } from 'node:path'
const php = process.env.PHP_BINARY || 'php'
const probe = (s) => execFileSync(php, ['-r', s], { encoding: 'utf8' }).trim()
const phpOptions =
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
  return execFileSync(php, [...phpOptions, ...cmd], {
    env: { ...process.env, HELLNET_HOME: home },
    encoding: 'utf8',
  })
}
export function cgiConfig(home) {
  if (!phpOptions.length) return {}
  const dir = join(home, 'cgi-conf.d')
  mkdirSync(dir, { recursive: true })
  const extensionDir = process.platform === 'win32' ? phpOptions[1] + '\n' : ''
  writeFileSync(join(dir, 'sqlite.ini'), extensionDir + 'extension=pdo_sqlite\n')
  return { PHP_INI_SCAN_DIR: [process.env.PHP_INI_SCAN_DIR ?? '', dir].join(delimiter) }
}
