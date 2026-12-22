import { WorkletSynthesizer } from "spessasynth_lib";
import { assetUrl } from "./asset-url.js";
import { beatsToSeconds, secondsToBeats } from "./lilypond.js";
import { panForFamily, resolveInstrument, techniquePatch } from "./instruments.js";

const LOOKAHEAD = 0.18;

export class OrchestraPlayer {
  constructor() {
    this.context = null;
    this.synth = null;
    this.analyser = null;
    this.score = null;
    this.parts = [];
    this.playing = false;
    this.rate = 1;
    this.volume = 0.85;
    this.position = 0;
    this.originContextTime = 0;
    this.originScoreTime = 0;
    this.timer = 0;
    this.scheduled = [];
    this.cursor = 0;
    this.controlCursor = 0;
    this.events = [];
    this.controls = [];
    this.ready = false;
    this.status = "Загрузка оркестровых тембров…";
  }

  async init() {
    this.context = new AudioContext();
    await this.context.audioWorklet.addModule(assetUrl("spessasynth_processor.min.js"));
    this.synth = new WorkletSynthesizer(this.context);
    const bank = await fetch(assetUrl("soundfonts/GeneralUser.sf2")).then((response) => {
      if (!response.ok) throw new Error("Не удалось загрузить тембры оркестра");
      return response.arrayBuffer();
    });
    await this.synth.soundBankManager.addSoundBank(bank, "orchestra");
    await this.synth.isReady;
    this.synth.setSystemParameter("voiceCap", 256);
    this.synth.setSystemParameter("reverbGain", 0.72);
    this.analyser = this.context.createAnalyser();
    this.analyser.fftSize = 2048;
    this.synth.connect(this.analyser);
    this.analyser.connect(this.context.destination);
    this.ready = true;
    this.status = "Оркестр готов";
    this.applyVolume();
  }

  async loadScore(score, title) {
    this.stop();
    this.score = score;
    this.score.title = title || score.title;
    const familyCounts = {};
    this.parts = score.parts.map((part, index) => {
      const voice = resolveInstrument(part.name, {
        drums: part.drums,
        program: part.program ?? null,
        instrument: part.instrument || null,
      });
      if (part.midiInstrument) {
        const named = resolveInstrument(part.midiInstrument, { drums: part.drums });
        if (named.family !== "unknown") Object.assign(voice, named, { label: part.name });
      }
      familyCounts[voice.family] = (familyCounts[voice.family] || 0) + 1;
      return {
        ...part,
        index,
        voice,
        channel: index,
        mute: false,
        solo: false,
        pan: panForFamily(voice.family, familyCounts[voice.family]),
        balance: part.balance ?? voice.balance ?? 100,
      };
    });
    this.events = [];
    this.controls = [];
    for (const part of this.parts) {
      this.controls.push(...buildPartControls(part, score));
      for (const note of part.notes) {
        for (const played of realizeNote(note, part, score)) this.events.push(played);
      }
    }
    this.events.sort((a, b) => a.start - b.start || a.part - b.part);
    this.controls.sort((a, b) => a.time - b.time || a.part - b.part);
    this.position = 0;
    await this.configureChannels();
  }

  async configureChannels() {
    if (!this.synth || !this.parts.length) return;
    await this.ensureChannels(this.parts.length);
    for (const part of this.parts) {
      const channel = this.synth.midiChannels[part.channel];
      if (!channel) continue;
      channel.setDrums(Boolean(part.voice.drums || part.drums));
      this.applyPatch(part, part.voice);
      this.synth.controllerChange(part.channel, 10, part.pan);
      this.synth.controllerChange(part.channel, 7, clampMidi(part.balance));
      this.synth.controllerChange(part.channel, 11, 110);
      this.synth.controllerChange(part.channel, 74, clampMidi(part.voice.brightness ?? 80));
      this.synth.controllerChange(part.channel, 91, part.voice.family === "percussion" ? 48 : 78);
    }
  }

