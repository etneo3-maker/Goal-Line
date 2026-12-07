const GOAL_AUDIO_URL = '/goal-stadium.mp3';

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;
let goalBuffer: AudioBuffer | null = null;
let goalLoadPromise: Promise<AudioBuffer | null> | null = null;
let activeGoalSource: AudioBufferSourceNode | null = null;
let activeGoalElement: HTMLAudioElement | null = null;
let activeWhistleStoppers: Array<() => void> = [];

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  if (audioCtx && !goalBuffer && !goalLoadPromise) {
    void preloadGoalAudio(audioCtx);
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 1.0);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

export async function preloadGoalAudio(ctxOverride?: AudioContext | null): Promise<AudioBuffer | null> {
  if (typeof window === 'undefined') return null;
  if (goalBuffer) return goalBuffer;
  if (goalLoadPromise) return goalLoadPromise;

  const ctx = ctxOverride ?? getAudioContext();
  if (!ctx) return null;

  goalLoadPromise = fetch(GOAL_AUDIO_URL, { cache: 'force-cache' })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return response.arrayBuffer();
    })
    .then((arrayBuffer) => ctx.decodeAudioData(arrayBuffer))
    .then((decoded) => {
      goalBuffer = decoded;
      return decoded;
    })
    .catch(() => {
      goalLoadPromise = null;
      return null;
    });

  return goalLoadPromise;
}

export function stopGoalSound(): void {
  if (activeGoalSource) {
    try {
      activeGoalSource.onended = null;
      activeGoalSource.stop();
      activeGoalSource.disconnect();
    } catch {
      // Ignore already stopped audio nodes
    }
    activeGoalSource = null;
  }
  if (activeGoalElement) {
    try {
      activeGoalElement.pause();
      activeGoalElement.currentTime = 0;
    } catch {
      // Ignore HTMLAudioElement teardown errors
    }
    activeGoalElement = null;
  }
}

export function stopWhistleSound(): void {
  const stoppers = activeWhistleStoppers;
  activeWhistleStoppers = [];
  for (const stopFn of stoppers) {
    try {
      stopFn();
    } catch {
      // Ignore already stopped whistle nodes
    }
  }
}

export function stopAllMatchSounds(): void {
  stopGoalSound();
  stopWhistleSound();
}

export function playKickSound(muted: boolean) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Master warm lowpass filter for leather ball acoustics
  const masterFilter = ctx.createBiquadFilter();
  masterFilter.type = 'lowpass';
  masterFilter.frequency.setValueAtTime(2600, now);
  masterFilter.Q.setValueAtTime(0.7, now);
  masterFilter.connect(ctx.destination);

  // Layer 1: Deep pressurized leather thump
  const bodyOsc = ctx.createOscillator();
  const bodyGain = ctx.createGain();
  bodyOsc.type = 'sine';
  bodyOsc.frequency.setValueAtTime(165, now);
  bodyOsc.frequency.exponentialRampToValueAtTime(46, now + 0.11);
  bodyGain.gain.setValueAtTime(0.001, now);
  bodyGain.gain.linearRampToValueAtTime(0.72, now + 0.004);
  bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.135);
  bodyOsc.connect(bodyGain);
  bodyGain.connect(masterFilter);
  bodyOsc.start(now);
  bodyOsc.stop(now + 0.145);

  // Layer 2: Crisp boot-on-leather attack transient
  const slapOsc = ctx.createOscillator();
  const slapGain = ctx.createGain();
  slapOsc.type = 'triangle';
  slapOsc.frequency.setValueAtTime(340, now);
  slapOsc.frequency.exponentialRampToValueAtTime(95, now + 0.035);
  slapGain.gain.setValueAtTime(0.001, now);
  slapGain.gain.linearRampToValueAtTime(0.34, now + 0.002);
  slapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
  slapOsc.connect(slapGain);
  slapGain.connect(masterFilter);
  slapOsc.start(now);
  slapOsc.stop(now + 0.048);

  // Layer 3: Short filtered impact snap
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = getNoiseBuffer(ctx);
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.frequency.setValueAtTime(1150, now);
  noiseFilter.Q.setValueAtTime(1.2, now);
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.28, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
  noiseSrc.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(masterFilter);
  noiseSrc.start(now);
  noiseSrc.stop(now + 0.038);
}

