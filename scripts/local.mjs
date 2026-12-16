import { listen } from './production.mjs'

if (process.argv.includes('--rehearsal')) {
  await import('./rehearsal.mjs')
} else {
  const port = Number(process.env.PORT || 3000)
  listen(port).on('listening', () => console.log('CyberAngels listening on port ' + port))
}
