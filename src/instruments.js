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

const RULES = [
  { test: /picc|пикк/i, program: 72, ru: "Пикколо", family: "woodwinds" },
  { test: /fl\.|flute|флейт|fl(?![a-z])/i, program: 73, ru: "Флейта", family: "woodwinds" },
  { test: /ob\.|oboe|гобо/i, program: 68, ru: "Гобой", family: "woodwinds" },
  { test: /c\.\s*ingl|english horn|cor anglais|англ/i, program: 69, ru: "Английский рожок", family: "woodwinds" },
  { test: /b\.\s*cl|bass clarinet|бас-кларнет|баскларнет/i, program: 71, ru: "Бас-кларнет", family: "woodwinds" },
  { test: /cl\.|clarinet|кларнет/i, program: 71, ru: "Кларнет", family: "woodwinds" },
  { test: /cbn|contra(bassoon)?|контрфагот/i, program: 70, ru: "Контрафагот", family: "woodwinds" },
  { test: /(^|[^t])bn\.|bassoon|фагот/i, program: 70, ru: "Фагот", family: "woodwinds" },
  { test: /hn\.|horn|валторн|corno/i, program: 60, ru: "Валторна", family: "brass" },
  { test: /tpt|trumpet|труб/i, program: 56, ru: "Труба", family: "brass" },
  { test: /tbn|trombone|тромбон/i, program: 57, ru: "Тромбон", family: "brass" },
  { test: /tuba|туба/i, program: 58, ru: "Туба", family: "brass" },
  { test: /timp|лиtavr|литавр/i, program: 47, ru: "Литавры", family: "percussion" },
  { test: /perc|drum|ударн|percussion/i, program: 0, ru: "Ударные", family: "percussion", drums: true },
  { test: /harp|арф/i, program: 46, ru: "Арфа", family: "other" },
  { test: /cel\.|celesta|челест/i, program: 8, ru: "Челеста", family: "other" },
  { test: /organ|орган/i, program: 19, ru: "Орган", family: "other" },
  { test: /vln|violin|скрип/i, program: 40, ru: "Скрипка", family: "strings" },
  { test: /vla|viola|альт/i, program: 41, ru: "Альт", family: "strings" },
  { test: /vc\.|vlc|cello|violoncello|виолончел/i, program: 42, ru: "Виолончель", family: "strings" },
  { test: /cb\.|contrabass|double bass|контрабас/i, program: 43, ru: "Контрабас", family: "strings" },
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

export function resolveInstrument(name, { drums = false, program = null } = {}) {
  const label = String(name || "").trim();
  if (drums) {
    return { program: 0, ru: "Ударные", family: "percussion", drums: true, label: label || "Ударные" };
  }
  for (const rule of RULES) {
    if (rule.test.test(label)) {
      return {
        program: rule.program,
        ru: rule.ru,
        family: rule.family,
        drums: Boolean(rule.drums),
        label: label || rule.ru,
      };
    }
  }
  if (program != null && program >= 0 && program < GM_PROGRAMS.length) {
    return {
      program,
      ru: GM_PROGRAMS[program],
      family: familyFromProgram(program),
      drums: false,
      label: label || GM_PROGRAMS[program],
    };
  }
  return {
    program: program ?? 48,
    ru: label || "Струнный ансамбль",
    family: "unknown",
    drums: false,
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