  applyPatch(part, voice) {
    if (!this.synth || voice.drums || part.drums) return;
    this.synth.controllerChange(part.channel, 0, voice.bank || 0);
    this.synth.controllerChange(part.channel, 32, 0);
    this.synth.programChange(part.channel, voice.program);
    this.synth.controllerChange(part.channel, 74, clampMidi(voice.brightness ?? 80));
  }

  async ensureChannels(count) {
    const started = performance.now();
    while (this.synth.midiChannels.length < count && performance.now() - started < 2000) {
      const before = this.synth.midiChannels.length;
      this.synth.addNewChannel();
      const waitUntil = performance.now() + 400;
      while (this.synth.midiChannels.length <= before && performance.now() < waitUntil) {
        await new Promise((resolve) => setTimeout(resolve, 15));
      }
    }
    if (this.synth.midiChannels.length < count) {
      throw new Error("Синтезатор не открыл каналы для всех партий");
    }
  }

  async play() {
    if (!this.ready || !this.score) return;
    await this.context.resume();
    await this.configureChannels();
    if (this.position >= this.duration() - 0.05) this.position = 0;
    this.playing = true;
    this.originContextTime = this.context.currentTime;
    this.originScoreTime = this.position;
    this.cursor = this.firstEventIndex(this.position);
    this.controlCursor = this.firstControlIndex(this.position);
    this.applyControlsAt(this.position);
    this.arm();
  }

  pause() {
    if (!this.playing) return;
    this.position = this.currentTime();
    this.playing = false;
    this.silence();
  }

  stop() {
    this.playing = false;
    this.position = 0;
    this.silence();
  }

  seek(seconds) {
    const next = Math.max(0, Math.min(this.duration(), seconds));
    const wasPlaying = this.playing;
    this.silence();
    this.position = next;
    if (wasPlaying) {
      this.playing = true;
      this.originContextTime = this.context.currentTime;
      this.originScoreTime = this.position;
      this.cursor = this.firstEventIndex(this.position);
      this.controlCursor = this.firstControlIndex(this.position);
      this.applyControlsAt(this.position);
      this.arm();
    }
  }

  setRate(rate) {
    const now = this.currentTime();
    this.rate = rate;
    if (this.playing) {
      this.silence();
      this.position = now;
      this.originContextTime = this.context.currentTime;
      this.originScoreTime = now;
      this.cursor = this.firstEventIndex(now);
      this.controlCursor = this.firstControlIndex(now);
      this.playing = true;
      this.applyControlsAt(now);
      this.arm();
    } else {
      this.position = now;
    }
  }

  setVolume(volume) {
    this.volume = volume;
    this.applyVolume();
  }

  setMute(index, mute) {
    if (!this.parts[index]) return;
    this.parts[index].mute = mute;
    if (!this.audible(index)) this.synth?.controllerChange(this.parts[index].channel, 123, 0);
  }

  setSolo(index, solo) {
    if (!this.parts[index]) return;
    this.parts[index].solo = solo;
    for (const part of this.parts) {
      if (!this.audible(part.index)) this.synth?.controllerChange(part.channel, 123, 0);
    }
  }

  duration() {
    if (!this.score) return 0;
    return beatsToSeconds(this.score.durationBeats, this.score.tempoMap);
  }

  currentTime() {
    if (!this.playing || !this.context) return this.position;
    const elapsed = (this.context.currentTime - this.originContextTime) * this.rate;
    return Math.min(this.duration(), this.originScoreTime + elapsed);
  }

  currentBeat() {
    if (!this.score) return 0;
    return secondsToBeats(this.currentTime(), this.score.tempoMap);
  }

  currentSection() {
    if (!this.score) return "";
    const beat = this.currentBeat();
    const bar = barAtBeat(beat, this.score);
    const section = (this.score.sections || []).find((item) => bar >= item.startBar && bar <= item.endBar);
    if (section) return `Такты ${section.startBar}–${section.endBar}: ${section.label}`;
    let label = this.score.tempoMap[0]?.label || "";
    for (const point of this.score.tempoMap) {
      if (point.beat <= beat + 1e-6 && point.label) label = point.label;
    }
    return label;
  }

