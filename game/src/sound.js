// Pocket Pitch — synthesised sounds via WebAudio (no audio files).
// Everything is an oscillator or filtered noise, built on first user
// gesture. Silent when the browser has no AudioContext.

var PP = window.PP || (window.PP = {});

var audioCtx = null;
var soundOn = true;

function soundContext() {
  if (audioCtx) return audioCtx;
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    audioCtx = new AC();
  } catch (err) {
    audioCtx = null;
  }
  return audioCtx;
}

/** Unlock audio from a user gesture (call on keydown / click). */
function soundUnlock() {
  var ctx = soundContext();
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

/** A short tone that slides from one frequency to another. */
function soundTone(freqFrom, freqTo, seconds, type, gain) {
  if (!soundOn) return;
  var ctx = soundContext();
  if (!ctx) return;
  var t = ctx.currentTime;
  var osc = ctx.createOscillator();
  var g = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freqFrom, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t + seconds);
  g.gain.setValueAtTime(gain || 0.15, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + seconds + 0.02);
}

/** A burst of filtered noise (crowd swell, kick thud). */
function soundNoise(seconds, filterFreq, gain) {
  if (!soundOn) return;
  var ctx = soundContext();
  if (!ctx) return;
  var t = ctx.currentTime;
  var len = Math.floor(ctx.sampleRate * seconds);
  var buf = ctx.createBuffer(1, len, ctx.sampleRate);
  var data = buf.getChannelData(0);
  for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  var src = ctx.createBufferSource();
  src.buffer = buf;
  var filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = 0.8;
  var g = ctx.createGain();
  g.gain.setValueAtTime(gain || 0.2, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + seconds);
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t);
}

/** Ball kicked: a low thump. */
function soundKick() { soundTone(160, 55, 0.09, 'triangle', 0.22); soundNoise(0.06, 900, 0.1); }

/** Pass made: a softer tap. */
function soundPass() { soundTone(220, 110, 0.07, 'triangle', 0.12); }

/** Whistle: two short blasts (n = 1 short, 2 long). */
function soundWhistle(n) {
  var blasts = n === 2 ? [0, 0.45] : [0];
  for (var i = 0; i < blasts.length; i++) {
    (function (delay) {
      setTimeout(function () { soundTone(2350, 2350, 0.28, 'square', 0.06); }, delay * 1000);
    })(blasts[i]);
  }
}

/** Goal: crowd swell plus a rising cheer. */
function soundGoal() {
  soundNoise(1.4, 700, 0.25);
  soundTone(392, 392, 0.18, 'sine', 0.12);
  setTimeout(function () { soundTone(523, 523, 0.18, 'sine', 0.12); }, 160);
  setTimeout(function () { soundTone(659, 659, 0.3, 'sine', 0.14); }, 320);
}

/** Menu click. */
function soundClick() { soundTone(660, 520, 0.05, 'sine', 0.08); }

PP.soundUnlock = soundUnlock;
PP.soundKick = soundKick;
PP.soundPass = soundPass;
PP.soundWhistle = soundWhistle;
PP.soundGoal = soundGoal;
PP.soundClick = soundClick;
