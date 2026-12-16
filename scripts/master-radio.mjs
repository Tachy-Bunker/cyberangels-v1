import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, rename, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'

const ffmpeg = promisify(execFile)
const stations = {
  zomby: 'zombyklr',
  tachy: 'tachybunker',
  hysten: 'hysten',
  dusk: 'duskdriver',
}
const target = -11
const peakLimit = -1

const run = (file, args) =>
  ffmpeg('ffmpeg', ['-hide_banner', '-nostdin', '-nostats', '-i', file, ...args], { windowsHide: true })

async function levels(file) {
  const { stderr } = await run(file, ['-af', 'ebur128=peak=true:framelog=verbose', '-f', 'null', '-'])
  const summary = stderr.slice(stderr.lastIndexOf('Summary:'))
  const loudness = Number(summary.match(/I:\s+(-?[\d.]+) LUFS/)?.[1])
  const peak = Number(summary.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1])
  if (!Number.isFinite(loudness) || !Number.isFinite(peak)) throw Error('Cannot measure ' + file)
  return { loudness, peak }
}

await mkdir('media/radio', { recursive: true })
await mkdir('tmp', { recursive: true })
const working = await mkdtemp(join('tmp', 'radio-master-'))
try {
  const masters = await Promise.allSettled(
    Object.entries(stations).map(async ([id, artist]) => {
      const input = join('extras', artist + '-radio.opus')
      const name = id + '.opus'
      const output = join(working, name)
      const source = await levels(input)
      let gain = target - source.loudness
      let ceiling = -2.4
      for (let pass = 0; pass < 4; pass++) {
        const limit = 10 ** (ceiling / 20)
        // Oversample before limiting so short intersample peaks are included.
        const filter =
          'volume=' +
          gain.toFixed(2) +
          'dB,aresample=192000,alimiter=limit=' +
          limit.toFixed(6) +
          ':attack=5:release=50:level=false:latency=true,aresample=48000'
        await run(input, [
          '-y',
          '-af',
          filter,
          '-map_metadata',
          '-1',
          '-c:a',
          'libopus',
          '-b:a',
          '128k',
          '-vbr',
          'constrained',
          output,
        ])
        const result = await levels(output)
        if (Math.abs(result.loudness - target) <= 0.3 && result.peak <= peakLimit) {
          return { name, ...result }
        }
        gain += target - result.loudness
        if (result.peak > peakLimit) ceiling -= result.peak - peakLimit + 0.4
      }
      throw Error('Could not match loudness and peak for ' + artist)
    })
  )
  const failed = masters.find((master) => master.status === 'rejected')
  if (failed) throw failed.reason
  for (const {
    value: { name, loudness, peak },
  } of masters) {
    await rename(join(working, name), join('media/radio', name))
    console.log(`${name}  ${loudness.toFixed(1)} LUFS-I  ${peak.toFixed(1)} dBTP`)
  }
} finally {
  await rm(working, { recursive: true, force: true })
}