  rms() {
    if (!this.analyser) return 0;
    const data = new Float32Array(this.analyser.fftSize);
    this.analyser.getFloatTimeDomainData(data);
    let sum = 0;
    for (const sample of data) sum += sample * sample;
    return Math.sqrt(sum / data.length);
  }

  soundingParts() {
    const now = this.currentTime();
    const active = new Set();
    for (const event of this.events) {
      if (event.start > now) break;
      if (event.end >= now && this.audible(event.part)) active.add(event.part);
    }
    return [...active];
  }

  snapshot() {
    return {
      ready: this.ready,
      playing: this.playing,
      currentTime: this.currentTime(),
      duration: this.duration(),
      rms: this.rms(),
      section: this.currentSection(),
      title: this.score?.title || "",
      format: this.score?.format || "",
      voiceCount: this.synth?.voiceCount || 0,
      parts: this.parts.map((part) => ({
        name: part.name,
        section: part.section,
        instrument: part.voice.ru,
        program: part.voice.program,
        bank: part.voice.bank || 0,
        drums: Boolean(part.voice.drums || part.drums),
        notes: part.noteCount,
        mute: part.mute,
        solo: part.solo,
        channel: part.channel,
        sampleNote: part.voice.sampleNote || "",
      })),
      sounding: this.soundingParts().map((index) => this.parts[index]?.name),
    };
  }

  audible(index) {
    const part = this.parts[index];
    if (!part || part.mute) return false;
    const anySolo = this.parts.some((item) => item.solo);
    return !anySolo || part.solo;
  }

  applyVolume() {
    if (!this.synth) return;
    this.synth.setSystemParameter("gain", this.volume);
  }

  firstEventIndex(time) {
    let index = 0;
    while (index < this.events.length && this.events[index].start < time - 0.001) index += 1;
    return index;
  }

  firstControlIndex(time) {
    let index = 0;
    while (index < this.controls.length && this.controls[index].time < time - 0.001) index += 1;
    return index;
  }

  applyControlsAt(time) {
    if (!this.synth) return;
    const latest = new Map();
    for (const control of this.controls) {
      if (control.time > time + 0.001) break;
      latest.set(`${control.part}:${control.controller}`, control);
    }
    for (const control of latest.values()) {
      const part = this.parts[control.part];
      if (!part) continue;
      this.synth.controllerChange(part.channel, control.controller, control.value);
    }
  }

  arm() {
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 25);
    this.tick();
  }

  tick() {
    if (!this.playing) return;
    const now = this.currentTime();
    if (now >= this.duration()) {
      this.position = this.duration();
      this.playing = false;
      this.silence();
      return;
    }
    const horizon = now + LOOKAHEAD * this.rate;
    while (this.controlCursor < this.controls.length && this.controls[this.controlCursor].time <= horizon) {
      const control = this.controls[this.controlCursor];
      this.controlCursor += 1;
      if (!this.audible(control.part)) continue;
      const part = this.parts[control.part];
      const delayMs = Math.max(0, ((control.time - now) / this.rate) * 1000);
      const id = setTimeout(() => {
        if (!this.playing || !this.audible(control.part)) return;
        this.synth.controllerChange(part.channel, control.controller, control.value);
      }, delayMs);
      this.scheduled.push(id);
    }
    while (this.cursor < this.events.length && this.events[this.cursor].start <= horizon) {
      const event = this.events[this.cursor];
      this.cursor += 1;
      if (event.end <= now || !this.audible(event.part)) continue;
      const part = this.parts[event.part];
      const delayMs = Math.max(0, ((event.start - now) / this.rate) * 1000);
      const holdMs = Math.max(40, ((event.end - Math.max(event.start, now)) / this.rate) * 1000);
      const on = setTimeout(() => {
        if (!this.playing || !this.audible(event.part)) return;
        this.applyPatch(part, event.patch || part.voice);
        this.synth.noteOn(part.channel, event.midi, event.velocity);
        const off = setTimeout(() => this.synth.noteOff(part.channel, event.midi), holdMs);
        this.scheduled.push(off);
      }, delayMs);
      this.scheduled.push(on);
    }
  }

  silence() {
    clearInterval(this.timer);
    this.timer = 0;
    for (const id of this.scheduled) clearTimeout(id);
    this.scheduled = [];
    this.synth?.stopAll(true);
  }
}

