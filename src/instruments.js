/** Map score part names and General MIDI programs to orchestral voices. */

export const GM_PROGRAMS = [
  "Рояль", "Яркий рояль", "Электророяль", "Расстроенный рояль", "Электропиано 1", "Электропиано 2",
  "Клавесин", "Клавинет", "Челеста", "Глокеншпиль", "Музыкальная шкатулка", "Вибрафон",
  "Маримба", "Ксилофон", "Трубчатые колокола", "Цимбалы", "Орган", "Перкуссионный орган",
  "Рок-орган", "Церковный орган", "Язычковый орган", "Аккордеон", "Губная гармоника", "Бандонеон",
  "Гитара (нейлон)", "Гитара (сталь)", "Джазовая гитара", "Чистая электрогитара", "Приглушённая гитара",
  "Гитара с перегрузом", "Гитара с дисторшном", "Гитарные флажолеты", "Акустический бас",
  "Бас пальцами", "Бас медиатором", "Безладовый бас", "Слэп-бас 1", "Слэп-бас 2", "Синт-бас 1",
  "Синт-бас 2", "Скрипка", "Альт", "Виолончель", "Контрабас", "Тремоло струнных", "Пиццикато",
  "Арфа", "Литавры", "Струнный ансамбль 1", "Струнный ансамбль 2", "Синт-струнные 1", "Синт-струнные 2",
  "Хор «А»", "Голос «О»", "Синт-голос", "Оркестровый удар", "Труба", "Тромбон", "Туба",
  "Труба с сурдиной", "Валторна", "Медная секция", "Синт-медь 1", "Синт-медь 2", "Сопрано-саксофон",
  "Альт-саксофон", "Тенор-саксофон", "Баритон-саксофон", "Гобой", "Английский рожок", "Фагот",
  "Кларнет", "Пикколо", "Флейта", "Блокфлейта", "Пан-флейта", "Бутылка", "Сякухати", "Свист",
  "Окарина", "Соло-пила", "Пила", "Каллиопа", "Шифон", "Чаранг", "Соло-голос", "Квинты",
  "Бас и соло", "Тёплая подкладка", "Подкладка", "Полисинт", "Космическая подкладка",
  "Смычковая подкладка", "Металлическая подкладка", "Подкладка-хор", "Подкладка-бокал",
  "Смычковая", "Металлическая", "Дождевая", "Саундтрек", "Кристалл", "Атмосфера", "Яркость",
  "Гоблины", "Эхо", "Научная фантастика", "Ситар", "Банджо", "Сямисэн", "Кото", "Калимба",
  "Волынка", "Скрипка народная", "Шанай", "Колокольчик", "Агого", "Стальные барабаны",
  "Вудблок", "Тайко", "Мелодический том", "Синт-барабан", "Обратная тарелка", "Шум ладов",
  "Дыхание", "Морской берег", "Птицы", "Телефон", "Вертолёт", "Аплодисменты", "Выстрел",
];

