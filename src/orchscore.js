/**
 * OrchScore 1 — явный текстовый формат оркестровой партитуры.
 * Каждая строка либо заголовок, либо событие партии. Ошибки содержат номер строки.
 */

import { beatsToSeconds } from "./lilypond.js";
import { INSTRUMENT_IDS } from "./instruments.js";

const DYNAMICS = {
  pppp: 28, ppp: 36, pp: 48, p: 60, mp: 72, mf: 84,
  f: 98, ff: 112, fff: 122, ffff: 127,
};

const ARTICULATIONS = new Set([
  "staccato", "staccatissimo", "tenuto", "accent", "marcato", "legato",
]);

const TECHNIQUES = new Set(["arco", "pizzicato", "tremolo", "mute", "open"]);

const DRUMS = {
  kick: 36, bassdrum: 36, snare: 38, sidestick: 37, hihat: 42,
  openhat: 46, pedalhat: 44, crash: 49, ride: 51, tom: 45,
  hightom: 50, lowtom: 41, tambourine: 54,
};

const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export class OrchScoreError extends Error {
  constructor(message, line) {
    super(line ? `${message} (строка ${line})` : message);
    this.name = "OrchScoreError";
    this.line = line;
  }
}

export function looksLikeOrchScore(text, filename = "") {
  if (/\.orch$/i.test(filename)) return true;
  return /^\s*orchscore\b/im.test(String(text || "").replace(/^\uFEFF/, ""));
}

export function parseOrchScore(source) {
  const lines = String(source || "").replace(/^\uFEFF/, "").split(/\r?\n/);
  if (!lines.length || !/^orchscore\s+1\s*$/.test(stripComment(lines[0] || "").trim()) && !findMagic(lines)) {
    throw new OrchScoreError("Файл должен начинаться со строки «orchscore 1»", 1);
  }

  const header = {
    title: "",
    meter: null,
    key: "",
    tempos: [],
    sections: [],
  };
  const parts = [];
  let current = null;
  let seenMagic = false;
  let lineNo = 0;

  for (const raw of lines) {
    lineNo += 1;
    const text = stripComment(raw).trim();
    if (!text) continue;
    const tokens = splitTokens(text);
    const head = tokens[0];

    if (!seenMagic) {
      if (head !== "orchscore" || tokens[1] !== "1" || tokens.length !== 2) {
        throw new OrchScoreError("Первая значащая строка должна быть «orchscore 1»", lineNo);
      }
      seenMagic = true;
      continue;
    }

    if (head === "part") {
      if (current) finishPart(current, header);
      current = startPart(tokens, lineNo, parts);
      parts.push(current);
      continue;
    }

    if (!current) {
      readHeader(header, tokens, lineNo);
      continue;
    }

    readPartLine(current, tokens, text, lineNo, header);
  }

  if (!seenMagic) throw new OrchScoreError("Файл должен начинаться со строки «orchscore 1»", 1);
  if (current) finishPart(current, header);
  if (!header.title) throw new OrchScoreError("Нет строки title");
  if (!header.meter) throw new OrchScoreError("Нет строки meter");
  if (!header.tempos.length) throw new OrchScoreError("Нет ни одной строки tempo");
  if (!parts.length) throw new OrchScoreError("В партитуре нет ни одной партии");

  return buildScore(header, parts);
}

function findMagic(lines) {
  for (const raw of lines) {
    const text = stripComment(raw).trim();
    if (!text) continue;
    return /^orchscore\s+1$/.test(text);
  }
  return false;
}

function stripComment(line) {
  const hash = line.indexOf("#");
  return hash >= 0 ? line.slice(0, hash) : line;
}

function splitTokens(text) {
  return text.split(/\s+/).filter(Boolean);
}

