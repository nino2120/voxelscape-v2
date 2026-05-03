import { CONFIG } from './config.js';

export const audio = {
    ctx: null, init() { if(!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); },
    play(isBreak) {
        this.init(); const g = this.ctx.createGain(); g.connect(this.ctx.destination); g.gain.setValueAtTime(CONFIG.effects.audioVolume*(isBreak?1:0.4), this.ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime+0.1);
        if(isBreak){ const b = this.ctx.createBuffer(1, this.ctx.sampleRate*0.1, this.ctx.sampleRate); const d = b.getChannelData(0); for(let i=0; i<d.length; i++) d[i]=Math.random()*2-1; const n = this.ctx.createBufferSource(); n.buffer=b; n.connect(g); n.start(); }
        else { const o = this.ctx.createOscillator(); o.frequency.setValueAtTime(600, this.ctx.currentTime); o.frequency.exponentialRampToValueAtTime(300, this.ctx.currentTime+0.05); o.connect(g); o.start(); o.stop(this.ctx.currentTime+0.05); }
    }
};

export class AmbientBGM {
    constructor() {
        this.ctx = null; this.masterGain = null; this.filterNode = null; this.started = false; this.nextNoteTime = 0; this.mode = 'day'; 
        this._scales = {
            day:   [261.63, 293.66, 329.63, 369.99, 392.00, 440.00, 493.88, 523.25, 587.33, 659.25],
            night: [130.81, 146.83, 164.81, 185.00, 196.00, 220.00, 246.94, 261.63, 293.66, 329.63]
        };
        this._chords = [ [0, 4, 7, 11], [0, 4, 7, 14], [0, 3, 7, 10], [0, 5, 7, 11], [0, 4, 7], [0, 7, 12, 16] ];
    }
    start() {
        if (this.started) return;
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        const cfg = CONFIG.bgm; const ctx = this.ctx;
        this.masterGain = ctx.createGain(); this.masterGain.gain.setValueAtTime(cfg.volume, ctx.currentTime);
        this.filterNode = ctx.createBiquadFilter(); this.filterNode.type = 'lowpass'; this.filterNode.frequency.setValueAtTime(20000, ctx.currentTime);
        this.filterNode.Q.value = 1.5; this.filterNode.connect(ctx.destination);
        const sampleRate = ctx.sampleRate; const decaySamples = Math.floor(cfg.reverbDecay * sampleRate); const irBuffer = ctx.createBuffer(2, decaySamples, sampleRate);
        for (let ch = 0; ch < 2; ch++) { const data = irBuffer.getChannelData(ch); for (let i = 0; i < decaySamples; i++) { data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / decaySamples, 6); } }
        this.convolver = ctx.createConvolver(); this.convolver.buffer = irBuffer;
        this.dryGain = ctx.createGain(); this.dryGain.gain.value = 1.0 - cfg.reverbWet;
        this.reverbGain = ctx.createGain(); this.reverbGain.gain.value = cfg.reverbWet;
        this.masterGain.connect(this.dryGain); this.dryGain.connect(this.filterNode);
        this.masterGain.connect(this.convolver); this.convolver.connect(this.reverbGain); this.reverbGain.connect(this.filterNode);
        this.started = true; this.nextNoteTime = ctx.currentTime + 2.0;
    }
    _playNote(freq, startTime, volume) {
        const ctx = this.ctx; const cfg = CONFIG.bgm;
        const osc1 = ctx.createOscillator(); const osc2 = ctx.createOscillator();
        osc1.type = 'sine'; osc2.type = 'triangle';
        osc1.frequency.setValueAtTime(freq, startTime); osc2.frequency.setValueAtTime(freq * 2.002, startTime);
        const gain = ctx.createGain(); gain.gain.setValueAtTime(0, startTime);
        gain.gain.linearRampToValueAtTime(volume, startTime + 0.012); gain.gain.exponentialRampToValueAtTime(volume * 0.3, startTime + 0.08); gain.gain.exponentialRampToValueAtTime(0.0001, startTime + cfg.noteDecay);
        const gain2 = ctx.createGain(); gain2.gain.setValueAtTime(volume * 0.15, startTime); gain2.gain.exponentialRampToValueAtTime(0.0001, startTime + cfg.noteDecay * 0.5);
        osc1.connect(gain); osc2.connect(gain2); gain.connect(this.masterGain); gain2.connect(this.masterGain);
        osc1.start(startTime); osc1.stop(startTime + cfg.noteDecay + 0.1); osc2.start(startTime); osc2.stop(startTime + cfg.noteDecay * 0.5 + 0.1);
    }
    _playChord(scale, isArpeggio) {
        const ctx = this.ctx; const cfg = CONFIG.bgm; const now = ctx.currentTime;
        const chordShape = this._chords[Math.floor(Math.random() * this._chords.length)];
        const rootFreq = scale[Math.floor(Math.random() * (scale.length - 3))];
        const boost = (this.mode === 'night') ? cfg.nightLowBoost : 1.0;
        const noteCount = Math.min(chordShape.length, cfg.chordNotes + (Math.random() > 0.5 ? 1 : 0));
        for (let i = 0; i < noteCount; i++) {
            const freq = rootFreq * Math.pow(2, chordShape[i] / 12);
            const vol = (0.5 + Math.random() * 0.5) * (i === 0 ? boost : 1.0);
            const delay = isArpeggio ? i * (0.08 + Math.random() * 0.12) : 0;
            this._playNote(freq, now + delay, vol);
        }
        this.nextNoteTime = now + cfg.silenceMin + Math.random() * (cfg.silenceMax - cfg.silenceMin);
    }
    update(dayTime, inWater) {
        if (!this.started) return;
        const ctx = this.ctx; const cfg = CONFIG.bgm; const now = ctx.currentTime;
        const ds = CONFIG.world.dayStart, de = CONFIG.world.dayEnd, dayRatio = (de - ds) / 24;
        const newMode = inWater ? 'underwater' : (dayTime < dayRatio ? 'day' : 'night');
        if (newMode !== this.mode) {
            this.mode = newMode; const cutoff = (newMode === 'underwater') ? cfg.underwaterCutoff : 20000;
            this.filterNode.frequency.cancelScheduledValues(now); this.filterNode.frequency.setValueAtTime(this.filterNode.frequency.value, now);
            this.filterNode.frequency.linearRampToValueAtTime(cutoff, now + 1.5);
        }
        if (now >= this.nextNoteTime) {
            const scale = this._scales[this.mode === 'night' ? 'night' : 'day'];
            this._playChord(scale, (this.mode === 'day') ? (Math.random() > 0.3) : (Math.random() > 0.6));
        }
    }
}
