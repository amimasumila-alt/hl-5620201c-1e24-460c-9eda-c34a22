import * as Tone from "tone";

let started = false;
let drone: Tone.Oscillator | null = null;
let sub: Tone.Oscillator | null = null;
let noise: Tone.Noise | null = null;
let noiseFilter: Tone.AutoFilter | null = null;
let lfo: Tone.LFO | null = null;
let pluck: Tone.MetalSynth | null = null;
let loop: Tone.Loop | null = null;

export async function startAudio() {
  if (started) return;
  await Tone.start();
  started = true;

  const reverb = new Tone.Reverb({ decay: 12, wet: 0.6 }).toDestination();
  const master = new Tone.Volume(-10).connect(reverb);

  // infrasound-ish sub drone
  sub = new Tone.Oscillator(44, "sine").connect(new Tone.Volume(-6).connect(master));
  drone = new Tone.Oscillator(58.27, "sawtooth").connect(
    new Tone.Filter(180, "lowpass").connect(new Tone.Volume(-22).connect(master))
  );

  // wandering pitch on the drone — sickly detune
  lfo = new Tone.LFO(0.05, 55, 62).start();
  lfo.connect(drone.frequency);

  // breathing filtered noise (whisper-like wash)
  noiseFilter = new Tone.AutoFilter({ frequency: 0.1, depth: 0.8, baseFrequency: 400 }).start();
  noise = new Tone.Noise("brown").connect(
    noiseFilter.connect(new Tone.Volume(-30).connect(master))
  );

  // random metallic stabs — the organ twitching
  pluck = new Tone.MetalSynth({
    envelope: { attack: 0.001, decay: 0.4, release: 0.2 },
    harmonicity: 5.1,
    resonance: 800,
    octaves: 1.5,
  }).connect(new Tone.Volume(-30).connect(reverb));

  loop = new Tone.Loop((time) => {
    if (Math.random() > 0.7) {
      const notes = [55, 58.27, 65.4, 82.4, 98];
      pluck!.triggerAttackRelease(notes[Math.floor(Math.random() * notes.length)] * 2, "16n", time);
    }
  }, "2n").start(0);

  sub.start();
  drone.start();
  noise.start();
  Tone.Transport.start();
}

export function stopAudio() {
  if (!started) return;
  Tone.Transport.stop();
  loop?.stop();
  [sub, drone, noise].forEach((n) => n?.stop());
  started = false;
  drone = sub = noise = null;
  pluck = null;
  loop = null;
  lfo?.dispose();
  noiseFilter?.dispose();
}

// a glitch hit triggered by interactions
export function glitchHit() {
  if (!started || !pluck) return;
  pluck.triggerAttackRelease(110, "32n");
}

export function isRunning() {
  return started;
}
