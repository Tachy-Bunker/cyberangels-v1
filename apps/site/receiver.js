import { $, asset, config, copy, roman } from './config.js'

export function receiver() {
  const power = $('power'),
    tuner = $('tuner'),
    tube = $('tube'),
    volume = $('volume')
  let enabled = false,
    context,
    master,
    noiseGain
  const openedAt = performance.now()
  const tapes = config.artists.map((artist) => ({ url: artist.audio, phase: Math.random() }))

  function audioGraph() {
    context = new AudioContext()
    master = context.createGain()
    master.connect(context.destination)
    const length = context.sampleRate * 2
    const noise = context.createBuffer(1, length, context.sampleRate)
    let low = 0
    const samples = noise.getChannelData(0)
    for (let i = 0; i < length; i++) {
      low = (low + (Math.random() * 2 - 1) * 0.03) / 1.03
      samples[i] = low * 6
    }
    const source = context.createBufferSource()
    source.buffer = noise
    source.loop = true
    const filter = context.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1250
    filter.Q.value = 0.6
    noiseGain = context.createGain()
    noiseGain.gain.value = 0
    source.connect(filter).connect(noiseGain).connect(master)
    source.start()
  }
  function changeGain(node, value) {
    node.gain.setTargetAtTime(value, context.currentTime, 0.05)
  }
  function connect(tape) {
    if (tape.element || !tape.url) return
    const element = new Audio()
    const gain = context.createGain()
    gain.gain.value = 0
    element.preload = 'none'
    element.loop = true
    element.src = tape.url
    context.createMediaElementSource(element).connect(gain).connect(master)
    tape.gain = gain
    tape.element = element
    element.addEventListener('loadedmetadata', () => seek(tape))
    element.addEventListener('seeked', mix)
    element.addEventListener('playing', mix)
    element.addEventListener('waiting', mix)
    element.addEventListener('error', () => {
      tape.failed = true
      mix()
    })
  }

  function seek(tape) {
    const { element, phase } = tape
    const elapsed = (performance.now() - openedAt) / 1000
    const duration = element.duration
    if (Number.isFinite(duration) && duration > 0) {
      element.currentTime = (phase * duration + elapsed) % duration
    }
  }

  function play(tape) {
    if (!tape.element.paused) return
    seek(tape)
    tape.element.play().catch((error) => {
      if (error.name === 'AbortError') return
      tape.failed = true
      mix()
    })
  }

  let previous = -1
  function mix() {
    const value = Number(tuner.value) / 100
    const index = Math.round(value)
    const distance = Math.abs(index - value)
    const amount = enabled ? Math.max(0, 1 - distance * 2.45) : 0
    const artist = config.artists[index]
    $('stationName').textContent = enabled
      ? roman[index] + ' · ' + (amount > 0.72 ? artist.name : copy('radio.static'))
      : copy('radio.off') + ' · I  II  III  IV'
    tuner.setAttribute('aria-valuetext', roman[index] + ' · ' + artist.name)
    tube.classList.toggle('receiving', enabled)
    const portrait = $('signalPortrait')
    portrait.hidden = !enabled
    if (previous !== index) {
      previous = index
      portrait.src = artist.portrait
      portrait.style.objectPosition = artist.position + ' center'
      portrait.alt = artist.name
    }
    portrait.style.opacity = String(amount * 0.94)
    $('snow').style.opacity = enabled ? String(0.1 + (1 - amount) * 0.71) : '0'
    $('openSignal').hidden = !enabled || amount < 0.55
    $('openSignal').href = '#signal/' + roman[index]
    if (!context) return
    changeGain(master, enabled ? Number(volume.value) / 100 : 0)
    let music = 0
    for (const [i, tape] of tapes.entries()) {
      if (enabled && i === index && amount > 0.035) {
        connect(tape)
        if (!tape.element || tape.failed) continue
        clearTimeout(tape.fade)
        tape.fade = 0
        play(tape)
        if (!tape.element.seeking && tape.element.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) {
          music = amount
        }
        changeGain(tape.gain, music)
      } else if (tape.element) {
        changeGain(tape.gain, 0)
        if (!tape.element.paused && !tape.fade)
          tape.fade = setTimeout(() => {
            tape.element.pause()
            tape.fade = 0
          }, 220)
      }
    }
    const hasTape = Boolean(tapes[index].url && !tapes[index].failed)
    changeGain(noiseGain, enabled ? 0.2 * (1 - music * 0.97) : 0)
    if (enabled && amount > 0.72 && !hasTape) {
      $('stationName').textContent += ' · ' + copy(tapes[index].failed ? 'radio.fault' : 'radio.silent')
    }
  }

  function switchPower(on) {
    enabled = on
    power.setAttribute('aria-pressed', String(enabled))
    if (enabled && !context) audioGraph()
    if (enabled) context?.resume().catch(() => {})
    mix()
  }
  power.onclick = () => switchPower(!enabled)
  tuner.oninput = () => {
    tube.classList.remove('peek')
    if (!enabled) switchPower(true)
    else mix()
  }
  volume.oninput = mix
  tuner.onchange = () => {
    if (!enabled) switchPower(true)
    // When close to lock, settle on the nearest station.
    const value = Number(tuner.value)
    const station = Math.round(value / 100) * 100
    if (Math.abs(station - value) < 14) tuner.value = station
    mix()
  }
  tuner.setAttribute('aria-label', copy('radio.tune'))
  volume.setAttribute('aria-label', copy('radio.volume'))
  document.documentElement.style.setProperty('--grain', 'url("' + asset('grain') + '")')
  mix()
}

export function sparks(portrait) {
  const canvas = $('embers')
  const ctx = canvas.getContext('2d')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const motes = Array.from({ length: 40 }, (_, n) => ({
    side: n % 2,
    seed: Math.random(),
    drift: 0.04 * Math.random(),
    rate: 0.05 + Math.random() * 0.16,
  }))
  let frame = 0,
    visible = true
  function draw(t) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    const scale = Math.min(1, 960 / w)
    const width = Math.round(w * scale),
      height = Math.round(h * scale)
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
    }
    ctx.clearRect(0, 0, width, height)
    for (const m of motes) {
      const flow = (m.seed + (t / 1000) * m.rate) % 1
      const x =
        (portrait.matches ? 0.16 + m.side * 0.6 + m.seed * 0.2 : 0.44 + m.side * 0.39 + m.seed * 0.12) +
        Math.sin(flow * 4) * m.drift
      const y = (portrait.matches ? 0.62 : 0.47) - flow * (portrait.matches ? 0.19 : 0.37)
      ctx.globalAlpha = Math.sin(flow * Math.PI) * 0.88
      ctx.fillStyle = m.side ? '#ff3867' : '#ff79a9'
      ctx.fillRect(x * width, y * height, 1 + m.seed * 2, 1 + m.seed * 2)
    }
    frame = requestAnimationFrame(draw)
  }
  function update() {
    cancelAnimationFrame(frame)
    if (!reduce.matches && visible && !document.hidden) frame = requestAnimationFrame(draw)
    else ctx.clearRect(0, 0, canvas.width, canvas.height)
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    update()
  }).observe(canvas)
  reduce.addEventListener('change', update)
  document.addEventListener('visibilitychange', update)
}