function realizeNote(note, part, score) {
  const start = beatsToSeconds(note.beat, score.tempoMap);
  const writtenEnd = beatsToSeconds(note.beat + note.duration, score.tempoMap);
  const articulations = note.articulations || [];
  let velocity = note.velocity ?? 84;
  if (articulations.includes("accent")) velocity += 16;
  if (articulations.includes("marcato")) velocity += 22;
  velocity = clampMidi(velocity);

  const measuredTremolo = Boolean(note.tremolo);
  const technique = note.technique || (measuredTremolo ? "tremolo" : "arco");
  // Measured tremolo is repeated notes; unmeasured string tremolo uses the tremolo-strings preset.
  const patch = techniquePatch(part.voice, measuredTremolo && part.voice.family === "strings" ? "arco" : technique);
  const useStringTremolo = technique === "tremolo" && part.voice.family === "strings" && !measuredTremolo;

  if (measuredTremolo && !useStringTremolo) {
    return expandTremolo(note, part, score, velocity, patch);
  }

  let hold = Math.max(0.05, writtenEnd - start);
  if (articulations.includes("staccatissimo")) hold *= 0.28;
  else if (articulations.includes("staccato")) hold *= 0.48;
  else if (articulations.includes("marcato")) hold *= 0.72;
  else if (articulations.includes("tenuto") || articulations.includes("legato")) hold *= 0.98;
  if (technique === "pizzicato") hold = Math.min(hold, 0.45);

  return [{
    part: part.index,
    start,
    end: start + hold,
    midi: note.midi,
    velocity,
    patch: patch === part.voice ? null : patch,
  }];
}

function expandTremolo(note, part, score, velocity, patch) {
  const rate = note.tremolo || 16;
  const step = 4 / rate;
  const events = [];
  let beat = note.beat;
  const endBeat = note.beat + note.duration;
  while (beat < endBeat - 1e-6) {
    const next = Math.min(endBeat, beat + step);
    const start = beatsToSeconds(beat, score.tempoMap);
    const end = beatsToSeconds(next, score.tempoMap);
    events.push({
      part: part.index,
      start,
      end: Math.max(start + 0.03, start + (end - start) * 0.82),
      midi: note.midi,
      velocity,
      patch: patch === part.voice ? null : patch,
    });
    beat = next;
  }
  return events;
}

function buildPartControls(part, score) {
  const controls = [];
  for (const item of part.controls || []) {
    if (item.type === "dynamic") {
      controls.push({
        part: part.index,
        time: beatsToSeconds(item.beat, score.tempoMap),
        controller: 11,
        value: clampMidi(Math.round(40 + item.value * 0.68)),
      });
    }
  }
  for (const hairpin of part.hairpins || []) {
    const start = beatsToSeconds(hairpin.startBeat, score.tempoMap);
    const end = beatsToSeconds(hairpin.endBeat, score.tempoMap);
    const steps = Math.max(4, Math.round((end - start) / 0.08));
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const dynamic = hairpin.from + (hairpin.to - hairpin.from) * t;
      controls.push({
        part: part.index,
        time: start + (end - start) * t,
        controller: 11,
        value: clampMidi(Math.round(40 + dynamic * 0.68)),
      });
    }
  }
  return controls;
}

function barAtBeat(beat, score) {
  if (score.barStarts?.length) {
    let bar = 1;
    for (let i = 1; i < score.barStarts.length; i += 1) {
      if (score.barStarts[i] <= beat + 1e-6) bar = i + 1;
      else break;
    }
    return bar;
  }
  return Math.floor(beat / 4) + 1;
}

function clampMidi(value) {
  return Math.max(1, Math.min(127, Math.round(value)));
}
