/* ============================================================================
   JOMSPIN SOUND STAGE
   Everything is synthesised in the browser (no audio files, works offline).
   Both cues are rendered once into buffers, so playback stays smooth even on
   a slow event laptop, and the drum hits line up exactly with the reel.
   ============================================================================ */

const RATE = 44100;
const BEAT = 0.375; // 160 BPM
const WIN_LENGTH = 7;

/** Time (seconds from spin start) at which each reel step happens. */
export function getReelTimes(steps: number): number[] {
  const times: number[] = [];
  let t = 0.04;
  for (let i = 1; i <= steps; i += 1) {
    times.push(t);
    t += (30 + Math.pow(i / steps, 3.4) * 260) / 1000;
  }
  return times;
}

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
const rand = (a: number, b: number) => a + Math.random() * (b - a);

function createKit(c: OfflineAudioContext) {
  const noise = c.createBuffer(1, RATE * 2, RATE);
  const nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i += 1) nd[i] = Math.random() * 2 - 1;

  const dry = c.createGain();
  dry.connect(c.destination);

  // Hall reverb, so the hits feel like a real event stage
  const hall = c.createBuffer(2, Math.floor(RATE * 1.5), RATE);
  for (let ch = 0; ch < 2; ch += 1) {
    const d = hall.getChannelData(ch);
    for (let i = 0; i < d.length; i += 1) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    }
  }
  const reverb = c.createConvolver();
  reverb.buffer = hall;
  const wet = c.createGain();
  wet.gain.value = 0.3;
  reverb.connect(wet);
  wet.connect(c.destination);

  /** Output channel with a pan position and an amount of reverb. */
  const out = (pan = 0, send = 0.25) => {
    const p = c.createStereoPanner();
    p.pan.value = pan;
    p.connect(dry);
    if (send > 0) {
      const s = c.createGain();
      s.gain.value = send;
      p.connect(s);
      s.connect(reverb);
    }
    return p;
  };

  /** Gain that jumps to `v` and decays away over `len` seconds. */
  const hit = (t: number, v: number, len: number, attack = 0.002) => {
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + len);
    return g;
  };

  const tone = (
    type: OscillatorType,
    from: number,
    to: number,
    t: number,
    glide: number,
    len: number,
    to_: AudioNode,
    detune = 0
  ) => {
    const o = c.createOscillator();
    o.type = type;
    o.detune.value = detune;
    o.frequency.setValueAtTime(from, t);
    if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t + glide);
    o.connect(to_);
    o.start(t);
    o.stop(t + len);
    return o;
  };

  const hiss = (
    type: BiquadFilterType,
    freq: number,
    q: number,
    t: number,
    len: number,
    dest: AudioNode
  ) => {
    const s = c.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    f.Q.value = q;
    s.connect(f);
    f.connect(dest);
    s.start(t, Math.random());
    s.stop(t + len);
    return f;
  };

  const kick = (t: number, v = 0.9) => {
    const g = hit(t, v, 0.26);
    g.connect(out(0, 0.05));
    tone("sine", 165, 46, t, 0.09, 0.3, g);
    const click = hit(t, v * 0.35, 0.02);
    click.connect(out(0, 0));
    hiss("highpass", 2500, 0.7, t, 0.03, click);
  };

  /** Kompang: open "bung" on the skin, or the sharp "pak" at the rim. */
  const kompang = (t: number, open: boolean, v = 0.5, pan = 0) => {
    const o = out(pan, 0.3);
    const body = hit(t, v, open ? 0.2 : 0.07);
    body.connect(o);
    tone("sine", open ? 235 : 430, open ? 172 : 360, t, 0.05, 0.25, body);
    tone("triangle", open ? 372 : 690, open ? 300 : 610, t, 0.05, 0.25, body);
    const slap = hit(t, v * (open ? 0.45 : 1.1), open ? 0.03 : 0.055);
    slap.connect(o);
    hiss("bandpass", open ? 1300 : 2600, 0.9, t, 0.1, slap);
  };

  const snare = (t: number, v = 0.4) => {
    const g = hit(t, v, 0.13);
    g.connect(out(0, 0.2));
    hiss("highpass", 1500, 0.6, t, 0.16, g);
    const b = hit(t, v * 0.7, 0.08);
    b.connect(out(0, 0.1));
    tone("triangle", 260, 180, t, 0.05, 0.1, b);
  };

  const clap = (t: number, v = 0.5) => {
    [0, 0.011, 0.024].forEach((d, i) => {
      const g = hit(t + d, v, i === 2 ? 0.14 : 0.018);
      g.connect(out(rand(-0.4, 0.4), 0.4));
      hiss("bandpass", 1500, 1.1, t + d, 0.18, g);
    });
  };

  const hat = (t: number, v = 0.12) => {
    const g = hit(t, v, 0.04);
    g.connect(out(0.25, 0.05));
    hiss("highpass", 8000, 0.7, t, 0.06, g);
  };

  const crash = (t: number, v = 0.5, len = 2.2) => {
    [-0.6, 0.6].forEach((pan) => {
      const g = hit(t, v, len);
      g.connect(out(pan, 0.3));
      hiss("highpass", 4200, 0.5, t, len, g);
      const m = hit(t, v * 0.4, len * 0.5);
      m.connect(out(pan, 0.2));
      hiss("bandpass", 6300 + pan * 900, 5, t, len * 0.5, m);
    });
  };

  const boom = (t: number, v = 1) => {
    const g = hit(t, v, 0.9);
    g.connect(out(0, 0.25));
    tone("sine", 130, 34, t, 0.45, 1, g);
    const n = hit(t, v * 0.55, 0.35);
    n.connect(out(0, 0.5));
    hiss("lowpass", 700, 0.7, t, 0.4, n);
  };

  const brass = (t: number, notes: number[], len: number, v = 0.16) => {
    notes.forEach((n, i) => {
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(v, t + 0.025);
      g.gain.linearRampToValueAtTime(v * 0.72, t + Math.min(0.14, len * 0.6));
      g.gain.setValueAtTime(v * 0.72, t + len * 0.8);
      g.gain.linearRampToValueAtTime(0.0001, t + len + 0.08);
      const f = c.createBiquadFilter();
      f.type = "lowpass";
      f.Q.value = 1.4;
      f.frequency.setValueAtTime(700, t);
      f.frequency.exponentialRampToValueAtTime(5200, t + 0.05);
      f.frequency.exponentialRampToValueAtTime(2400, t + len + 0.05);
      f.connect(g);
      g.connect(out(notes.length > 1 ? -0.5 + i / (notes.length - 1) : 0, 0.35));
      [-9, 0, 9].forEach((d) =>
        tone("sawtooth", midi(n), midi(n), t, 0, len + 0.1, f, d)
      );
    });
  };

  const bass = (t: number, n: number, len: number, v = 0.32) => {
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(1100, t);
    f.frequency.exponentialRampToValueAtTime(260, t + len);
    const g = hit(t, v, len);
    f.connect(g);
    g.connect(out(0, 0));
    tone("sawtooth", midi(n), midi(n), t, 0, len + 0.02, f);
    tone("square", midi(n), midi(n), t, 0, len + 0.02, f, 6);
  };

  /** Bright mallet: reel ticks, arpeggios and winner sparkles. */
  const mallet = (t: number, n: number, v = 0.25, len = 0.16, pan = 0) => {
    const g = hit(t, v, len);
    g.connect(out(pan, 0.3));
    tone("triangle", midi(n), midi(n), t, 0, len + 0.02, g);
    const h = hit(t, v * 0.4, len * 0.5);
    h.connect(out(pan, 0.3));
    tone("sine", midi(n) * 3, midi(n) * 3, t, 0, len, h);
    const k = hit(t, v * 0.5, 0.012);
    k.connect(out(pan, 0));
    hiss("bandpass", 3600, 0.8, t, 0.02, k);
  };

  const whoosh = (t: number, len: number, from: number, to: number, v: number) => {
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + len * 0.85);
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    g.connect(out(0, 0.25));
    const f = hiss("bandpass", from, 1.3, t, len, g);
    f.frequency.exponentialRampToValueAtTime(to, t + len);
  };

  /** One person in the crowd shouting "wooo!" / "yeaah!". */
  const cheer = (t: number, len: number, v: number, pan: number) => {
    const high = Math.random() > 0.45;
    const base = high ? rand(290, 460) : rand(150, 250);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + rand(0.06, 0.16));
    g.gain.setValueAtTime(v, t + len * 0.55);
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    g.connect(out(pan, 0.7));
    const o = c.createOscillator();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(base * 0.8, t);
    o.frequency.linearRampToValueAtTime(base * rand(1.2, 1.5), t + len * 0.3);
    o.frequency.linearRampToValueAtTime(base * 0.85, t + len);
    const wob = c.createOscillator();
    const wobAmt = c.createGain();
    wob.frequency.value = rand(5, 8);
    wobAmt.gain.value = base * 0.025;
    wob.connect(wobAmt);
    wobAmt.connect(o.frequency);
    const vowel = Math.random() > 0.5 ? [420, 950] : [760, 1500];
    vowel.forEach((fr, i) => {
      const f = c.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = fr * (high ? 1.15 : 1);
      f.Q.value = 4;
      const a = c.createGain();
      a.gain.value = i ? 0.6 : 1;
      o.connect(f);
      f.connect(a);
      a.connect(g);
    });
    o.start(t);
    wob.start(t);
    o.stop(t + len);
    wob.stop(t + len);
  };

  /** Hundreds of separate hand claps written straight into one buffer. */
  const applause = (t: number, len: number, v: number) => {
    const b = c.createBuffer(2, Math.floor(RATE * len), RATE);
    const L = b.getChannelData(0);
    const R = b.getChannelData(1);
    const count = Math.floor(len * 150);
    for (let k = 0; k < count; k += 1) {
      const start = Math.floor(rand(0, len - 0.05) * RATE);
      const pan = Math.random();
      const amp = rand(0.25, 1);
      const decay = rand(150, 380);
      for (let i = 0; i < 1500 && start + i < L.length; i += 1) {
        const s = (Math.random() * 2 - 1) * amp * Math.exp(-i / decay);
        L[start + i] += s * (1 - pan);
        R[start + i] += s * pan;
      }
    }
    const s = c.createBufferSource();
    s.buffer = b;
    const f = c.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 1700;
    f.Q.value = 0.6;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(v, t + 0.3);
    g.gain.setValueAtTime(v, t + len * 0.5);
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    s.connect(f);
    f.connect(g);
    g.connect(out(0, 0.35));
    s.start(t);
  };

  /** Confetti cannon / firework pop with a crackle tail. */
  const pop = (t: number, pan: number, v = 0.6) => {
    const g = hit(t, v, 0.22);
    g.connect(out(pan, 0.6));
    hiss("lowpass", 1500, 0.8, t, 0.26, g);
    const b = hit(t, v, 0.16);
    b.connect(out(pan, 0.3));
    tone("sine", 210, 60, t, 0.1, 0.2, b);
    for (let i = 0; i < 16; i += 1) {
      const tt = t + 0.08 + Math.random() * 0.6;
      const k = hit(tt, v * rand(0.08, 0.28), 0.018);
      k.connect(out(pan + rand(-0.3, 0.3), 0.3));
      hiss("highpass", 4500, 0.7, tt, 0.03, k);
    }
  };

  return {
    kick, kompang, snare, clap, hat, crash, boom, brass, bass, mallet,
    whoosh, cheer, applause, pop,
  };
}

