import * as Tone from 'tone';

let isInitialized = false;
let currentTheme: 'main' | 'event' | 'meeting' | 'none' = 'none';

let mainSynth: Tone.PolySynth;
let bassSynth: Tone.Synth;
let drumSynth: Tone.MembraneSynth;
let loop: Tone.Loop;

const initAudio = async () => {
  if (isInitialized) return;
  await Tone.start();
  
  // Stardew Valley style: soft electric piano/synth
  mainSynth = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'triangle' },
    envelope: { attack: 0.05, decay: 0.2, sustain: 0.4, release: 1.5 }
  }).toDestination();
  mainSynth.volume.value = -12;

  bassSynth = new Tone.Synth({
    oscillator: { type: 'sine' },
    envelope: { attack: 0.1, decay: 0.5, sustain: 0.5, release: 2 }
  }).toDestination();
  bassSynth.volume.value = -10;

  drumSynth = new Tone.MembraneSynth().toDestination();
  drumSynth.volume.value = -15;

  const chords = [
    ['C4', 'E4', 'G4'], // C
    ['A3', 'C4', 'E4'], // Am
    ['F3', 'A3', 'C4'], // F
    ['G3', 'B3', 'D4'], // G
  ];
  const bassNotes = ['C3', 'A2', 'F2', 'G2'];
  let step = 0;

  loop = new Tone.Loop((time) => {
    if (currentTheme === 'none') return;
    
    const chord = chords[Math.floor(step / 4) % chords.length];
    const bass = bassNotes[Math.floor(step / 4) % bassNotes.length];
    
    const beat = step % 4;

    if (currentTheme === 'main') {
      // Relaxing, slow: play chord on beat 0, bass on beat 0
      if (beat === 0) {
        mainSynth.triggerAttackRelease(chord, '2n', time);
        bassSynth.triggerAttackRelease(bass, '2n', time);
      } else if (beat === 2) {
        mainSynth.triggerAttackRelease(chord[1], '4n', time, 0.5);
      }
    } else if (currentTheme === 'event') {
      // Tense, fast: arpeggios
      const notes = [chord[0], chord[1], chord[2], chord[1]];
      mainSynth.triggerAttackRelease(notes[beat], '8n', time);
      if (beat === 0 || beat === 2) {
        bassSynth.triggerAttackRelease(bass, '8n', time);
        drumSynth.triggerAttackRelease('C1', '8n', time);
      }
    } else if (currentTheme === 'meeting') {
      // Steady, rhythmic
      if (beat === 0 || beat === 2) {
        mainSynth.triggerAttackRelease(chord, '4n', time);
        bassSynth.triggerAttackRelease(bass, '4n', time);
      } else {
        mainSynth.triggerAttackRelease(chord[2], '8n', time, 0.6);
      }
      if (beat === 0) {
        drumSynth.triggerAttackRelease('C2', '8n', time);
      }
    }
    
    step++;
  }, '4n');

  Tone.Transport.start();
  loop.start(0);
  isInitialized = true;
};

export const toggleAudio = async () => {
  if (Tone.context.state !== 'running') {
    await Tone.start();
  }
  
  if (currentTheme !== 'none') {
    currentTheme = 'none';
  } else {
    // will be set by updateTheme shortly after, default to main
    playBGM('main');
  }
};

export const isAudioPlaying = () => {
  return currentTheme !== 'none';
};

export const playBGM = async (theme: 'main' | 'event' | 'meeting') => {
  try {
    if (!isInitialized) {
      await initAudio();
    }
    // Only switch if it's currently playing, or if we want to force start
    // Wait, if user muted, we shouldn't force start unless we track mute state independently.
    currentTheme = theme;
    if (theme === 'main') {
      Tone.Transport.bpm.rampTo(90, 1);
    } else if (theme === 'event') {
      Tone.Transport.bpm.rampTo(130, 0.5);
    } else if (theme === 'meeting') {
      Tone.Transport.bpm.rampTo(110, 1);
    }
  } catch (e) {
    console.error('Audio start failed', e);
  }
};

export const updateBGMTheme = (theme: 'main' | 'event' | 'meeting') => {
  if (!isInitialized || currentTheme === 'none') return;
  playBGM(theme);
};

export const stopBGM = () => {
  currentTheme = 'none';
};
