// Every sound effect is made here, from noise and oscillators. The one download is the song on the record.
import { store } from './core'

let ctx: AudioContext | null = null
let out: GainNode
let noise: AudioBuffer
let hiss: GainNode
let scr: { f: BiquadFilterNode; g: GainNode }

const boot = () => {
  if (ctx) return
  ctx = new AudioContext()
  out = ctx.createGain()
  out.gain.value = 0.5
  const comp = ctx.createDynamicsCompressor()
  out.connect(comp).connect(ctx.destination)
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const loop = (type: BiquadFilterType, freq: number, q: number) => {
    const s = ctx!.createBufferSource(); s.buffer = noise; s.loop = true
    const f = ctx!.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q
    const g = ctx!.createGain(); g.gain.value = 0
    s.connect(f).connect(g).connect(out); s.start()
    return { f, g }
  }
  hiss = loop('highpass', 5200, 0.4).g
  scr = loop('bandpass', 900, 2.2)
}

let muted = false // the visitor switched the sound off themselves, so nothing turns it back on for them

export const toggleSound = () => {
  boot()
  const sound = !store.get().sound
  muted = !sound
  store.set({ sound })
  if (sound) void ctx!.resume().then(() => sfx.snap())
  else { hiss.gain.value = 0; scr.g.gain.value = 0 }
}

const on = () => ctx && store.get().sound

let waiting = false
/** the record asks for sound when it comes into view. Browsers allow it once the visitor has touched the page;
 *  before that, the first tap or key while the record is in view starts it. */
export const autoSound = (inView: () => boolean) => {
  if (store.get().sound || muted) return
  const go = () => {
    if (!inView() || store.get().sound || muted) return
    boot(); store.set({ sound: true }); void ctx!.resume()
  }
  if ((navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive ?? !!ctx) return go()
  if (waiting) return
  waiting = true
  const first = () => { waiting = false; removeEventListener('pointerdown', first, true); removeEventListener('keydown', first, true); go() }
  addEventListener('pointerdown', first, true)
  addEventListener('keydown', first, true)
}
const burst = (dur: number, freq: number, q: number, vol: number, at = 0, type: BiquadFilterType = 'bandpass') => {
  if (!on()) return
  const t = ctx!.currentTime + at
  const s = ctx!.createBufferSource(); s.buffer = noise
  const f = ctx!.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q
  const g = ctx!.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur)
}
const tone = (a: number, b: number, dur: number, vol: number, at = 0, type: OscillatorType = 'sine') => {
  if (!on()) return
  const t = ctx!.currentTime + at
  const o = ctx!.createOscillator(); o.type = type
  o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + dur)
  const g = ctx!.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(out); o.start(t); o.stop(t + dur)
}

export const sfx = {
  tick: () => { burst(0.018, 3800, 3, 0.5); tone(1700, 900, 0.016, 0.07, 0, 'square') },
  bolt: () => { for (let i = 0; i < 4; i++) { burst(0.03, 2600 + i * 320, 6, 0.6, i * 0.055); tone(820 + i * 70, 420, 0.05, 0.1, i * 0.055, 'triangle') } tone(150, 60, 0.22, 0.6, 0.24); burst(0.08, 500, 1, 0.5, 0.24) },
  lock: () => { tone(190, 70, 0.16, 0.6); burst(0.05, 1500, 2, 0.6); burst(0.03, 3000, 5, 0.4, 0.07) },
  snap: () => { tone(420, 180, 0.07, 0.25, 0, 'triangle'); burst(0.02, 2400, 2, 0.5) },
  stamp: () => { tone(120, 42, 0.2, 0.9); burst(0.09, 380, 0.8, 0.8); burst(0.02, 2000, 1, 0.3) },
  bounce: (v = 1) => tone(260 + v * 90, 520 + v * 120, 0.09, 0.22, 0, 'triangle'),
  thud: (v = 1) => { tone(110, 50, 0.12, Math.min(0.5, v)); burst(0.04, 600, 1, Math.min(0.3, v * 0.6)) },
  /** speed of the record under the needle; 1 is normal playing speed */
  vinyl: (speed: number, hand: boolean) => {
    if (!on()) return
    const t = ctx!.currentTime
    const s = Math.abs(speed)
    hiss.gain.setTargetAtTime(Math.min(0.02, s * 0.012), t, 0.05)
    scr.g.gain.setTargetAtTime(hand ? Math.min(0.5, s * 0.06) : 0, t, 0.012)
    scr.f.frequency.setTargetAtTime(350 + Math.min(3600, s * 260), t, 0.015)
    if (!hand && s > 0.3 && Math.random() < 0.05) burst(0.006, 3000 + Math.random() * 2500, 4, 0.12)
  },
}

// --- the song on the record ------------------------------------------------------
let song: HTMLAudioElement | null = null
let songGain: GainNode
let quietFor = 0

/** called every frame by the record: its speed (1 = playing speed) and whether the song should be heard */
export const music = (speed: number, want: boolean, dt: number) => {
  const audible = want && !!on() && speed > 0.35
  if (!song) {
    if (!audible) return
    song = new Audio('/audio/back-outside.mp3')
    song.loop = true
    song.preload = 'auto'
    song.preservesPitch = false
    songGain = ctx!.createGain()
    songGain.gain.value = 0
    ctx!.createMediaElementSource(song).connect(songGain).connect(out)
  }
  const t = ctx!.currentTime
  // fades: about two seconds in, a second and a half out
  songGain.gain.setTargetAtTime(audible ? 0.9 : 0, t, audible ? 0.55 : 0.4)
  if (audible) {
    quietFor = 0
    // the record's speed bends the song: slow it by hand and it drags, spin it and it runs
    const rate = Math.abs(speed - 1) < 0.05 ? 1 : Math.min(2.5, Math.max(0.5, speed))
    if (Math.abs(song.playbackRate - rate) > 0.01) song.playbackRate = rate
    if (song.paused) void song.play().catch(() => {})
  } else if (!song.paused && (quietFor += dt) > 2.5) song.pause()
}