function readHeader(header, tokens, line) {
  const key = tokens[0];
  if (key === "title") {
    header.title = tokens.slice(1).join(" ");
    if (!header.title) throw new OrchScoreError("После title нужно название", line);
    return;
  }
  if (key === "meter") {
    header.meter = parseMeter(tokens[1], line);
    if (tokens.length !== 2) throw new OrchScoreError("Строка meter выглядит как «meter 4/4»", line);
    return;
  }
  if (key === "key") {
    header.key = tokens.slice(1).join(" ");
    if (!header.key) throw new OrchScoreError("После key нужна тональность", line);
    return;
  }
  if (key === "tempo") {
    header.tempos.push(parseTempo(tokens, line, header.meter));
    return;
  }
  if (key === "section") {
    header.sections.push(parseSection(tokens, line));
    return;
  }
  throw new OrchScoreError(`Неизвестная строка заголовка «${key}»`, line);
}

function startPart(tokens, line, parts) {
  if (tokens.length !== 2 || !/^[A-Za-z][A-Za-z0-9_-]*$/.test(tokens[1])) {
    throw new OrchScoreError("Строка партии выглядит как «part fl1»", line);
  }
  if (parts.some((part) => part.id === tokens[1])) {
    throw new OrchScoreError(`Партия «${tokens[1]}» уже объявлена`, line);
  }
  return {
    id: tokens[1],
    line,
    name: "",
    instrument: "",
    balance: null,
    pitch: "concert",
    transpose: 0,
    sawTranspose: false,
    bars: [],
    currentBar: null,
    openHairpin: null,
    hairpins: [],
    dynamic: 84,
    technique: "arco",
  };
}

function readPartLine(part, tokens, text, line, header) {
  const key = tokens[0];
  if (key === "name") {
    part.name = tokens.slice(1).join(" ");
    if (!part.name) throw new OrchScoreError("После name нужно имя партии", line);
    return;
  }
  if (key === "instrument") {
    if (tokens.length !== 2) throw new OrchScoreError("Строка instrument выглядит как «instrument flute»", line);
    if (!INSTRUMENT_IDS.includes(tokens[1])) {
      throw new OrchScoreError(`Неизвестный инструмент «${tokens[1]}»`, line);
    }
    part.instrument = tokens[1];
    return;
  }
  if (key === "balance") {
    const value = Number(tokens[1]);
    if (tokens.length !== 2 || !Number.isInteger(value) || value < 0 || value > 127) {
      throw new OrchScoreError("balance — целое число от 0 до 127", line);
    }
    part.balance = value;
    return;
  }
  if (key === "pitch") {
    if (tokens.length !== 2 || (tokens[1] !== "concert" && tokens[1] !== "written")) {
      throw new OrchScoreError("pitch может быть concert или written", line);
    }
    part.pitch = tokens[1];
    return;
  }
  if (key === "transpose") {
    const value = Number(tokens[1]);
    if (tokens.length !== 2 || !Number.isInteger(value) || value < -48 || value > 48) {
      throw new OrchScoreError("transpose — целое число полутонов от -48 до 48", line);
    }
    part.transpose = value;
    part.sawTranspose = true;
    return;
  }
  if (key === "bar") {
    closeBar(part, header);
    const number = Number(tokens[1]);
    if (tokens.length !== 2 || !Number.isInteger(number) || number < 1) {
      throw new OrchScoreError("Строка такта выглядит как «bar 1»", line);
    }
    if (!part.name) throw new OrchScoreError(`У партии ${part.id} нет строки name`, line);
    if (!part.instrument) throw new OrchScoreError(`У партии ${part.id} нет строки instrument`, line);
    const expected = part.bars.length + 1;
    if (number !== expected) {
      throw new OrchScoreError(`Ожидался такт ${expected}, указан ${number}`, line);
    }
    part.currentBar = { number, line, meter: header.meter, events: [], filled: 0 };
    return;
  }
  if (!part.currentBar) {
    throw new OrchScoreError("Музыка партии начинается со строки bar", line);
  }
  if (key === "meter") {
    if (part.currentBar.events.length) {
      throw new OrchScoreError("Смена meter внутри такта не допускается", line);
    }
    part.currentBar.meter = parseMeter(tokens[1], line);
    if (tokens.length !== 2) throw new OrchScoreError("Строка meter выглядит как «meter 3/4»", line);
    return;
  }
  if (key === "dyn") {
    if (tokens.length !== 2 || DYNAMICS[tokens[1]] == null) {
      throw new OrchScoreError("dyn принимает pppp, ppp, pp, p, mp, mf, f, ff, fff или ffff", line);
    }
    part.dynamic = DYNAMICS[tokens[1]];
    part.currentBar.events.push({ kind: "dyn", value: part.dynamic, name: tokens[1], line });
    return;
  }
  if (key === "hairpin") {
    startHairpin(part, tokens, line);
    return;
  }
  if (key === "technique") {
    if (tokens.length !== 2 || !TECHNIQUES.has(tokens[1])) {
      throw new OrchScoreError("technique: arco, pizzicato, tremolo, mute или open", line);
    }
    part.technique = tokens[1];
    part.currentBar.events.push({ kind: "technique", value: tokens[1], line });
    return;
  }
  if (key === "rest") {
    const duration = parseDuration(tokens[1], line);
    if (tokens.length !== 2) throw new OrchScoreError("Пауза выглядит как «rest 1/4»", line);
    addFilled(part, duration, line);
    part.currentBar.events.push({ kind: "rest", duration, line });
    return;
  }
  if (key === "chord") {
    part.currentBar.events.push(parseChordHeader(tokens, line, part));
    return;
  }
  if (key === "end") {
    const chord = part.currentBar.events[part.currentBar.events.length - 1];
    if (!chord || chord.kind !== "chord-open") {
      throw new OrchScoreError("end закрывает только аккорд", line);
    }
    if (tokens.length !== 1) throw new OrchScoreError("Строка закрытия аккорда — просто end", line);
    if (!chord.pitches.length) throw new OrchScoreError("В аккорде нет высот", line);
    chord.kind = "chord";
    return;
  }
  if (part.currentBar.events.length && part.currentBar.events[part.currentBar.events.length - 1].kind === "chord-open") {
    const chord = part.currentBar.events[part.currentBar.events.length - 1];
    if (tokens.length !== 1) throw new OrchScoreError("Внутри аккорда пишется одна высота на строку", line);
    chord.pitches.push(parsePitch(tokens[0], line, part));
    return;
  }
  if (tokens.length === 1 && tokens[0] === "tie") {
    attachTie(part, line);
    return;
  }
  if (part.instrument === "percussion") {
    const drum = parseDrum(tokens, line);
    addFilled(part, drum.duration, line);
    part.currentBar.events.push(drum);
    return;
  }
  const note = parseNote(tokens, line, part);
  addFilled(part, note.duration, line);
  part.currentBar.events.push(note);
}

