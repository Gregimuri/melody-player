/**
 * LilyPond subset parser for orchestral scores like sauron-overture.ly.
 * Accepts both strict LilyPond references (\name) and the uploaded dialect:
 * identifiers with digits (fl1, vln1) and bare music variables (sFull, ost).
 * Articulations such as `-.` and tremolo suffixes such as `:32` are kept on the note
 * so playback can shorten, accent, or repeat the written pitch.
 */

const STEP = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

const DRUMS = {
  acousticbassdrum: 35, bda: 35, bassdrum: 36, bd: 36,
  sidestick: 37, ss: 37, acousticsnare: 38, sn: 38, sna: 38,
  handclap: 39, hc: 39, electricsnare: 40, sne: 40,
  lowfloortom: 41, tomfl: 41, closedhihat: 42, hh: 42, hhc: 42,
  highfloortom: 43, tomfh: 43, pedalhihat: 44, hhp: 44,
  lowtom: 45, toml: 45, openhihat: 46, hho: 46,
  lowmidtom: 47, tomml: 47, himidtom: 48, tommh: 48,
  crashcymbal: 49, cymc: 49, hightom: 50, tomh: 50,
  ridecymbal: 51, cymr: 51, chinesecymbal: 52, cymch: 52,
  ridebell: 53, rb: 53, tambourine: 54, tamb: 54,
  splashcymbal: 55, cyms: 55, cowbell: 56, cb: 56,
  crashcymbala: 57, cymca: 57, vibraslap: 58, vibs: 58,
  ridecymbalb: 59, cymrb: 59,
};

const DYNAMICS = {
  pppp: 28, ppp: 36, pp: 48, p: 60, mp: 72, mf: 84,
  f: 98, ff: 112, fff: 122, ffff: 127,
  sf: 110, sfz: 116, sfp: 90, fp: 96, rfz: 108,
};

const MAJOR_FIFTHS = {
  cf: -7, gf: -6, df: -5, af: -4, ef: -3, bf: -2, f: -1,
  c: 0, g: 1, d: 2, a: 3, e: 4, b: 5, fs: 6, cs: 7,
};
const MINOR_FIFTHS = {
  af: -7, ef: -6, bf: -5, f: -4, c: -3, g: -2, d: -1,
  a: 0, e: 1, b: 2, fs: 3, cs: 4, gs: 5, ds: 6, as: 7,
};
const SHARP_ORDER = ["f", "c", "g", "d", "a", "e", "b"];
const FLAT_ORDER = ["b", "e", "a", "d", "g", "c", "f"];

export class ScoreError extends Error {
  constructor(message, line) {
    super(line ? `${message} (строка ${line})` : message);
    this.line = line;
  }
}

export function parseLilyPond(source) {
  const tokens = tokenize(source);
  const parser = new Parser(tokens);
  const score = parser.parseFile();
  score.sections = parseSectionComments(source);
  return score;
}