export function playZeroSound(muted: boolean) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(160, now);
  osc.frequency.setValueAtTime(135, now + 0.05);
  gain.gain.setValueAtTime(0.09, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.13);
}

export function playGoalSound(muted: boolean, delaySeconds = 0) {
  if (muted || typeof window === 'undefined') return;
  const ctx = getAudioContext();
  stopGoalSound();

  if (ctx && goalBuffer) {
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    const startAt = ctx.currentTime + Math.max(0, delaySeconds);
    source.buffer = goalBuffer;
    gain.gain.setValueAtTime(0.95, startAt);
    source.connect(gain);
    gain.connect(ctx.destination);
    activeGoalSource = source;
    source.onended = () => {
      if (activeGoalSource === source) {
        activeGoalSource = null;
      }
      source.disconnect();
      gain.disconnect();
    };
    source.start(startAt);
    return;
  }

  if (ctx && !goalLoadPromise) {
    void preloadGoalAudio(ctx);
  }

  try {
    const audio = new Audio(GOAL_AUDIO_URL);
    audio.volume = 0.95;
    activeGoalElement = audio;
    audio.onended = () => {
      if (activeGoalElement === audio) {
        activeGoalElement = null;
      }
    };
    void audio.play().catch(() => {});
  } catch {
    // Ignore playback errors in restricted environments
  }
}

function scheduleRefereeWhistleBlast(
  ctx: AudioContext,
  startTime: number,
  duration: number
) {
  const stopTime = startTime + duration + 0.04;

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, startTime);
  masterGain.gain.linearRampToValueAtTime(0.16, startTime + 0.016);
  masterGain.gain.setValueAtTime(0.15, startTime + Math.max(0.02, duration - 0.035));
  masterGain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  masterGain.connect(ctx.destination);

  // Dual-chamber referee whistle frequencies
  const osc1 = ctx.createOscillator();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(2640, startTime);
  osc1.frequency.linearRampToValueAtTime(2790, startTime + 0.025);
  osc1.frequency.setValueAtTime(2790, startTime + Math.max(0.03, duration - 0.04));
  osc1.frequency.linearRampToValueAtTime(2710, startTime + duration);

  const osc2 = ctx.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(2795, startTime);
  osc2.frequency.linearRampToValueAtTime(2945, startTime + 0.025);
  osc2.frequency.setValueAtTime(2945, startTime + Math.max(0.03, duration - 0.04));
  osc2.frequency.linearRampToValueAtTime(2860, startTime + duration);

  // Pea trill vibrato (flutter inside the whistle chamber)
  const peaLfo = ctx.createOscillator();
  peaLfo.type = 'sine';
  peaLfo.frequency.setValueAtTime(38, startTime);
  const peaDepth = ctx.createGain();
  peaDepth.gain.setValueAtTime(62, startTime);
  peaLfo.connect(peaDepth);
  peaDepth.connect(osc1.frequency);
  peaDepth.connect(osc2.frequency);

  // Subtle air breath noise
  const airSrc = ctx.createBufferSource();
  airSrc.buffer = getNoiseBuffer(ctx);
  const airFilter = ctx.createBiquadFilter();
  airFilter.type = 'bandpass';
  airFilter.frequency.setValueAtTime(2850, startTime);
  airFilter.Q.setValueAtTime(2.0, startTime);
  const airGain = ctx.createGain();
  airGain.gain.setValueAtTime(0.045, startTime);

  const tone1Gain = ctx.createGain();
  tone1Gain.gain.setValueAtTime(0.6, startTime);
  const tone2Gain = ctx.createGain();
  tone2Gain.gain.setValueAtTime(0.42, startTime);

  osc1.connect(tone1Gain);
  osc2.connect(tone2Gain);
  tone1Gain.connect(masterGain);
  tone2Gain.connect(masterGain);

  airSrc.connect(airFilter);
  airFilter.connect(airGain);
  airGain.connect(masterGain);

  osc1.start(startTime);
  osc2.start(startTime);
  peaLfo.start(startTime);
  airSrc.start(startTime);

  osc1.stop(stopTime);
  osc2.stop(stopTime);
  peaLfo.stop(stopTime);
  airSrc.stop(stopTime);

  const stopBlast = () => {
    try {
      osc1.stop();
      osc2.stop();
      peaLfo.stop();
      airSrc.stop();
      masterGain.disconnect();
    } catch {
      // Ignore already stopped nodes
    }
  };

  activeWhistleStoppers.push(stopBlast);
  osc1.onended = () => {
    activeWhistleStoppers = activeWhistleStoppers.filter((fn) => fn !== stopBlast);
    masterGain.disconnect();
  };
}