function parseChordHeader(tokens, line, part) {
  if (part.instrument === "percussion") {
    throw new OrchScoreError("В партии percussion аккорды не используются", line);
  }
  const duration = parseDuration(tokens[1], line);
  const marks = readMarks(tokens.slice(2), line);
  addFilled(part, duration, line);
  return { kind: "chord-open", duration, marks, pitches: [], line };
}

function attachTie(part, line) {
  const events = part.currentBar.events;
  for (let index = events.length - 1; index >= 0; index -= 1) {
    const event = events[index];
    if (event.kind === "dyn" || event.kind === "technique" || event.kind === "hairpin-start") continue;
    if (event.kind === "note" || event.kind === "chord" || event.kind === "drum") {
      event.marks.tie = true;
      return;
    }
    break;
  }
  throw new OrchScoreError("tie ставится после ноты или аккорда, на той же строке или следующей: «C5 1/2 tie»", line);
}

function parseNote(tokens, line, part) {
  if (tokens.length < 2) {
    const mark = tokens[0];
    if (ARTICULATIONS.has(mark) || TECHNIQUES.has(mark) || /^tremolo(?::\d+)?$/.test(mark)) {
      throw new OrchScoreError(`Знак «${mark}» пишется на строке ноты, например «C5 1/4 ${mark}»`, line);
    }
    throw new OrchScoreError("Нота выглядит как «D5 1/4»", line);
  }
  const pitch = parsePitch(tokens[0], line, part);
  const duration = parseDuration(tokens[1], line);
  const marks = readMarks(tokens.slice(2), line);
  return { kind: "note", pitch, duration, marks, line };
}

