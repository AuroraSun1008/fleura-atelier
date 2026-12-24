(() => {
  'use strict';

  const Audio = window.AudioContext || window.webkitAudioContext;
  let ctx, room, volume, phraseTimer, suspendTimer;
  let enabled = false, nextPhrase = 0, measure = 0, lastPlace = -1;
  const audible = () => enabled && !document.hidden;
  const pick = notes => notes[Math.floor(Math.random() * notes.length)];

  function noise(seconds, decay = 0) {
    const buffer = ctx.createBuffer(2, Math.round(ctx.sampleRate * seconds), ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const samples = buffer.getChannelData(c);
      for (let i = 0; i < samples.length; i++) {
        samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** decay;
      }
    }
    return buffer;
  }

  function init() {
    ctx = new Audio();
    volume = ctx.createGain();
    volume.gain.value = 0;
    volume.connect(ctx.destination);

    // A short stereo impulse gives the notes a soft, diffuse tail.
    room = ctx.createGain();
    const space = ctx.createConvolver();
    const wet = ctx.createGain();
    space.buffer = noise(2.7, 3);
    wet.gain.value = 0.28;
    room.connect(space).connect(wet).connect(volume);
    room.connect(volume);

    const air = ctx.createBufferSource();
    const leaves = ctx.createBiquadFilter();
    const breeze = ctx.createGain();
    const wind = ctx.createOscillator();
    const depth = ctx.createGain();
    air.buffer = noise(6);
    air.loop = true;
    leaves.type = 'bandpass';
    leaves.frequency.value = 650;
    leaves.Q.value = 0.72;
    breeze.gain.value = 0.021;
    wind.frequency.value = 0.073;
    depth.gain.value = 0.008;
    wind.connect(depth).connect(breeze.gain);
    air.connect(leaves).connect(breeze).connect(volume);
    wind.start();
    air.start();
    ctx.addEventListener('statechange', sync);
  }

  function tone(hz, start, peak, attack, duration) {
    const wave = ctx.createOscillator();
    const envelope = ctx.createGain();
    wave.frequency.value = hz;
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(peak, start + attack);
    envelope.gain.exponentialRampToValueAtTime(0.00001, start + duration);
    wave.connect(envelope).connect(room);
    wave.start(start);
    wave.stop(start + duration);
  }

  function key(note, start, level) {
    const hz = 440 * 2 ** ((note - 69) / 12);
    tone(hz, start, level, 0.023, 5.2);
    tone(hz * 2.003, start, level * 0.21, 0.012, 2.3);
    tone(hz * 3.012, start, level * 0.055, 0.009, 1.1);
  }

  // Keep the musical clock in audio time so a hidden tab resumes mid-phrase.
  const chords = [[50, 57, 64], [47, 54, 62], [43, 50, 59], [45, 52, 59]];
  function score() {
    if (!audible() || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (nextPhrase <= now + 0.05) {
      const start = now + 0.075;
      const chord = chords[measure++ % chords.length];
      chord.forEach((note, i) => {
        const hz = 440 * 2 ** ((note - 69) / 12);
        tone(hz, start, 0.035 - i * 0.006, 3.5, 21);
        tone(hz * 1.002, start, 0.012, 4.8, 18);
      });
      key(chord[1] + 12, start + 0.15, 0.048);
      key(pick([69, 71, 74, 76]), start + 2 + Math.random(), 0.033);
      key(pick([62, 64, 69, 71]), start + 5 + Math.random() * 2, 0.04);
      nextPhrase = start + 10 + Math.random() * 2;
    }
    phraseTimer = setTimeout(score, (nextPhrase - now) * 1000);
  }

  function sync() {
    if (!volume) return;
    clearTimeout(phraseTimer);
    clearTimeout(suspendTimer);
    if (audible()) {
      volume.gain.setTargetAtTime(0.78, ctx.currentTime, 0.14);
      score();
    } else {
      volume.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
      suspendTimer = setTimeout(() => {
        if (!audible() && ctx.state === 'running') ctx.suspend().catch(() => {});
      }, 300);
    }
  }

  // Safari can require another gesture after an interruption or screen lock.
  function wake() {
    if (ctx && audible() && ctx.state !== 'running') ctx.resume().then(sync).catch(() => {});
  }
  document.addEventListener('visibilitychange', () => { sync(); wake(); });
  document.addEventListener('pointerdown', wake, { passive: true });
  document.addEventListener('keydown', wake);

  const cues = { enter: [62, 69, 76], save: [69, 74, 78, 81] };
  window.fleuraSound = {
    get enabled() { return enabled; },
    async toggle() {
      if (!Audio) return false;
      enabled = !enabled;
      try {
        if (!ctx) init();
        if (audible()) await ctx.resume();
      } catch {
        enabled = false;
      }
      sync();
      return enabled;
    },
    chime(kind) {
      if (!audible() || ctx.state !== 'running') return;
      const start = ctx.currentTime + 0.01;
      if (kind === 'place') {
        if (start - lastPlace < 0.14) return;
        lastPlace = start;
        key(pick([69, 71, 74, 76, 78]), start, 0.052);
      } else {
        cues[kind]?.forEach((note, i) => key(note, start + i * 0.16, 0.047));
      }
    }
  };
})();