export function playWhistleSound(muted: boolean) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  stopWhistleSound();
  scheduleRefereeWhistleBlast(ctx, ctx.currentTime, 0.24);
}

export function playTripleWhistleSound(muted: boolean) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  stopWhistleSound();
  const now = ctx.currentTime;
  scheduleRefereeWhistleBlast(ctx, now + 0.0, 0.17);
  scheduleRefereeWhistleBlast(ctx, now + 0.28, 0.17);
  scheduleRefereeWhistleBlast(ctx, now + 0.56, 0.62);
}

export function playVolleyStrikeSound(muted: boolean) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(220, now);
  osc.frequency.exponentialRampToValueAtTime(620, now + 0.09);
  osc.frequency.exponentialRampToValueAtTime(140, now + 0.2);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.45, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.23);
}

export function playKeeperSaveSound(muted: boolean) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(240, now + 0.16);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400, now);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.28, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.19);
}

export function playFierceGrowlSound(muted: boolean) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const duration = 0.44;

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.001, now);
  masterGain.gain.linearRampToValueAtTime(0.55, now + 0.035);
  masterGain.gain.setValueAtTime(0.48, now + 0.22);
  masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  masterGain.connect(ctx.destination);

  // Guttural low vocal throat filter
  const throatFilter = ctx.createBiquadFilter();
  throatFilter.type = 'lowpass';
  throatFilter.frequency.setValueAtTime(520, now);
  throatFilter.frequency.linearRampToValueAtTime(920, now + 0.12);
  throatFilter.frequency.exponentialRampToValueAtTime(340, now + duration);
  throatFilter.Q.setValueAtTime(3.2, now);
  throatFilter.connect(masterGain);

  // Primary fierce growl oscillators
  const growlOsc1 = ctx.createOscillator();
  growlOsc1.type = 'sawtooth';
  growlOsc1.frequency.setValueAtTime(128, now);
  growlOsc1.frequency.linearRampToValueAtTime(86, now + 0.14);
  growlOsc1.frequency.linearRampToValueAtTime(112, now + 0.24);
  growlOsc1.frequency.exponentialRampToValueAtTime(66, now + duration);

  const growlOsc2 = ctx.createOscillator();
  growlOsc2.type = 'sawtooth';
  growlOsc2.frequency.setValueAtTime(188, now);
  growlOsc2.frequency.linearRampToValueAtTime(124, now + 0.15);
  growlOsc2.frequency.linearRampToValueAtTime(158, now + 0.25);
  growlOsc2.frequency.exponentialRampToValueAtTime(94, now + duration);

  // Rapid snarl rattle (28 Hz flutter)
  const rattleLfo = ctx.createOscillator();
  rattleLfo.type = 'sine';
  rattleLfo.frequency.setValueAtTime(29, now);
  const rattleDepth = ctx.createGain();
  rattleDepth.gain.setValueAtTime(24, now);
  rattleLfo.connect(rattleDepth);
  rattleDepth.connect(growlOsc1.frequency);
  rattleDepth.connect(growlOsc2.frequency);

  const osc1Gain = ctx.createGain();
  osc1Gain.gain.setValueAtTime(0.55, now);
  const osc2Gain = ctx.createGain();
  osc2Gain.gain.setValueAtTime(0.32, now);

  growlOsc1.connect(osc1Gain);
  growlOsc2.connect(osc2Gain);
  osc1Gain.connect(throatFilter);
  osc2Gain.connect(throatFilter);

  // Snarl breath friction noise
  const snarlNoise = ctx.createBufferSource();
  snarlNoise.buffer = getNoiseBuffer(ctx);
  const noiseBand = ctx.createBiquadFilter();
  noiseBand.type = 'bandpass';
  noiseBand.frequency.setValueAtTime(760, now);
  noiseBand.Q.setValueAtTime(1.5, now);
  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.24, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.01, now + duration);
  snarlNoise.connect(noiseBand);
  noiseBand.connect(noiseGain);
  noiseGain.connect(masterGain);

  growlOsc1.start(now);
  growlOsc2.start(now);
  rattleLfo.start(now);
  snarlNoise.start(now);

  growlOsc1.stop(now + duration + 0.02);
  growlOsc2.stop(now + duration + 0.02);
  rattleLfo.stop(now + duration + 0.02);
  snarlNoise.stop(now + duration + 0.02);
}