function parseDrum(tokens, line) {
  if (tokens.length < 2 || DRUMS[tokens[0]] == null) {
    throw new OrchScoreError("Удар записывается как «kick 1/4» или другое известное имя", line);
  }
  const duration = parseDuration(tokens[1], line);
  const marks = readMarks(tokens.slice(2), line);
  return { kind: "drum", drum: DRUMS[tokens[0]], duration, marks, line };
}

function readMarks(tokens, line) {
  const marks = { articulations: [], technique: null, tremolo: null, tie: false };
  for (const token of tokens) {
    if (ARTICULATIONS.has(token)) {
      marks.articulations.push(token);
      continue;
    }
    if (TECHNIQUES.has(token)) {
      marks.technique = token;
      continue;
    }
    if (token === "tie") {
      marks.tie = true;
      continue;
    }
    const tremolo = /^tremolo(?::(\d+))?$/.exec(token);
    if (tremolo) {
      const rate = tremolo[1] ? Number(tremolo[1]) : 0;
      if (rate && ![8, 16, 32].includes(rate)) {
        throw new OrchScoreError("tremolo допускает 8, 16 или 32", line);
      }
      marks.tremolo = rate || 16;
      continue;
    }
    throw new OrchScoreError(`Неизвестный знак «${token}»`, line);
  }
  return marks;
}

function parsePitch(token, line, part) {
  const match = /^([A-G])(ss|bb|s|b)?(-?\d+)$/.exec(token);
  if (!match) throw new OrchScoreError(`Высота пишется как C4, Cs4, Db3 или Bbb2, получено «${token}»`, line);
  const letter = match[1];
  const acc = match[2] || "";
  const octave = Number(match[3]);
  let midi = 12 * (octave + 1) + STEP[letter];
  if (acc === "s") midi += 1;
  if (acc === "ss") midi += 2;
  if (acc === "b") midi -= 1;
  if (acc === "bb") midi -= 2;
  if (part.pitch === "written") midi += part.transpose;
  if (midi < 0 || midi > 127) throw new OrchScoreError(`Высота «${token}» выходит за пределы MIDI`, line);
  return { token, midi };
}

function parseDuration(token, line) {
  const match = /^(\d+)\/(\d+)$/.exec(token || "");
  if (!match) throw new OrchScoreError("Длительность пишется дробью целой ноты, например 1/4 или 3/8", line);
  const num = Number(match[1]);
  const den = Number(match[2]);
  if (!num || !den) throw new OrchScoreError("Длительность должна быть положительной дробью", line);
  return (4 * num) / den;
}

function parseMeter(token, line) {
  const match = /^(\d+)\/(\d+)$/.exec(token || "");
  if (!match) throw new OrchScoreError("Размер пишется как 4/4 или 6/8", line);
  const num = Number(match[1]);
  const den = Number(match[2]);
  if (num < 1 || ![1, 2, 4, 8, 16].includes(den)) {
    throw new OrchScoreError("В meter числитель от 1, знаменатель 1, 2, 4, 8 или 16", line);
  }
  return { num, den, quarters: (num * 4) / den };
}

function parseTempo(tokens, line, meter) {
  if (!meter) throw new OrchScoreError("Сначала укажите meter, затем tempo", line);
  if (tokens.length !== 4) throw new OrchScoreError("Темп выглядит как «tempo 1 1 72»", line);
  const bar = Number(tokens[1]);
  const beat = Number(tokens[2]);
  const bpm = Number(tokens[3]);
  if (!Number.isInteger(bar) || bar < 1) throw new OrchScoreError("В tempo номер такта — целое число от 1", line);
  if (!Number.isInteger(beat) || beat < 1 || beat > meter.num) {
    throw new OrchScoreError(`В tempo доля — целое число от 1 до ${meter.num}`, line);
  }
  if (!Number.isFinite(bpm) || bpm < 20 || bpm > 240) {
    throw new OrchScoreError("В tempo четвертной BPM — число от 20 до 240", line);
  }
  return { bar, beat, bpm, line };
}

