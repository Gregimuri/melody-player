import { WorkletSynthesizer } from "spessasynth_lib";
import { assetUrl } from "./asset-url.js";
import { beatsToSeconds, secondsToBeats } from "./lilypond.js";
import { panForFamily, resolveInstrument } from "./instruments.js";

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
    this.events = [];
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
      };
    });
    this.events = [];
    for (const part of this.parts) {
      for (const note of part.notes) {
        const start = beatsToSeconds(note.beat, score.tempoMap);
        const end = beatsToSeconds(note.beat + note.duration, score.tempoMap);
        this.events.push({
          part: part.index,
          start,
          end: Math.max(end, start + 0.05),
          midi: note.midi,
          velocity: note.velocity,
        });
      }
    }
    this.events.sort((a, b) => a.start - b.start || a.part - b.part);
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
      if (!(part.voice.drums || part.drums)) this.synth.programChange(part.channel, part.voice.program);
      this.synth.controllerChange(part.channel, 10, part.pan);
      this.synth.controllerChange(part.channel, 7, 100);
      this.synth.controllerChange(part.channel, 91, part.voice.family === "percussion" ? 48 : 78);
    }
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
      this.playing = true;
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
    const bar = Math.floor(beat / 4) + 1;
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
        drums: Boolean(part.voice.drums || part.drums),
        notes: part.noteCount,
        mute: part.mute,
        solo: part.solo,
        channel: part.channel,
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
    while (this.cursor < this.events.length && this.events[this.cursor].start <= horizon) {
      const event = this.events[this.cursor];
      this.cursor += 1;
      if (event.end <= now || !this.audible(event.part)) continue;
      const part = this.parts[event.part];
      const delayMs = Math.max(0, ((event.start - now) / this.rate) * 1000);
      const holdMs = Math.max(40, ((event.end - Math.max(event.start, now)) / this.rate) * 1000);
      const on = setTimeout(() => {
        if (!this.playing || !this.audible(event.part)) return;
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