export function playLongShotMissileSound(muted: boolean) {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const duration = 0.42;

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.001, now);
  masterGain.gain.linearRampToValueAtTime(0.62, now + 0.015);
  masterGain.gain.setValueAtTime(0.45, now + 0.16);
  masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  masterGain.connect(ctx.destination);

  // Layer 1: Deep cannon/rocket ignition thump
  const thumpOsc = ctx.createOscillator();
  const thumpGain = ctx.createGain();
  thumpOsc.type = 'sine';
  thumpOsc.frequency.setValueAtTime(190, now);
  thumpOsc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
  thumpGain.gain.setValueAtTime(0.75, now);
  thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
  thumpOsc.connect(thumpGain);
  thumpGain.connect(masterGain);

  // Layer 2: Ascending missile thrust whistle
  const rocketOsc = ctx.createOscillator();
  const rocketGain = ctx.createGain();
  rocketOsc.type = 'sawtooth';
  rocketOsc.frequency.setValueAtTime(240, now + 0.01);
  rocketOsc.frequency.exponentialRampToValueAtTime(1180, now + 0.24);
  rocketOsc.frequency.exponentialRampToValueAtTime(640, now + duration);

  const rocketFilter = ctx.createBiquadFilter();
  rocketFilter.type = 'bandpass';
  rocketFilter.frequency.setValueAtTime(550, now);
  rocketFilter.frequency.exponentialRampToValueAtTime(2400, now + 0.24);
  rocketFilter.Q.setValueAtTime(1.8, now);

  rocketGain.gain.setValueAtTime(0.001, now);
  rocketGain.gain.linearRampToValueAtTime(0.28, now + 0.03);
  rocketGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  rocketOsc.connect(rocketFilter);
  rocketFilter.connect(rocketGain);
  rocketGain.connect(masterGain);

  // Layer 3: Jet propulsion noise sweep
  const jetNoise = ctx.createBufferSource();
  jetNoise.buffer = getNoiseBuffer(ctx);
  const jetFilter = ctx.createBiquadFilter();
  jetFilter.type = 'bandpass';
  jetFilter.frequency.setValueAtTime(900, now);
  jetFilter.frequency.exponentialRampToValueAtTime(3400, now + 0.25);
  jetFilter.Q.setValueAtTime(1.1, now);
  const jetGain = ctx.createGain();
  jetGain.gain.setValueAtTime(0.32, now);
  jetGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
  jetNoise.connect(jetFilter);
  jetFilter.connect(jetGain);
  jetGain.connect(masterGain);

  thumpOsc.start(now);
  rocketOsc.start(now);
  jetNoise.start(now);

  thumpOsc.stop(now + 0.2);
  rocketOsc.stop(now + duration + 0.02);
  jetNoise.stop(now + duration + 0.02);
}

/**
 * Sharp, upbeat three-note ascending pass rush arpeggio for "Azione" (cells 13–14).
 */
export function playActionRushSound(muted: boolean): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5
  notes.forEach((freq, idx) => {
    const start = now + idx * 0.055;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.18, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.16);
  });
}