function parseSection(tokens, line) {
  if (tokens.length < 4) throw new OrchScoreError("Раздел выглядит как «section 1 4 Пепел»", line);
  const startBar = Number(tokens[1]);
  const endBar = Number(tokens[2]);
  const label = tokens.slice(3).join(" ");
  if (!Number.isInteger(startBar) || !Number.isInteger(endBar) || startBar < 1 || endBar < startBar) {
    throw new OrchScoreError("В section нужны целые такты начала и конца", line);
  }
  return { startBar, endBar, label };
}

function startHairpin(part, tokens, line) {
  if (tokens.length !== 4 || (tokens[1] !== "crescendo" && tokens[1] !== "diminuendo") || tokens[2] !== "bars") {
    throw new OrchScoreError("Вилка выглядит как «hairpin crescendo bars 2»", line);
  }
  const bars = Number(tokens[3]);
  if (!Number.isInteger(bars) || bars < 1) throw new OrchScoreError("У hairpin число тактов от 1", line);
  if (part.openHairpin) throw new OrchScoreError("Предыдущая вилка ещё не закончилась", line);
  part.openHairpin = {
    kind: tokens[1],
    startBar: part.currentBar.number,
    startFilled: part.currentBar.filled,
    bars,
    from: part.dynamic,
    line,
  };
  part.currentBar.events.push({ kind: "hairpin-start", line });
}

function addFilled(part, duration, line) {
  const bar = part.currentBar;
  bar.filled += duration;
  if (bar.filled - bar.meter.quarters > 1e-6) {
    throw new OrchScoreError(`Такт ${bar.number} длиннее размера ${bar.meter.num}/${bar.meter.den}`, line);
  }
}

function closeBar(part, header) {
  const bar = part.currentBar;
  if (!bar) return;
  const open = bar.events.find((event) => event.kind === "chord-open");
  if (open) throw new OrchScoreError(`Аккорд в такте ${bar.number} не закрыт строкой end`, open.line);
  if (Math.abs(bar.filled - bar.meter.quarters) > 1e-6) {
    throw new OrchScoreError(
      `Такт ${bar.number} партии ${part.id} заполнен на ${formatBeats(bar.filled)} из ${formatBeats(bar.meter.quarters)} четвертей`,
      bar.line,
    );
  }
  if (part.openHairpin && bar.number >= part.openHairpin.startBar + part.openHairpin.bars - 1
    && bar.number === part.openHairpin.startBar + part.openHairpin.bars - 1) {
    part.hairpins.push({
      ...part.openHairpin,
      endBar: bar.number,
      to: part.dynamic,
    });
    part.openHairpin = null;
  }
  part.bars.push(bar);
  part.currentBar = null;
  void header;
}

function finishPart(part, header) {
  if (!part.name) throw new OrchScoreError(`У партии ${part.id} нет строки name`, part.line);
  if (!part.instrument) throw new OrchScoreError(`У партии ${part.id} нет строки instrument`, part.line);
  if (part.pitch === "written" && !part.sawTranspose) {
    throw new OrchScoreError(`У партии ${part.id} с pitch written нужна строка transpose`, part.line);
  }
  closeBar(part, header);
  if (!part.bars.length) throw new OrchScoreError(`Партия ${part.id} не содержит тактов`, part.line);
  if (part.openHairpin) {
    throw new OrchScoreError(`Вилка в партии ${part.id} выходит за последний такт`, part.openHairpin.line);
  }
}

function formatBeats(value) {
  return String(Math.round(value * 1000) / 1000);
}