/** Lift the overall loudness, then cap the peaks so speakers never distort. */
async function finish(c: OfflineAudioContext, loudness: number) {
  const buf = await c.startRendering();
  let sum = 0;
  for (let ch = 0; ch < 2; ch += 1) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < d.length; i += 1) sum += d[i] * d[i];
  }
  const rms = Math.sqrt(sum / (buf.length * 2)) || 1;
  const drive = loudness / rms;
  for (let ch = 0; ch < 2; ch += 1) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < d.length; i += 1) d[i] = Math.tanh(d[i] * drive) * 0.94;
  }
  return buf;
}

/** Spin: whoosh, kompang groove, climbing melody, then a roll into the stop. */
export function renderSpin(steps: number) {
  const times = getReelTimes(steps);
  const end = times[times.length - 1];
  const c = new OfflineAudioContext(2, Math.ceil(RATE * end), RATE);
  const k = createKit(c);

  k.whoosh(0, 0.42, 300, 5200, 0.8);
  k.crash(0.01, 0.3, 1);
  k.kick(0.01, 1);

  // The groove is counted backwards so its downbeat is the winning stop.
  const roots = [41, 43, 45, 43]; // F G Am G, resolving to C on the winner
  const scale = [0, 4, 7, 12, 16, 12, 7, 4];
  const slots = Math.floor((end - 0.05) / (BEAT / 4));
  for (let s = slots; s >= 1; s -= 1) {
    const t = end - s * (BEAT / 4);
    const intensity = 1 - s / slots;
    const inBeat = (((-s % 4) + 4) % 4) as 0 | 1 | 2 | 3;
    const inBar = ((-s % 16) + 16) % 16;
    const bar = Math.floor(s === 0 ? 0 : (s - 1) / 16);
    const root = roots[(((3 - bar) % 4) + 4) % 4];

    if (inBeat === 0) k.kick(t, 0.85);
    if (inBeat === 2) k.bass(t, root, 0.15, 0.42);
    else if (inBeat !== 0) k.bass(t, root + (inBeat === 3 ? 12 : 0), 0.08, 0.25);
    if ([0, 3, 6, 8, 11].includes(inBar)) k.kompang(t, true, 0.5, -0.35);
    if ([2, 4, 7, 10, 12, 13, 14].includes(inBar)) k.kompang(t, false, 0.38, 0.35);
    if (inBar === 4 || inBar === 12) k.clap(t, 0.45);
    k.hat(t, inBeat === 2 ? 0.2 : 0.09);
    k.mallet(
      t,
      root + 24 + scale[inBar % 8] + (intensity > 0.6 ? 12 : 0),
      0.1 + intensity * 0.07,
      0.12,
      inBar % 2 ? 0.45 : -0.45
    );
  }

  // One tick for every name that passes, climbing as the reel slows down.
  const climb = [0, 2, 4, 7, 9];
  times.slice(0, -1).forEach((t, i) => {
    const p = i / steps;
    const step = Math.floor(p * 15);
    const note = 72 + climb[step % 5] + 12 * Math.floor(step / 5);
    k.mallet(t, note, 0.16 + p * 0.3, 0.05 + p * 0.14);
    if (p > 0.8) k.kompang(t, true, 0.35 + p * 0.3);
  });

  // Drum roll and riser: the crowd holds its breath
  const roll = 1.5;
  for (let t = end - roll; t < end - 0.05; t += BEAT / 8) {
    const p = (t - (end - roll)) / roll;
    k.snare(t, 0.1 + p * p * 0.7);
  }
  k.whoosh(end - 1.7, 1.66, 350, 7500, 0.6);

  return finish(c, 0.25);
}