/** Closed instrument ids for OrchScore. Sample choice follows GeneralUser GS. */
export const INSTRUMENTS = {
  piccolo: { program: 72, bank: 0, ru: "Пикколо", family: "woodwinds", balance: 88, brightness: 92 },
  flute: { program: 73, bank: 0, ru: "Флейта", family: "woodwinds", balance: 90, brightness: 86 },
  oboe: { program: 68, bank: 0, ru: "Гобой", family: "woodwinds", balance: 86, brightness: 84 },
  "english-horn": { program: 69, bank: 0, ru: "Английский рожок", family: "woodwinds", balance: 86, brightness: 74 },
  clarinet: { program: 71, bank: 0, ru: "Кларнет", family: "woodwinds", balance: 90, brightness: 78 },
  // GeneralUser GS has no bass clarinet sample; the clarinet voice is darkened.
  "bass-clarinet": {
    program: 71, bank: 0, ru: "Бас-кларнет", family: "woodwinds", balance: 94, brightness: 42,
    sampleNote: "семпл кларнета, затемнён",
  },
  bassoon: { program: 70, bank: 0, ru: "Фагот", family: "woodwinds", balance: 92, brightness: 70 },
  // GeneralUser GS has no contrabassoon sample; the bassoon voice is darkened.
  contrabassoon: {
    program: 70, bank: 0, ru: "Контрафагот", family: "woodwinds", balance: 96, brightness: 36,
    sampleNote: "семпл фагота, затемнён",
  },
  horn: { program: 60, bank: 1, ru: "Валторна", family: "brass", balance: 90, brightness: 72 },
  "horn-section": { program: 60, bank: 0, ru: "Валторны", family: "brass", balance: 92, brightness: 74 },
  trumpet: { program: 56, bank: 0, ru: "Труба", family: "brass", balance: 86, brightness: 88 },
  "muted-trumpet": { program: 59, bank: 0, ru: "Труба с сурдиной", family: "brass", balance: 84, brightness: 70 },
  trombone: { program: 57, bank: 0, ru: "Тромбон", family: "brass", balance: 90, brightness: 76 },
  tuba: { program: 58, bank: 0, ru: "Туба", family: "brass", balance: 94, brightness: 64 },
  timpani: { program: 47, bank: 0, ru: "Литавры", family: "percussion", balance: 96, brightness: 70 },
  percussion: { program: 0, bank: 0, ru: "Ударные", family: "percussion", drums: true, balance: 92, brightness: 80 },
  harp: { program: 46, bank: 0, ru: "Арфа", family: "other", balance: 84, brightness: 82 },
  celesta: { program: 8, bank: 0, ru: "Челеста", family: "other", balance: 80, brightness: 96 },
  organ: { program: 19, bank: 0, ru: "Орган", family: "other", balance: 78, brightness: 74 },
  pad: { program: 48, bank: 8, ru: "Оркестровая подкладка", family: "other", balance: 70, brightness: 68 },
  violin: { program: 40, bank: 0, ru: "Скрипка", family: "strings", balance: 100, brightness: 84 },
  viola: { program: 41, bank: 0, ru: "Альт", family: "strings", balance: 98, brightness: 76 },
  cello: { program: 42, bank: 0, ru: "Виолончель", family: "strings", balance: 100, brightness: 72 },
  contrabass: { program: 43, bank: 0, ru: "Контрабас", family: "strings", balance: 102, brightness: 60 },
  choir: { program: 52, bank: 0, ru: "Хор", family: "other", balance: 86, brightness: 74 },
};

export const INSTRUMENT_IDS = Object.keys(INSTRUMENTS);

const RULES = [
  { test: /picc|пикк/i, id: "piccolo" },
  { test: /fl\.|flute|флейт|fl(?![a-z])/i, id: "flute" },
  { test: /ob\.|oboe|гобо/i, id: "oboe" },
  { test: /c\.\s*ingl|english horn|cor anglais|англ/i, id: "english-horn" },
  { test: /b\.\s*cl|bass clarinet|бас-кларнет|баскларнет/i, id: "bass-clarinet" },
  { test: /cl\.|clarinet|кларнет/i, id: "clarinet" },
  { test: /cbn|contra(bassoon)?|контрфагот/i, id: "contrabassoon" },
  { test: /(^|[^t])bn\.|bassoon|фагот/i, id: "bassoon" },
  { test: /hn\.?\s*\d|horns|валторн[аы].*\d|corni/i, id: "horn-section" },
  { test: /hn\.|horn|валторн|corno/i, id: "horn" },
  { test: /muted trumpet|сурдин/i, id: "muted-trumpet" },
  { test: /tpt|trumpet|труб/i, id: "trumpet" },
  { test: /tbn|trombone|тромбон/i, id: "trombone" },
  { test: /tuba|туба/i, id: "tuba" },
  { test: /timp|лиtavr|литавр/i, id: "timpani" },
  { test: /perc|drum|ударн|percussion/i, id: "percussion" },
  { test: /harp|арф/i, id: "harp" },
  { test: /cel\.|celesta|челест/i, id: "celesta" },
  { test: /organ|орган/i, id: "organ" },
  { test: /^pad$|подклад|оркестров(ая|ый) pad/i, id: "pad" },
  { test: /vln|violin|скрип/i, id: "violin" },
  { test: /vla|viola|альт/i, id: "viola" },
  { test: /vc\.|vlc|cello|violoncello|виолончел/i, id: "cello" },
  { test: /cb\.|contrabass|double bass|контрабас/i, id: "contrabass" },
  { test: /choir|хор/i, id: "choir" },
];