function buildScore(header, rawParts) {
  const meter = header.meter;
  const maxBars = Math.max(...rawParts.map((part) => part.bars.length));
  const barStarts = [0];
  // Meter may change inside a part; use the first part that contains the bar, else the header meter.
  for (let bar = 1; bar <= maxBars; bar += 1) {
    const source = rawParts.find((part) => part.bars[bar - 1]) || rawParts[0];
    const barMeter = source.bars[bar - 1]?.meter || meter;
    barStarts[bar] = barStarts[bar - 1] + barMeter.quarters;
  }

  const tempoMap = header.tempos
    .map((tempo) => ({
      beat: barStarts[tempo.bar - 1] + (tempo.beat - 1) * (4 / meter.den),
      bpm: tempo.bpm,
      label: "",
    }))
    .sort((a, b) => a.beat - b.beat);
  if (!tempoMap.length || tempoMap[0].beat > 0) tempoMap.unshift({ beat: 0, bpm: tempoMap[0]?.bpm || 72, label: "" });

  const parts = rawParts.map((part, index) => renderPart(part, index, barStarts));
  const durationBeats = Math.max(...parts.map((part) => part.durationBeats), 0);
  return {
    format: "orchscore",
    title: header.title,
    key: header.key,
    parts,
    tempoMap,
    sections: header.sections,
    barStarts,
    durationBeats,
    durationSeconds: beatsToSeconds(durationBeats, tempoMap),
  };
}

function renderPart(part, index, barStarts) {
  const notes = [];
  const controls = [];
  let openTies = [];
  let technique = "arco";
  let dynamic = 84;

  for (const bar of part.bars) {
    let cursor = barStarts[bar.number - 1];
    for (const event of bar.events) {
      if (event.kind === "dyn") {
        dynamic = event.value;
        controls.push({ beat: cursor, type: "dynamic", value: dynamic });
        continue;
      }
      if (event.kind === "technique") {
        technique = event.value;
        continue;
      }
      if (event.kind === "rest") {
        cursor += event.duration;
        openTies = [];
        continue;
      }
      if (event.kind === "note" || event.kind === "drum") {
        const midi = event.kind === "drum" ? event.drum : event.pitch.midi;
        placeNote(notes, openTies, {
          beat: cursor,
          duration: event.duration,
          midi,
          velocity: dynamic,
          drum: event.kind === "drum",
          articulations: event.marks.articulations,
          technique: event.marks.technique || technique,
          tremolo: event.marks.tremolo || (technique === "tremolo" ? 16 : null),
          tie: event.marks.tie,
        });
        cursor += event.duration;
        continue;
      }
      if (event.kind === "chord") {
        if (!event.pitches.length) {
          throw new OrchScoreError("В аккорде нет высот", event.line);
        }
        for (const pitch of event.pitches) {
          placeNote(notes, openTies, {
            beat: cursor,
            duration: event.duration,
            midi: pitch.midi,
            velocity: dynamic,
            drum: false,
            articulations: event.marks.articulations,
            technique: event.marks.technique || technique,
            tremolo: event.marks.tremolo || (technique === "tremolo" ? 16 : null),
            tie: event.marks.tie,
          });
        }
        cursor += event.duration;
      }
    }
  }

  const hairpins = part.hairpins.map((hairpin) => ({
    startBeat: barStarts[hairpin.startBar - 1] + hairpin.startFilled,
    endBeat: barStarts[hairpin.endBar],
    from: hairpin.from,
    to: hairpin.to !== hairpin.from
      ? hairpin.to
      : (hairpin.kind === "crescendo" ? Math.min(127, hairpin.from + 24) : Math.max(1, hairpin.from - 24)),
    kind: hairpin.kind,
  }));

  return {
    id: part.id,
    name: part.name,
    section: null,
    drums: part.instrument === "percussion",
    instrument: part.instrument,
    balance: part.balance,
    notes,
    controls,
    hairpins,
    noteCount: notes.length,
    durationBeats: barStarts[part.bars.length],
  };
}

function placeNote(notes, openTies, spec) {
  const tied = openTies.find((item) => item.midi === spec.midi);
  if (tied) {
    tied.note.duration += spec.duration;
    tied.note.tie = spec.tie;
    if (!spec.tie) {
      const index = openTies.indexOf(tied);
      openTies.splice(index, 1);
    }
    return;
  }
  const note = {
    beat: spec.beat,
    duration: spec.duration,
    midi: spec.midi,
    velocity: spec.velocity,
    drum: spec.drum,
    articulations: spec.articulations,
    technique: spec.technique,
    tremolo: spec.tremolo,
  };
  notes.push(note);
  if (spec.tie) openTies.push({ midi: spec.midi, note });
}