/** Winner: big hit, brass fanfare, cannons, crowd cheer and applause. */
export function renderWin() {
  const c = new OfflineAudioContext(2, RATE * WIN_LENGTH, RATE);
  const k = createKit(c);

  k.boom(0.005, 1.1);
  k.crash(0.005, 0.6, 2.6);
  k.kick(0.005, 1);
  [0.02, 0.22, 0.75, 1.35, 1.95, 2.55].forEach((t, i) =>
    k.pop(t, [0, -0.75, 0.75, -0.6, 0.6, 0][i], i ? 0.5 : 0.7)
  );

  // Ta-ta-ta TAAA! then F, G and a final big C
  const b = BEAT;
  const C = [60, 64, 67, 72];
  k.brass(0.005, [...C, 76], b * 0.9, 0.15);
  k.brass(b, C, b * 0.28, 0.13);
  k.brass(b * 1.34, C, b * 0.28, 0.13);
  k.brass(b * 1.67, C, b * 0.28, 0.13);
  k.brass(b * 2, [60, 67, 72, 76, 79], b * 1.8, 0.15);
  k.brass(b * 4, [65, 69, 72, 77], b * 0.85, 0.15);
  k.brass(b * 5, [65, 69, 72, 81], b * 0.85, 0.15);
  k.brass(b * 6, [67, 71, 74, 79], b * 0.85, 0.15);
  k.brass(b * 7, [67, 71, 74, 83], b * 0.85, 0.15);
  k.brass(b * 8, [60, 67, 72, 76, 84], b * 4, 0.16);
  k.crash(b * 8, 0.5, 2.6);
  k.boom(b * 8, 0.9);

  [36, 36, 36, 36, 41, 41, 43, 43].forEach((n, i) => {
    k.kick(i * b + 0.005, 0.85);
    k.bass(i * b, n, 0.16, 0.36);
    k.bass(i * b + b / 2, n + 12, 0.14, 0.32);
    if (i % 2) k.clap(i * b, 0.5);
    k.kompang(i * b, true, 0.45, -0.35);
    k.kompang(i * b + b / 2, false, 0.4, 0.35);
    k.kompang(i * b + b * 0.75, false, 0.35, 0.35);
    k.hat(i * b + b / 2, 0.2);
  });
  for (let i = 0; i < 8; i += 1) k.snare(b * 7 + (i * b) / 8, 0.12 + i * 0.04);

  // Sparkles raining down with the confetti
  const shine = [84, 88, 91, 96, 100, 103];
  for (let i = 0; i < 40; i += 1) {
    k.mallet(
      0.12 + i * (BEAT / 4) + rand(0, 0.012),
      shine[(i * 5 + (i % 3)) % 6],
      0.11 * (1 - i / 60),
      0.4,
      Math.sin(i) * 0.8
    );
  }

  for (let i = 0; i < 54; i += 1) {
    const t = i < 22 ? rand(0.08, 0.6) : rand(0.8, 5);
    k.cheer(t, rand(0.9, 1.9), rand(0.09, 0.19), rand(-0.95, 0.95));
  }
  k.applause(0.15, WIN_LENGTH - 0.3, 1.9);

  return finish(c, 0.27);
}

