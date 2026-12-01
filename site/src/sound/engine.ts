/**
 * The sound layer (lazy chunk, fetched only after the visitor presses «סאונד»).
 * SOUND.md: everything is synthesized in the browser (Tone.js, MIT): filtered noise,
 * oscillators, FM, and one generated convolution reverb. No audio files.
 *
 * There is no clock of its own: beds follow `scene:enter` / `progress`, accents follow
 * `cut` / `radial` / `text`. Accents only play scrolling forward and never under
 * prefers-reduced-motion (bed only). The one loop is the montage's 92 BPM kick bed.
 */
import * as Tone from 'tone';
import type { Bus, EngineEvents } from '../engine/bus';
import type { SceneRange } from '../engine/module';

export interface SoundHost {
  ctx: AudioContext;
  bus: Bus;
  scene: (id: string) => SceneRange;
  state: () => { p: number; scene: string; frame: string };
  reduced: boolean;
}

type Layer = 'air' | 'drone' | 'kick' | 'crackle' | 'pad' | 'chirp';
type Chord = 'Dmaj9' | 'Bm11';
interface Bed {
  layers: Partial<Record<Layer, number>>;
  chord?: Chord;
  /** pad lowpass cutoff (warmth), Hz */
  warm?: number;
  motif?: 'once' | 'words';
  piano?: boolean;
}

/** bed names as the scene data cue them (`SceneDef.cue.bed`) */
const BEDS: Record<string, Bed> = {
  silence: { layers: { air: 1 } },
  'drone-D': { layers: { drone: 1, air: 0.35 } },
  'pulse-92': { layers: { kick: 1, crackle: 1, drone: 0.3, air: 0.15 } },
  'silence-then-piano': { layers: {}, piano: true },
  Dmaj9: { layers: { pad: 1, air: 0.25 }, chord: 'Dmaj9', warm: 900 },
  'pad-embers': { layers: { pad: 0.85, crackle: 0.7, air: 0.2 }, chord: 'Dmaj9', warm: 1000 },
  warm: { layers: { pad: 1, air: 0.2 }, chord: 'Bm11', warm: 1250 },
  // the sea layer (filtered white-noise waves) is cut, REVIEW-2 §8
  'warm-low': { layers: { pad: 1, air: 0.3 }, chord: 'Bm11', warm: 760 },
  'melodic-motif': { layers: { pad: 1, air: 0.2 }, chord: 'Dmaj9', warm: 1200, motif: 'once' },
  'leaves-metal': { layers: { pad: 0.75, chirp: 1, air: 0.45 }, chord: 'Bm11', warm: 900 },
  'warm-pad': { layers: { pad: 1, air: 0.15 }, chord: 'Dmaj9', warm: 1800, motif: 'words' },
};
/** fallback when a scene's cue is missing or names an unknown bed */
const BY_SCENE: Record<string, [string, number]> = {
  '00': ['silence', -30],
  '01': ['drone-D', -24],
  '02': ['pulse-92', -18],
  '03': ['silence-then-piano', -22],
  '04': ['Dmaj9', -20],
  '05': ['pad-embers', -22],
  '06': ['warm', -20],
  '07': ['warm-low', -22],
  '08': ['melodic-motif', -20],
  '09': ['leaves-metal', -21],
  '10': ['warm-pad', -19],
  '11': ['silence', -30],
  '12': ['drone-D', -24],
};
const CHORDS: Record<Chord, string[]> = {
  Dmaj9: ['D3', 'F#3', 'A3', 'C#4', 'E4'],
  Bm11: ['B2', 'F#3', 'A3', 'D4', 'E4'],
};
const MOTIF = ['A4', 'F#4', 'E4', 'D4'];
/** SOUND.md levels are mix levels; this lifts them into a usable output range */
const MAKEUP = 14;

const fade = (p: Tone.Param<'gain'> | Tone.Signal<'gain'>, v: number, s: number) => {
  const t = Tone.now();
  p.cancelScheduledValues(t);
  p.setValueAtTime(p.getValueAtTime(t), t);
  p.linearRampToValueAtTime(v, t + s);
};