export const FAMILY_RU = {
  woodwinds: "Деревянные",
  brass: "Медные",
  percussion: "Ударные",
  other: "Прочие",
  strings: "Струнные",
  keys: "Клавишные",
  unknown: "Партия",
};

const FAMILY_ORDER = ["woodwinds", "brass", "percussion", "other", "strings", "keys", "unknown"];

export function familyRank(family) {
  const i = FAMILY_ORDER.indexOf(family);
  return i < 0 ? FAMILY_ORDER.length : i;
}

export function voiceFromId(id, label = "") {
  const spec = INSTRUMENTS[id];
  if (!spec) return null;
  return {
    id,
    program: spec.program,
    bank: spec.bank,
    ru: spec.ru,
    family: spec.family,
    drums: Boolean(spec.drums),
    balance: spec.balance,
    brightness: spec.brightness,
    sampleNote: spec.sampleNote || "",
    label: label || spec.ru,
  };
}

export function resolveInstrument(name, { drums = false, program = null, instrument = null } = {}) {
  const label = String(name || "").trim();
  if (instrument && INSTRUMENTS[instrument]) return voiceFromId(instrument, label);
  if (drums) return voiceFromId("percussion", label || "Ударные");
  for (const rule of RULES) {
    if (rule.test.test(label)) return voiceFromId(rule.id, label || INSTRUMENTS[rule.id].ru);
  }
  if (program != null && program >= 0 && program < GM_PROGRAMS.length) {
    return {
      id: "",
      program,
      bank: 0,
      ru: GM_PROGRAMS[program],
      family: familyFromProgram(program),
      drums: false,
      balance: 100,
      brightness: 80,
      sampleNote: "",
      label: label || GM_PROGRAMS[program],
    };
  }
  return {
    id: "",
    program: program ?? 48,
    bank: 0,
    ru: label || "Струнный ансамбль",
    family: "unknown",
    drums: false,
    balance: 96,
    brightness: 80,
    sampleNote: "",
    label: label || "Партия",
  };
}

function familyFromProgram(program) {
  if (program >= 40 && program <= 46) return "strings";
  if (program === 47) return "percussion";
  if (program >= 56 && program <= 63) return "brass";
  if (program >= 68 && program <= 79) return "woodwinds";
  if (program >= 8 && program <= 15) return "percussion";
  if (program >= 16 && program <= 23) return "other";
  if (program <= 7) return "keys";
  return "unknown";
}

export function panForFamily(family, indexInFamily) {
  const base = {
    strings: 36,
    woodwinds: 52,
    brass: 78,
    percussion: 64,
    other: 70,
    keys: 64,
    unknown: 64,
  }[family] ?? 64;
  const spread = ((indexInFamily % 5) - 2) * 4;
  return Math.max(8, Math.min(120, base + spread));
}

/** Playback patch for a sounding technique, when the bank has a closer sample. */
export function techniquePatch(voice, technique) {
  if (!voice || voice.drums) return voice;
  if (technique === "pizzicato" && voice.family === "strings") {
    return { ...voice, program: 45, bank: 0, ru: `${voice.ru}, пиццикато` };
  }
  if (technique === "tremolo" && voice.family === "strings") {
    return { ...voice, program: 44, bank: 0, ru: `${voice.ru}, тремоло` };
  }
  if (technique === "mute" && (voice.id === "trumpet" || voice.program === 56)) {
    return { ...voice, program: 59, bank: 0, ru: "Труба с сурдиной" };
  }
  return voice;
}