export function createSoundEngine() {
  let ctx: AudioContext | null = null;
  let playing: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  let turn = 0;
  const spins = new Map<number, Promise<AudioBuffer>>();
  let win: Promise<AudioBuffer> | null = null;

  const getCtx = () => {
    if (!ctx && typeof AudioContext !== "undefined") ctx = new AudioContext();
    if (ctx?.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  };
  const getSpin = (steps: number) => {
    let b = spins.get(steps);
    if (!b) {
      b = renderSpin(steps);
      spins.set(steps, b);
    }
    return b;
  };
  const getWin = () => (win ??= renderWin());

  const stop = () => {
    turn += 1;
    if (!playing || !ctx) return;
    const { src, gain } = playing;
    playing = null;
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.012);
    src.stop(ctx.currentTime + 0.08);
  };

  const play = async (buffer: Promise<AudioBuffer>) => {
    // Any time lost while the speakers wake up is skipped, to stay on the beat
    const asked = performance.now();
    const c = getCtx();
    if (!c) return;
    stop();
    const mine = turn;
    try {
      const buf = await buffer;
      if (c.state === "suspended") await c.resume();
      if (mine !== turn) return;
      const late = (performance.now() - asked) / 1000;
      if (late >= buf.duration) return;
      const src = c.createBufferSource();
      const gain = c.createGain();
      src.buffer = buf;
      src.connect(gain);
      gain.connect(c.destination);
      src.start(0, late);
      playing = { src, gain };
    } catch {
      // Sound is a bonus: never let it interrupt the draw
    }
  };

  return {
    /** Prepare both cues ahead of the first spin. */
    warmUp(steps: number) {
      if (!ctx && typeof AudioContext !== "undefined") ctx = new AudioContext();
      getSpin(steps).then(getWin).catch(() => {});
    },
    playSpin: (steps: number) => play(getSpin(steps)),
    playWin: () => play(getWin()),
    stop,
  };
}