export class SoundEngine {
  private off: (() => void)[] = [];
  private master: Tone.Gain;
  private bedBus: Tone.Gain;
  private accBus: Tone.Gain;
  private verb: Tone.Reverb;
  private gains = {} as Record<Layer, Tone.Gain>;
  private droneLp: Tone.Filter;
  private padLp: Tone.Filter;
  private pad: Tone.PolySynth;
  private piano: Tone.PolySynth<Tone.FMSynth>;
  private lead: Tone.Synth;
  private glass: Tone.PolySynth;
  private kick: Tone.MembraneSynth;
  private clickLow: Tone.MembraneSynth;
  private clickTick: Tone.NoiseSynth;
  private drum: Tone.MembraneSynth;
  private chain: Tone.MetalSynth;
  private knife: Tone.NoiseSynth;
  private swish: Tone.NoiseSynth;
  private swishBp: Tone.Filter;
  private ember: Tone.NoiseSynth;
  private chirp: Tone.Synth;
  private loops: Tone.Loop[] = [];
  private kickLoop: Tone.Loop;
  private bed = '';
  private bedName = '';
  private sceneId = '';
  private level = -30;
  private chord: Chord | null = null;
  private pianoTimer: number | null = null;
  private motifStep = 0;
  private lastAccent = 0;
  /** what has played (for checks without ears: window.eliran.sound.state()) */
  private fired: Record<string, number> = {};
  private mark(k: string) {
    this.fired[k] = (this.fired[k] ?? 0) + 1;
  }
  private closed = false;
  private outGain = 0;
  private meter: Tone.Meter;
  private droneF = 0;
  private verbReady = false;