function tokenize(source) {
  const tokens = [];
  let i = 0;
  let line = 1;
  const push = (type, value) => tokens.push({ type, value, line });

  while (i < source.length) {
    const c = source[i];
    if (c === "\n") {
      line += 1;
      i += 1;
      continue;
    }
    if (c === " " || c === "\t" || c === "\r") {
      i += 1;
      continue;
    }
    if (c === "%") {
      if (source[i + 1] === "{") {
        i += 2;
        while (i < source.length && !(source[i] === "%" && source[i + 1] === "}")) {
          if (source[i] === "\n") line += 1;
          i += 1;
        }
        i += 2;
        continue;
      }
      while (i < source.length && source[i] !== "\n") i += 1;
      continue;
    }
    if (c === '"') {
      let j = i + 1;
      let value = "";
      while (j < source.length && source[j] !== '"') {
        if (source[j] === "\\" && j + 1 < source.length) {
          value += source[j + 1];
          j += 2;
          continue;
        }
        if (source[j] === "\n") line += 1;
        value += source[j];
        j += 1;
      }
      if (source[j] !== '"') throw new ScoreError("Незакрытая строка", line);
      push("string", value);
      i = j + 1;
      continue;
    }
    if (c === "\\") {
      let j = i + 1;
      if (source[j] === "\\") {
        // escaped? treat as command start of next
      }
      while (j < source.length && /[A-Za-z0-9_]/.test(source[j])) j += 1;
      if (j === i + 1) {
        push("cmd", source[i + 1] || "");
        i += 2;
        continue;
      }
      push("cmd", source.slice(i + 1, j));
      i = j;
      continue;
    }
    if ("{}[]<>|=~()".includes(c)) {
      if (c === "<" && source[i + 1] === "<") {
        push("simStart", "<<");
        i += 2;
        continue;
      }
      if (c === ">" && source[i + 1] === ">") {
        push("simEnd", ">>");
        i += 2;
        continue;
      }
      push("punct", c);
      i += 1;
      continue;
    }
    if (c === "*") {
      push("punct", "*");
      i += 1;
      continue;
    }
    if (/[0-9]/.test(c)) {
      let j = i;
      while (j < source.length && /[0-9]/.test(source[j])) j += 1;
      push("number", Number(source.slice(i, j)));
      i = j;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let j = i + 1;
      while (j < source.length && /[A-Za-z0-9_']/.test(source[j])) j += 1;
      // octave commas belong to notes, handled below if the word is a note
      let word = source.slice(i, j);
      while (source[j] === "," || source[j] === "'") {
        word += source[j];
        j += 1;
      }
      push("word", word);
      i = j;
      continue;
    }
    if (c === "'" || c === ",") {
      push("word", c);
      i += 1;
      continue;
    }
    if (c === "-" || c === "^" || c === "_") {
      push("punct", c);
      i += 1;
      continue;
    }
    if (c === "." || c === ":" || c === "/" || c === "!" || c === "?") {
      push("punct", c);
      i += 1;
      continue;
    }
    throw new ScoreError(`Неожиданный символ «${c}»`, line);
  }
  tokens.push({ type: "eof", value: "", line });
  return tokens;
}

class Parser {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
    this.vars = new Map();
  }

  peek(offset = 0) {
    return this.tokens[this.pos + offset] || this.tokens[this.tokens.length - 1];
  }

  next() {
    const tok = this.tokens[this.pos];
    if (this.pos < this.tokens.length - 1) this.pos += 1;
    return tok;
  }

  match(type, value) {
    const tok = this.peek();
    if (tok.type !== type) return false;
    if (value != null && tok.value !== value) return false;
    this.next();
    return true;
  }

  expect(type, value) {
    const tok = this.peek();
    if (tok.type !== type || (value != null && tok.value !== value)) {
      throw new ScoreError(`Ожидалось ${value ?? type}, получено «${tok.value}»`, tok.line);
    }
    return this.next();
  }

  parseFile() {
    this.sections = [];
    let scoreNode = null;
    while (this.peek().type !== "eof") {
      const tok = this.peek();
      if (tok.type === "cmd" && (tok.value === "version" || tok.value === "language")) {
        this.next();
        if (this.peek().type === "string" || this.peek().type === "word") this.next();
        continue;
      }
      if (tok.type === "cmd" && tok.value === "header") {
        this.next();
        this.skipBlock();
        continue;
      }
      if (tok.type === "cmd" && tok.value === "score") {
        this.next();
        scoreNode = this.parseScoreBody();
        continue;
      }
      if (tok.type === "word" && this.peek(1).type === "punct" && this.peek(1).value === "=") {
        const name = this.next().value;
        this.next();
        this.vars.set(name, this.parseAssignedMusic());
        continue;
      }
      if (tok.type === "cmd" && (tok.value === "layout" || tok.value === "midi" || tok.value === "paper")) {
        this.next();
        this.skipBlock();
        continue;
      }
      // Skip unknown top-level commands with an optional argument or block.
      if (tok.type === "cmd") {
        this.next();
        if (this.peek().type === "string" || this.peek().type === "word" || this.peek().type === "number") this.next();
        if (this.peek().type === "punct" && this.peek().value === "{") this.skipBlock();
        continue;
      }
      this.next();
    }
    if (!scoreNode) throw new ScoreError("В файле нет блока \\score");
    const parts = [];
    this.collectParts(scoreNode, null, parts);
    if (!parts.length) throw new ScoreError("В партитуре не найдено ни одной партии");
    const score = buildScore(parts);
    score.sections = this.sections || [];
    return score;
  }

  parseAssignedMusic() {
    return this.parseMusicExpression();
  }

  parseScoreBody() {
    this.expect("punct", "{");
    const items = [];
    while (!(this.peek().type === "punct" && this.peek().value === "}")) {
      if (this.peek().type === "eof") throw new ScoreError("Незакрытый блок \\score", this.peek().line);
      if (this.peek().type === "cmd" && (this.peek().value === "layout" || this.peek().value === "midi")) {
        this.next();
        this.skipBlock();
        continue;
      }
      items.push(this.parseScoreItem());
    }
    this.expect("punct", "}");
    return { kind: "group", items };
  }

  parseScoreItem() {
    const tok = this.peek();
    if (tok.type === "simStart") {
      this.next();
      const items = [];
      while (this.peek().type !== "simEnd") {
        if (this.peek().type === "eof") throw new ScoreError("Незакрытый блок <<", this.peek().line);
        items.push(this.parseScoreItem());
      }
      this.next();
      return { kind: "group", items };
    }
    if (tok.type === "cmd" && tok.value === "new") {
      this.next();
      const context = this.peek().type === "word" ? this.next().value : "Staff";
      let name = context;
      let midiInstrument = null;
      if (this.peek().type === "cmd" && this.peek().value === "with") {
        this.next();
        const props = this.parseWithBlock();
        if (props.instrumentName) name = props.instrumentName;
        if (props.midiInstrument) midiInstrument = props.midiInstrument;
      }
      const music = this.parseScoreItem();
      return { kind: "staff", context, name, midiInstrument, music };
    }
    if (tok.type === "cmd" && (tok.value === "context" || tok.value === "Staff" || tok.value === "DrumStaff")) {
      const context = tok.value === "cmd" ? "Staff" : tok.value;
      this.next();
      if (tok.value === "context" && this.peek().type === "word") this.next();
      const music = this.parseScoreItem();
      return { kind: "staff", context, name: context, midiInstrument: null, music };
    }
    return this.parseMusicExpression();
  }

  parseWithBlock() {
    this.expect("punct", "{");
    const props = {};
    while (!(this.peek().type === "punct" && this.peek().value === "}")) {
      if (this.peek().type === "eof") throw new ScoreError("Незакрытый блок \\with", this.peek().line);
      if (this.peek().type === "word" || this.peek().type === "cmd") {
        const key = this.next().value;
        if (this.peek().type === "punct" && this.peek().value === "=") this.next();
        let value = null;
        if (this.peek().type === "string" || this.peek().type === "word") value = this.next().value;
        else if (this.peek().type === "cmd") value = this.next().value;
        props[key] = value;
        continue;
      }
      this.next();
    }
    this.expect("punct", "}");
    return props;
  }

  parseMusicExpression() {
    const tok = this.peek();
    if (tok.type === "cmd" && tok.value === "relative") {
      this.next();
      const ref = this.parsePitchToken(this.expectNoteWord());
      const body = this.parseMusicExpression();
      return { kind: "relative", ref, body };
    }
    if (tok.type === "cmd" && (tok.value === "drummode" || tok.value === "drums")) {
      this.next();
      const body = this.parseMusicExpression();
      return { kind: "drums", body };
    }
    if (tok.type === "cmd" && (tok.value === "absolute" || tok.value === "fixed")) {
      this.next();
      if (tok.value === "fixed") this.expectNoteWord();
      return this.parseMusicExpression();
    }
    if (tok.type === "punct" && tok.value === "{") return this.parseSequential();
    if (tok.type === "simStart") return this.parseSimultaneous();
    if (tok.type === "cmd") {
      const name = this.next().value;
      if (!this.vars.has(name)) throw new ScoreError(`Неизвестная переменная \\${name}`, tok.line);
      return { kind: "ref", name };
    }
    if (tok.type === "word" && this.vars.has(tok.value)) {
      this.next();
      return { kind: "ref", name: tok.value };
    }
    throw new ScoreError(`Не удалось прочитать музыку у «${tok.value}»`, tok.line);
  }

  expectNoteWord() {
    const tok = this.peek();
    if (tok.type !== "word") throw new ScoreError("Ожидалась высота звука", tok.line);
    return this.next().value;
  }

  parsePitchToken(word) {
    const m = /^([a-g])(ss|ff|s|f)?([',]*)$/.exec(word);
    if (!m) throw new ScoreError(`Непонятная высота «${word}»`);
    const letter = m[1];
    const acc = m[2] || "";
    const marks = m[3] || "";
    let octave = 3; // LilyPond c = C3 = MIDI 48
    for (const ch of marks) octave += ch === "'" ? 1 : -1;
    return { letter, acc, octave, midi: pitchToMidi(letter, acc, octave), explicitAcc: Boolean(acc) };
  }

  parseSequential() {
    this.expect("punct", "{");
    const items = [];
    while (!(this.peek().type === "punct" && this.peek().value === "}")) {
      if (this.peek().type === "eof") throw new ScoreError("Незакрытый блок {", this.peek().line);
      items.push(this.parseMusicAtom());
    }
    this.expect("punct", "}");
    return { kind: "seq", items };
  }

  parseSimultaneous() {
    this.expect("simStart");
    const items = [];
    while (this.peek().type !== "simEnd") {
      if (this.peek().type === "eof") throw new ScoreError("Незакрытый блок <<", this.peek().line);
      items.push(this.parseMusicAtom());
    }
    this.next();
    return { kind: "sim", items };
  }

  parseMusicAtom() {
    const tok = this.peek();
    if (tok.type === "punct" && tok.value === "{") return this.parseSequential();
    if (tok.type === "simStart") return this.parseSimultaneous();
    if (tok.type === "punct" && tok.value === "|") {
      this.next();
      return { kind: "bar" };
    }
    if (tok.type === "cmd") return this.parseCommandAtom();
    if (tok.type === "word") return this.parseWordAtom();
    if (tok.type === "punct" && tok.value === "<") return this.parseChord();
    if (tok.type === "number") {
      // stray duration
      this.next();
      return { kind: "skip" };
    }
    throw new ScoreError(`Неожиданный элемент «${tok.value}»`, tok.line);
  }

  parseCommandAtom() {
    const tok = this.next();
    const name = tok.value;
    if (name === "relative") {
      const ref = this.parsePitchToken(this.expectNoteWord());
      return { kind: "relative", ref, body: this.parseMusicAtom() };
    }
    if (name === "drummode" || name === "drums") {
      return { kind: "drums", body: this.parseMusicAtom() };
    }
    if (name === "repeat") {
      const mode = this.peek().type === "word" ? this.next().value : "unfold";
      const count = this.peek().type === "number" ? this.next().value : 1;
      const body = this.parseMusicAtom();
      let alt = null;
      if (this.peek().type === "cmd" && this.peek().value === "alternative") {
        this.next();
        alt = this.parseMusicAtom();
      }
      return { kind: "repeat", mode, count, body, alt };
    }
    if (name === "tuplet" || name === "times") {
      const a = this.expect("number").value;
      this.expect("punct", "/");
      const b = this.expect("number").value;
      const body = this.parseMusicAtom();
      const scale = name === "tuplet" ? b / a : a / b;
      return { kind: "scale", scale, body };
    }
    if (name === "tempo") {
      let label = "";
      if (this.peek().type === "string") label = this.next().value;
      let unit = 4;
      if (this.peek().type === "number") unit = this.next().value;
      if (this.peek().type === "punct" && this.peek().value === "=") this.next();
      let bpm = 60;
      if (this.peek().type === "number") bpm = this.next().value;
      // LilyPond tempo unit is a note value; convert to quarter-note BPM.
      const quarterBpm = bpm * (4 / unit);
      return { kind: "tempo", label, bpm: quarterBpm };
    }
    if (name === "key") {
      const pitchWord = this.peek().type === "word" ? this.next().value : "c";
      let mode = "major";
      if (this.peek().type === "cmd") mode = this.next().value;
      return { kind: "key", pitchWord, mode };
    }
    if (name === "time") {
      const num = this.peek().type === "number" ? this.next().value : 4;
      this.expect("punct", "/");
      const den = this.peek().type === "number" ? this.next().value : 4;
      return { kind: "time", num, den };
    }
    if (name === "clef") {
      if (this.peek().type === "word" || this.peek().type === "string") this.next();
      return { kind: "skip" };
    }
    if (name === "transposition") {
      const pitchWord = this.peek().type === "word" ? this.next().value : "c";
      return { kind: "transposition", pitch: this.parsePitchToken(pitchWord) };
    }
    if (DYNAMICS[name] != null) return { kind: "dynamic", value: DYNAMICS[name], name };
    if (this.vars.has(name)) return { kind: "ref", name };
    // Skip a following argument for unknown commands such as \mark, \bar.
    if (this.peek().type === "string" || this.peek().type === "word" || this.peek().type === "number") {
      const next = this.peek();
      if (!(next.type === "word" && looksLikeNote(next.value))) this.next();
    }
    if (this.peek().type === "punct" && this.peek().value === "{") return this.parseSequential();
    return { kind: "skip" };
  }

  parseWordAtom() {
    const tok = this.next();
    const word = tok.value;
    if (this.vars.has(word) && !looksLikeNote(word) && !DRUMS[word]) return { kind: "ref", name: word };
    const bare = word.replace(/\d+\.*$/, "");
    if (/^[rs]$/.test(bare) || bare === "R" || /^R$/.test(bare)) {
      const rest = this.readDuration(bare === "R" ? 1 : null, word);
      return { kind: "rest", ...rest };
    }
    if (DRUMS[bare]) {
      const dur = this.readDuration(null, word);
      const attach = this.readNoteAttachments();
      return { kind: "drum", drum: DRUMS[bare], ...dur, ...attach };
    }
    if (looksLikeNote(word)) {
      const pitch = this.parsePitchToken(stripDurationLetters(word));
      const dur = this.readDuration(null, word);
      const attach = this.readNoteAttachments();
      const tie = this.peek().type === "punct" && this.peek().value === "~";
      if (tie) this.next();
      return { kind: "note", pitch, ...dur, ...attach, tie };
    }
    if (DYNAMICS[word] != null) return { kind: "dynamic", value: DYNAMICS[word], name: word };
    return { kind: "skip" };
  }

  parseChord() {
    this.expect("punct", "<");
    const pitches = [];
    while (!(this.peek().type === "punct" && this.peek().value === ">")) {
      if (this.peek().type !== "word") throw new ScoreError("Ожидалась нота аккорда", this.peek().line);
      const word = this.next().value;
      pitches.push(this.parsePitchToken(stripDurationLetters(word)));
    }
    this.expect("punct", ">");
    const dur = this.readDuration(null, "");
    const attach = this.readNoteAttachments();
    return { kind: "chord", pitches, ...dur, ...attach };
  }

  readDuration(forced, word) {
    let base = forced;
    let dots = 0;
    let multiplier = 1;
    // Duration may be glued: the tokenizer keeps letters together, so d4 arrives as word "d4".
    const glued = typeof word === "string" ? /(\d+)(\.*)$/.exec(word) : null;
    if (glued && forced == null) {
      base = Number(glued[1]);
      dots = glued[2].length;
    }
    if (this.peek().type === "number" && base == null) base = this.next().value;
    while (this.peek().type === "punct" && this.peek().value === ".") {
      this.next();
      dots += 1;
    }
    if (this.peek().type === "punct" && this.peek().value === "*") {
      this.next();
      if (this.peek().type === "number") multiplier = this.next().value;
      if (this.peek().type === "punct" && this.peek().value === "/") {
        this.next();
        if (this.peek().type === "number") multiplier /= this.next().value;
      }
    }
    return { base, dots, multiplier };
  }

  readNoteAttachments() {
    let dynamic = null;
    const articulations = [];
    let tremolo = null;
    while (true) {
      const tok = this.peek();
      if (tok.type === "cmd" && DYNAMICS[tok.value] != null) {
        this.next();
        dynamic = DYNAMICS[tok.value];
        continue;
      }
      // Tremolo or measured repeat: `d,1:32`.
      if (tok.type === "punct" && tok.value === ":") {
        this.next();
        tremolo = this.peek().type === "number" ? this.next().value : 16;
        continue;
      }
      // Articulations: `-.`, `->`, `--`, `^`, `_`, or a trailing incomplete `d-`.
      if (tok.type === "punct" && (tok.value === "-" || tok.value === "^" || tok.value === "_")) {
        const marker = this.next().value;
        articulations.push(this.readArticulationScript(marker));
        continue;
      }
      break;
    }
    return { dynamic, articulations: articulations.filter(Boolean), tremolo };
  }

  readArticulationScript(marker) {
    const tok = this.peek();
    if (tok.type === "punct" && ".>-^_+!".includes(tok.value)) {
      const script = this.next().value;
      if (script === ".") return "staccato";
      if (script === ">") return "accent";
      if (script === "-") return "tenuto";
      if (script === "^") return "marcato";
      if (script === "!") return "staccatissimo";
      if (script === "_") return "portato";
      return null;
    }
    if (marker === "-" && (tok.type !== "punct" || !".>-^_+!".includes(tok.value))) {
      // Zimmer-like trailing `d-` is treated as staccato.
      return "staccato";
    }
    if (tok.type === "number" || tok.type === "string") {
      this.next();
      return null;
    }
    if (tok.type === "cmd" && DYNAMICS[tok.value] == null) {
      const name = this.next().value;
      if (name === "staccato") return "staccato";
      if (name === "accent") return "accent";
      if (name === "tenuto") return "tenuto";
      if (name === "marcato") return "marcato";
      return null;
    }
    return marker === "^" ? "marcato" : null;
  }

  skipBlock() {
    if (!(this.peek().type === "punct" && this.peek().value === "{")) return;
    let depth = 0;
    do {
      const tok = this.next();
      if (tok.type === "punct" && tok.value === "{") depth += 1;
      if (tok.type === "punct" && tok.value === "}") depth -= 1;
      if (tok.type === "eof") throw new ScoreError("Незакрытый блок", tok.line);
    } while (depth > 0);
  }

  collectParts(node, section, parts) {
    if (!node) return;
    if (node.kind === "group") {
      for (const item of node.items) this.collectParts(item, section, parts);
      return;
    }
    if (node.kind === "staff") {
      if (node.context === "StaffGroup" || node.context === "ChoirStaff" || node.context === "GrandStaff") {
        const music = node.music;
        this.collectParts(music, node.name || section, parts);
        return;
      }
      const rendered = renderMusic(node.music, this.vars, {
        drums: node.context === "DrumStaff" || node.context === "DrumVoice",
      });
      parts.push({
        name: node.name,
        section,
        midiInstrument: node.midiInstrument,
        drums: node.context === "DrumStaff" || rendered.drums,
        notes: rendered.notes,
        tempos: rendered.tempos,
        durationBeats: rendered.duration,
      });
      return;
    }
    // Bare music at score level.
    const rendered = renderMusic(node, this.vars, { drums: false });
    parts.push({
      name: `Партия ${parts.length + 1}`,
      section,
      midiInstrument: null,
      drums: rendered.drums,
      notes: rendered.notes,
      tempos: rendered.tempos,
      durationBeats: rendered.duration,
    });
  }
}

function looksLikeNote(word) {
  return /^[a-g](ss|ff|s|f)?[',]*\d*\.*$/.test(word);
}

function stripDurationLetters(word) {
  return word.replace(/\d+\.*$/, "");
}

function pitchToMidi(letter, acc, octave) {
  let midi = 12 * (octave + 1) + STEP[letter];
  if (acc === "s") midi += 1;
  if (acc === "ss") midi += 2;
  if (acc === "f") midi -= 1;
  if (acc === "ff") midi -= 2;
  return midi;
}

function writtenDurationBeats(base, dots) {
  let beats = 4 / base;
  let add = beats;
  for (let i = 0; i < dots; i += 1) {
    add /= 2;
    beats += add;
  }
  return beats;
}

function durationToBeats(base, dots, multiplier, fallbackBeats) {
  const beats = base == null ? fallbackBeats : writtenDurationBeats(base, dots);
  return beats * (multiplier || 1);
}

function keyAccidentals(pitchWord, mode) {
  const m = /^([a-g])(ss|ff|s|f)?/.exec(pitchWord);
  const letter = m ? m[1] : "c";
  const acc = m && m[2] ? m[2] : "";
  const token = letter + acc;
  const fifths = mode === "minor" || mode === "m" ? MINOR_FIFTHS[token] : MAJOR_FIFTHS[token];
  const map = {};
  if (fifths == null) return map;
  if (fifths > 0) {
    for (let i = 0; i < fifths; i += 1) map[SHARP_ORDER[i]] = 1;
  } else if (fifths < 0) {
    for (let i = 0; i < -fifths; i += 1) map[FLAT_ORDER[i]] = -1;
  }
  return map;
}

function renderMusic(node, vars, options) {
  const state = {
    time: 0,
    duration: 1,
    velocity: 84,
    relative: false,
    prevMidi: 60,
    drums: Boolean(options.drums),
    key: {},
    barAccidentals: {},
    notes: [],
    tempos: [],
    openTies: [],
    transpose: 0,
  };
  walk(node, vars, state, 1);
  closeTies(state, state.time);
  return { notes: state.notes, tempos: state.tempos, duration: state.time, drums: state.drums };
}

function walk(node, vars, state, scale) {
  if (!node || node.kind === "skip" || node.kind === "bar") {
    if (node && node.kind === "bar") state.barAccidentals = {};
    return;
  }
  if (node.kind === "ref") {
    const target = vars.get(node.name);
    if (!target) throw new ScoreError(`Неизвестная переменная ${node.name}`);
    walk(target, vars, state, scale);
    return;
  }
  if (node.kind === "seq") {
    for (const item of node.items) walk(item, vars, state, scale);
    return;
  }
  if (node.kind === "sim") {
    const start = state.time;
    let end = start;
    const snapshot = cloneMusicalState(state);
    for (const item of node.items) {
      restoreMusicalState(state, snapshot);
      state.time = start;
      walk(item, vars, state, scale);
      end = Math.max(end, state.time);
    }
    state.time = end;
    return;
  }
  if (node.kind === "relative") {
    const prevRel = state.relative;
    const prevMidi = state.prevMidi;
    state.relative = true;
    state.prevMidi = node.ref.midi;
    walk(node.body, vars, state, scale);
    state.relative = prevRel;
    state.prevMidi = prevMidi;
    return;
  }
  if (node.kind === "drums") {
    const prev = state.drums;
    state.drums = true;
    walk(node.body, vars, state, scale);
    state.drums = prev;
    return;
  }
  if (node.kind === "repeat") {
    const count = node.mode === "unfold" || node.mode === "volta" ? node.count : node.count;
    // LilyPond re-reads each unfold from the relative pitch that was current
    // when the repeat began, then leaves the pitch at the last iteration.
    const startMidi = state.prevMidi;
    const startRelative = state.relative;
    for (let i = 0; i < count; i += 1) {
      state.prevMidi = startMidi;
      state.relative = startRelative;
      walk(node.body, vars, state, scale);
    }
    if (node.alt) walk(node.alt, vars, state, scale);
    return;
  }
  if (node.kind === "scale") {
    walk(node.body, vars, state, scale * node.scale);
    return;
  }
  if (node.kind === "tempo") {
    state.tempos.push({ beat: state.time, bpm: node.bpm, label: node.label || "" });
    return;
  }
  if (node.kind === "key") {
    state.key = keyAccidentals(node.pitchWord, node.mode);
    return;
  }
  if (node.kind === "time") return;
  if (node.kind === "transposition") {
    // LilyPond \transposition bf means written C sounds as Bb.
    state.transpose = node.pitch.midi - 60;
    return;
  }
  if (node.kind === "dynamic") {
    state.velocity = node.value;
    return;
  }
  if (node.kind === "rest") {
    const beats = durationToBeats(node.base, node.dots, node.multiplier, state.duration) * scale;
    if (node.base != null) state.duration = writtenDurationBeats(node.base, node.dots);
    state.time += beats;
    return;
  }
  if (node.kind === "note" || node.kind === "chord" || node.kind === "drum") {
    const beats = durationToBeats(node.base, node.dots, node.multiplier, state.duration) * scale;
    if (node.base != null) state.duration = writtenDurationBeats(node.base, node.dots);
    const velocity = node.dynamic || state.velocity;
    if (node.dynamic) state.velocity = node.dynamic;
    const marks = {
      articulations: node.articulations || [],
      tremolo: node.tremolo || null,
      technique: node.tremolo ? "tremolo" : "arco",
    };
    if (node.kind === "drum") {
      state.notes.push({
        beat: state.time, duration: beats, midi: node.drum, velocity, drum: true, ...marks,
      });
    } else if (node.kind === "chord") {
      for (const pitch of node.pitches) {
        const midi = realizePitch(pitch, state) + state.transpose;
        state.notes.push({
          beat: state.time, duration: beats, midi, velocity, drum: false, ...marks,
        });
      }
    } else {
      const midi = realizePitch(node.pitch, state) + state.transpose;
      if (node.tie && state.openTies.length) {
        // handled below
      }
      const tied = state.openTies.find((t) => t.midi === midi);
      if (tied) {
        tied.duration += beats;
        tied.note.duration += beats;
      } else {
        const note = {
          beat: state.time, duration: beats, midi, velocity, drum: false, ...marks,
        };
        state.notes.push(note);
        if (node.tie) state.openTies.push({ midi, note, duration: beats });
      }
      if (!node.tie) state.openTies = state.openTies.filter((t) => t.midi !== midi);
    }
    state.time += beats;
    return;
  }
  if (node.kind === "group" || node.kind === "staff") {
    throw new ScoreError("Партия содержит неожиданную структуру партитуры");
  }
}

function realizePitch(pitch, state) {
  let midi;
  if (state.relative) {
    midi = closestOctave(pitch, state.prevMidi, state);
  } else {
    midi = pitch.midi;
    if (!pitch.explicitAcc) midi += state.key[pitch.letter] || 0;
  }
  const barKey = `${pitch.letter}:${Math.floor(midi / 12)}`;
  if (pitch.explicitAcc) {
    state.barAccidentals[`${pitch.letter}:${pitch.octave}`] = accidentalDelta(pitch.acc);
  }
  state.prevMidi = midi;
  void barKey;
  return midi;
}

function accidentalDelta(acc) {
  if (acc === "s") return 1;
  if (acc === "ss") return 2;
  if (acc === "f") return -1;
  if (acc === "ff") return -2;
  return 0;
}

function closestOctave(pitch, prevMidi, state) {
  // Place the written pitch in the octave closest to the previous note.
  // LilyPond resolves a tritone downward.
  let best = null;
  let bestDist = Infinity;
  for (let octave = pitch.octave - 4; octave <= pitch.octave + 4; octave += 1) {
    let midi = pitchToMidi(pitch.letter, pitch.explicitAcc ? pitch.acc : "", octave);
    if (!pitch.explicitAcc) {
      const remembered = state.barAccidentals[`${pitch.letter}:${octave}`];
      if (remembered != null) midi = pitchToMidi(pitch.letter, "", octave) + remembered;
      else midi += state.key[pitch.letter] || 0;
    }
    const dist = Math.abs(midi - prevMidi);
    if (dist < bestDist || (dist === bestDist && midi < best)) {
      best = midi;
      bestDist = dist;
    }
  }
  return best;
}

function cloneMusicalState(state) {
  return {
    duration: state.duration,
    velocity: state.velocity,
    relative: state.relative,
    prevMidi: state.prevMidi,
    drums: state.drums,
    key: { ...state.key },
    barAccidentals: { ...state.barAccidentals },
    transpose: state.transpose,
  };
}

function restoreMusicalState(state, snap) {
  state.duration = snap.duration;
  state.velocity = snap.velocity;
  state.relative = snap.relative;
  state.prevMidi = snap.prevMidi;
  state.drums = snap.drums;
  state.key = { ...snap.key };
  state.barAccidentals = { ...snap.barAccidentals };
  state.transpose = snap.transpose;
}

function closeTies(state) {
  state.openTies = [];
}

function buildScore(rawParts) {
  const tempos = [];
  for (const part of rawParts) {
    for (const tempo of part.tempos) tempos.push(tempo);
  }
  tempos.sort((a, b) => a.beat - b.beat);
  const tempoMap = [];
  for (const tempo of tempos) {
    const last = tempoMap[tempoMap.length - 1];
    if (last && Math.abs(last.beat - tempo.beat) < 1e-6) {
      last.bpm = tempo.bpm;
      if (tempo.label) last.label = tempo.label;
    } else {
      tempoMap.push({ beat: tempo.beat, bpm: tempo.bpm, label: tempo.label || "" });
    }
  }
  if (!tempoMap.length || tempoMap[0].beat > 0) tempoMap.unshift({ beat: 0, bpm: 60, label: "" });

  const durationBeats = Math.max(...rawParts.map((p) => p.durationBeats), 0);
  const parts = rawParts.map((part, index) => ({
    id: `part-${index}`,
    name: part.name,
    section: part.section,
    drums: part.drums,
    midiInstrument: part.midiInstrument,
    notes: part.notes,
    noteCount: part.notes.length,
    durationBeats: part.durationBeats,
    hairpins: [],
    controls: [],
  }));

  return {
    format: "lilypond",
    title: "Партитура",
    parts,
    tempoMap,
    sections: [],
    durationBeats,
    durationSeconds: beatsToSeconds(durationBeats, tempoMap),
  };
}

export function parseSectionComments(source) {
  const sections = [];
  for (const line of source.split(/\r?\n/)) {
    const match = line.match(/^\s*%\s*[A-J]\s+(\d+)\s*-\s*(\d+)\s*(.*)$/);
    if (!match) continue;
    const label = match[3].replace(/["«»]/g, "").trim();
    sections.push({
      startBar: Number(match[1]),
      endBar: Number(match[2]),
      label: label || `Такты ${match[1]}–${match[2]}`,
    });
  }
  return sections;
}

export function beatsToSeconds(beat, tempoMap) {
  let seconds = 0;
  let cursor = 0;
  let bpm = tempoMap[0]?.bpm || 60;
  for (let i = 0; i < tempoMap.length; i += 1) {
    const point = tempoMap[i];
    if (point.beat >= beat) break;
    if (point.beat > cursor) {
      seconds += ((point.beat - cursor) * 60) / bpm;
      cursor = point.beat;
    }
    bpm = point.bpm;
  }
  if (beat > cursor) seconds += ((beat - cursor) * 60) / bpm;
  return seconds;
}

export function secondsToBeats(seconds, tempoMap) {
  let remaining = seconds;
  let cursor = 0;
  let bpm = tempoMap[0]?.bpm || 60;
  for (let i = 1; i < tempoMap.length; i += 1) {
    const point = tempoMap[i];
    const span = ((point.beat - cursor) * 60) / bpm;
    if (remaining <= span) return cursor + (remaining * bpm) / 60;
    remaining -= span;
    cursor = point.beat;
    bpm = point.bpm;
  }
  return cursor + (remaining * bpm) / 60;
}