  constructor(private h: SoundHost) {
    Tone.setContext(h.ctx);
    const ctx = Tone.getContext();
    ctx.lookAhead = 0.02;
    const T = Tone.getTransport();
    T.bpm.value = 92;

    this.master = new Tone.Gain(0);
    const limiter = new Tone.Limiter(-1);
    this.meter = new Tone.Meter({ smoothing: 0.6 });
    this.master.chain(limiter, Tone.getDestination());
    this.master.connect(this.meter);
    this.verb = new Tone.Reverb({ decay: 3.4, preDelay: 0.02, wet: 1 });
    void this.verb.ready.then(() => (this.verbReady = true)).catch(() => {});
    const verbOut = new Tone.Gain(0.5).connect(this.master);
    this.verb.connect(verbOut);
    this.bedBus = new Tone.Gain(0).connect(this.master);
    this.accBus = new Tone.Gain(0).connect(this.master);
    const send = (n: Tone.ToneAudioNode, amt: number) => n.connect(new Tone.Gain(amt).connect(this.verb));

    const layer = (k: Layer) => (this.gains[k] = new Tone.Gain(0).connect(this.bedBus));
    (['air', 'drone', 'kick', 'crackle', 'pad', 'chirp'] as Layer[]).forEach(layer);

    /* air of the grove: brown noise, heavily filtered, breathing */
    const airLp = new Tone.Filter(320, 'lowpass', -24);
    new Tone.Noise('brown').chain(new Tone.Filter(70, 'highpass'), airLp, new Tone.Gain(0.55), this.gains.air).start();
    const breath = new Tone.LFO(0.07, 220, 480).start();
    breath.connect(airLp.frequency);

    /* sub drone in D: 36 Hz + 73 Hz, a quiet D3 so the opening filter is audible on small speakers */
    this.droneLp = new Tone.Filter(160, 'lowpass', -12);
    this.droneLp.connect(this.gains.drone);
    new Tone.Oscillator(36.7, 'sine').connect(new Tone.Gain(0.13).connect(this.droneLp)).start();
    new Tone.Oscillator(73.4, 'sine').connect(new Tone.Gain(0.085).connect(this.droneLp)).start();
    new Tone.Oscillator({ frequency: 146.8, type: 'sawtooth' }).connect(new Tone.Gain(0.012).connect(this.droneLp)).start();

    /* the montage bed: a deep, muffled kick at 92 BPM and crackling embers */
    this.kick = new Tone.MembraneSynth({ pitchDecay: 0.06, octaves: 4, envelope: { attack: 0.002, decay: 0.32, sustain: 0, release: 0.1 } });
    this.kick.chain(new Tone.Filter(170, 'lowpass'), new Tone.Gain(0.75), this.gains.kick);
    this.kickLoop = new Tone.Loop((t) => this.kick.triggerAttackRelease('D1', '8n', t, 0.85), '4n');
    this.ember = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.012, sustain: 0, release: 0.01 } });
    this.ember.chain(new Tone.Filter(2600, 'bandpass', -12), new Tone.Gain(0.4), this.gains.crackle);
    new Tone.Noise('pink').chain(new Tone.Filter(900, 'highpass'), new Tone.Filter(5000, 'lowpass'), new Tone.Gain(0.035), this.gains.crackle).start();
    const crackle = new Tone.Loop((t) => {
      if (Math.random() < 0.42) this.ember.triggerAttackRelease(0.004 + Math.random() * 0.02, t + Math.random() * 0.05, 0.25 + Math.random() * 0.75);
    }, '32n');
    this.loops.push(crackle);

    /* warm pad: soft detuned saws through a lowpass, into the reverb */
    this.padLp = new Tone.Filter(900, 'lowpass', -24);
    this.pad = new Tone.PolySynth(Tone.Synth, {
      oscillator: { type: 'fatsawtooth', count: 3, spread: 18 },
      envelope: { attack: 2.6, decay: 1, sustain: 0.85, release: 4 },
      volume: -16,
    });
    this.pad.connect(this.padLp);
    this.padLp.connect(this.gains.pad);
    send(this.padLp, 0.45);

    /* nature: very soft synthetic chirps */
    this.chirp = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.004, decay: 0.07, sustain: 0, release: 0.04 }, volume: -22 });
    this.chirp.connect(this.gains.chirp);
    send(this.chirp, 0.6);
    const chirps = new Tone.Loop((t) => {
      if (Math.random() > 0.06) return;
      const f = 2900 + Math.random() * 1300;
      const n = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < n; i++) {
        const at = t + i * 0.09;
        this.chirp.triggerAttackRelease(f, 0.06, at, 0.5);
        this.chirp.frequency.setValueAtTime(f, at);
        this.chirp.frequency.exponentialRampToValueAtTime(f * 1.25, at + 0.05);
      }
    }, '8n');
    this.loops.push(chirps);

    /* chapter 3: a soft synthesized (FM) piano chord, slow attack */
    this.piano = new Tone.PolySynth(Tone.FMSynth, {
      harmonicity: 2,
      modulationIndex: 3.2,
      envelope: { attack: 0.35, decay: 2.6, sustain: 0.25, release: 3.5 },
      modulationEnvelope: { attack: 0.2, decay: 1.4, sustain: 0.1, release: 2 },
      volume: -9,
    });
    const pianoLp = new Tone.Filter(2200, 'lowpass');
    this.piano.connect(pianoLp);
    pianoLp.connect(this.bedBus);
    send(pianoLp, 0.5);

    /* the table's four-note motif */
    this.lead = new Tone.Synth({ oscillator: { type: 'triangle' }, envelope: { attack: 0.03, decay: 1.2, sustain: 0.15, release: 2.2 }, volume: -16 });
    this.lead.connect(this.accBus);
    send(this.lead, 0.55);

    /* accents */
    this.clickLow = new Tone.MembraneSynth({ pitchDecay: 0.02, octaves: 3, envelope: { attack: 0.001, decay: 0.16, sustain: 0, release: 0.05 }, volume: -2 });
    this.clickLow.connect(this.accBus);
    send(this.clickLow, 0.35);
    this.clickTick = new Tone.NoiseSynth({ envelope: { attack: 0.001, decay: 0.008, sustain: 0, release: 0.005 }, volume: -18 });
    this.clickTick.chain(new Tone.Filter(1800, 'bandpass'), this.accBus);
    this.drum = new Tone.MembraneSynth({ pitchDecay: 0.03, octaves: 2, envelope: { attack: 0.002, decay: 0.28, sustain: 0, release: 0.1 }, volume: -8 });
    this.drum.chain(new Tone.Filter(1400, 'lowpass'), this.accBus);
    send(this.drum, 0.2);
    this.chain = new Tone.MetalSynth({ envelope: { attack: 0.001, decay: 0.09, release: 0.05 }, harmonicity: 5.1, modulationIndex: 18, resonance: 3800, octaves: 1.2, volume: -26 });
    this.chain.connect(this.accBus);
    send(this.chain, 0.3);
    this.knife = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.002, decay: 0.05, sustain: 0, release: 0.03 }, volume: -20 });
    this.knife.chain(new Tone.Filter(6500, 'highpass'), this.accBus);
    this.swishBp = new Tone.Filter({ frequency: 400, type: 'bandpass', Q: 1.6 });
    this.swish = new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.17, decay: 0.24, sustain: 0, release: 0.05 }, volume: -10 });
    this.swish.chain(this.swishBp, this.accBus);
    send(this.swishBp, 0.3);
    this.glass = new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 0.002, decay: 2.6, sustain: 0, release: 1.2 }, volume: -24 });
    this.glass.connect(this.accBus);
    send(this.glass, 0.6);

    T.start();
    this.loops.forEach((l) => l.start(0));
    this.listen();
  }

  /* ---------- lifecycle (driven by the toggle) ---------- */

  /** sound on: 3 s fade-in, the click of the point lighting up */
  async on() {
    if (this.h.ctx.state !== 'running') await this.h.ctx.resume();
    const s = this.h.state();
    this.enterScene(s.scene, this.cueOf(s.scene), 1, true);
    this.onProgress(s.p, s.scene);
    this.out(1, 3);
    this.click(0.9);
  }

  /** sound off / tab hidden / chat open */
  out(v: number, s: number) {
    this.outGain = v;
    fade(this.master.gain, v, s);
  }

  async suspend() {
    this.out(0, 0.5);
    await new Promise((r) => setTimeout(r, 560));
    if (this.outGain === 0 && this.h.ctx.state === 'running') await this.h.ctx.suspend();
  }

  async resume(s = 1.5) {
    if (this.h.ctx.state !== 'running') await this.h.ctx.resume();
    this.out(1, s);
  }

  snapshot() {
    const g = Object.fromEntries(Object.entries(this.gains).map(([k, v]) => [k, +v.gain.value.toFixed(3)]));
    return {
      ctx: this.h.ctx.state,
      transport: Tone.getTransport().state,
      kickLoop: this.kickLoop.state,
      scene: this.sceneId,
      bed: this.bedName,
      level: this.level,
      chord: this.chord,
      master: +this.master.gain.value.toFixed(3),
      bedBus: +this.bedBus.gain.value.toFixed(3),
      layers: g,
      droneHz: Math.round(this.droneF),
      meterDb: +(this.meter.getValue() as number).toFixed(1),
      verbReady: this.verbReady,
      fired: { ...this.fired },
    };
  }

  /* ---------- events ---------- */

  private listen() {
    const { bus } = this.h;
    this.off.push(
      bus.on('scene:enter', (e) => this.enterScene(e.scene, e.cue, e.dir, false)),
      bus.on('progress', (e) => this.onProgress(e.p, e.scene)),
      bus.on('cut', (e) => this.onCut(e)),
      bus.on('radial', (e) => {
        if (e.phase === 'start' && e.dir === 1 && !this.h.reduced) this.doSwish(true);
      }),
      bus.on('text', (e) => {
        if (e.dir !== 1 || this.h.reduced || this.bed !== 'warm-pad' || e.scene !== this.sceneId) return;
        // scene 10: each landed word adds the next note of the motif
        const idx = parseInt(e.frame.split('.')[1] ?? '1', 10) - 1;
        if (idx >= 0 && idx < MOTIF.length && idx >= this.motifStep) {
          this.motifStep = idx + 1;
          this.lead.triggerAttackRelease(MOTIF[idx], idx === 3 ? '2n' : '4n', Tone.now(), 0.55);
          this.mark('motif-note');
        }
      }),
    );
  }

  private cueOf(id: string): Record<string, unknown> | undefined {
    try {
      return this.h.scene(id).def.cue;
    } catch {
      return undefined;
    }
  }

  private enterScene(id: string, cue: Record<string, unknown> | undefined, dir: 1 | -1, initial: boolean) {
    const fb = BY_SCENE[id];
    let name = typeof cue?.bed === 'string' ? (cue.bed as string) : fb?.[0] ?? '';
    if (!BEDS[name]) name = fb?.[0] ?? this.bedName;
    const level = typeof cue?.level === 'number' ? (cue.level as number) : fb?.[1] ?? this.level;
    const bed = BEDS[name];
    this.sceneId = id;
    if (!bed) return;
    const prev = this.bedName;
    this.bedName = this.bed = name;
    this.level = level;
    this.closed = false;
    if (this.pianoTimer !== null) clearTimeout(this.pianoTimer);
    this.pianoTimer = null;
    if (name !== 'warm-pad') this.motifStep = 0;

    const xf = initial ? 0.01 : 2.2;
    const setLayers = (s: number) => {
      for (const k of Object.keys(this.gains) as Layer[]) fade(this.gains[k].gain, bed.layers[k] ?? 0, s);
    };
    const busTo = (s: number) => {
      const g = Tone.dbToGain(level + MAKEUP);
      fade(this.bedBus.gain, g, s);
      fade(this.accBus.gain, g, Math.min(s, 0.3));
    };

    // the montage pulse runs only inside its chapter
    const T = Tone.getTransport();
    if (bed.layers.kick) {
      if (this.kickLoop.state !== 'started') this.kickLoop.start(T.nextSubdivision('4n'));
    } else if (this.kickLoop.state === 'started') this.kickLoop.stop(Tone.now() + 1.2);

    if (bed.piano) {
      // chapter 3: everything stops; 1.2 s of silence; then the chord
      const silence = typeof cue?.silenceMs === 'number' ? (cue.silenceMs as number) : 1200;
      setLayers(0.25);
      fade(this.bedBus.gain, 0, 0.25);
      this.padChord(null);
      this.pianoTimer = window.setTimeout(() => {
        this.pianoTimer = null;
        if (this.bed !== name) return;
        busTo(0.05);
        this.mark('piano');
        this.piano.triggerAttackRelease(['D3', 'A3', 'D4', 'F#4', 'E5'], 5.5, Tone.now(), 0.5);
      }, initial ? 400 : 250 + silence);
      return;
    }
    setLayers(xf);
    busTo(xf);
    this.padChord(bed.chord ?? null);
    if (bed.warm) this.padLp.frequency.rampTo(bed.warm, xf);
    if (bed.motif === 'once' && dir === 1 && !initial && !this.h.reduced && prev !== name) {
      const t = Tone.now() + 1.6;
      this.mark('motif');
      MOTIF.forEach((n, i) => this.lead.triggerAttackRelease(n, i === 3 ? '2n' : '4n', t + i * 0.65, 0.4));
    }
  }

  private padChord(c: Chord | null) {
    if (c === this.chord) return;
    this.pad.releaseAll(Tone.now());
    this.chord = c;
    if (c) this.pad.triggerAttack(CHORDS[c], Tone.now() + 0.05, 0.5);
  }

  /** the bed responds to scroll in both directions */
  private onProgress(p: number, scene: string) {
    let t = 0;
    try {
      const r = this.h.scene(scene);
      t = Math.min(1, Math.max(0, (p - r.start) / Math.max(1, r.end - r.start)));
    } catch {
      return;
    }
    if (this.bed === 'drone-D') {
      const closing = scene === '12';
      // 01: the filter opens with the scroll; 12: it closes back to the opening drone
      const f = closing ? 1100 * Math.pow(140 / 1100, t) : 140 * Math.pow(1200 / 140, t);
      if (Math.abs(f - this.droneF) > 4) {
        this.droneF = f;
        this.droneLp.frequency.rampTo(f, 0.12);
      }
      if (closing && !this.closed) fade(this.bedBus.gain, Tone.dbToGain(this.level + MAKEUP) * (1 - 0.6 * t), 0.15);
    } else if (this.bed === 'pulse-92') {
      // the montage climbs gradually: −18 → −14 dB
      fade(this.bedBus.gain, Tone.dbToGain(this.level + 4 * t + MAKEUP), 0.15);
      fade(this.accBus.gain, Tone.dbToGain(this.level + 4 * t + MAKEUP), 0.15);
    }
  }

  private onCut(e: EngineEvents['cut']) {
    const accent = typeof e.cue?.accent === 'string' ? (e.cue.accent as string) : null;
    // the last click: then everything fades to −∞
    if (e.frame === '12.3' && e.dir === 1) {
      if (!this.h.reduced) this.click(0.9);
      this.closed = true;
      fade(this.bedBus.gain, 0, 4);
      return;
    }
    if (e.dir !== 1 || e.reduced || this.h.reduced || e.kind === 'none') return;
    const now = performance.now();
    if (now - this.lastAccent < 70) return;
    this.lastAccent = now;
    const v = e.skipped > 0 ? 0.5 : 1;
    if (accent && !['none', 'cta', 'click', 'lens-close'].includes(accent)) this.mark(accent);
    switch (accent) {
      case 'chain':
        return this.chain.triggerAttackRelease(320, '32n', Tone.now(), 0.7 * v);
      case 'drum':
        return this.drum.triggerAttackRelease('G2', '16n', Tone.now(), 0.7 * v);
      case 'knife':
        return this.knife.triggerAttackRelease(0.05, Tone.now(), 0.8 * v);
      case 'peak':
        return this.drum.triggerAttackRelease('D2', '8n', Tone.now() + 0.15, 0.9 * v);
      case 'swap':
        return this.drum.triggerAttackRelease('D3', '32n', Tone.now(), 0.25 * v);
      case 'lens-close':
        return this.doSwish(false);
      case 'click':
        return this.click(0.8);
      default:
        break;
    }
    // the soft glass when the laughter appears (10·2, «כולם»: the guests smiling round the table)
    if (e.frame === '10.2') {
      const t = Tone.now();
      this.mark('glass');
      this.glass.triggerAttackRelease('E6', 2.4, t, 0.5);
      this.glass.triggerAttackRelease('B6', 2, t + 0.012, 0.25);
    }
  }

  private click(v: number) {
    this.mark('click');
    const t = Tone.now();
    this.clickLow.triggerAttackRelease('D1', '16n', t, v);
    this.clickTick.triggerAttackRelease(0.01, t, v * 0.6);
  }

  /** bandpass-filtered noise sweep; `open` rises (radial zoom in), else falls (the lens closing) */
  private doSwish(open: boolean) {
    this.mark(open ? 'swish' : 'swish-close');
    const t = Tone.now();
    const f = this.swishBp.frequency;
    f.cancelScheduledValues(t);
    f.setValueAtTime(open ? 300 : 2800, t);
    f.exponentialRampToValueAtTime(open ? 3200 : 500, t + 0.2);
    f.exponentialRampToValueAtTime(open ? 700 : 180, t + 0.45);
    this.swish.triggerAttackRelease(0.2, t, open ? 0.8 : 0.6);
  }

  dispose() {
    this.off.forEach((f) => f());
    if (this.pianoTimer !== null) clearTimeout(this.pianoTimer);
    Tone.getTransport().stop();
  }
}

export function createSound(h: SoundHost) {
  return new SoundEngine(h);
}
