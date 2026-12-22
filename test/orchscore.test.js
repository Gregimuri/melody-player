import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseOrchScore } from "../src/orchscore.js";
import { resolveInstrument } from "../src/instruments.js";

const example = readFileSync(new URL("../examples/vecherniy-etyud.orch", import.meta.url), "utf8");

test("example OrchScore keeps separate parts and performance marks", () => {
  const score = parseOrchScore(example);
  assert.equal(score.format, "orchscore");
  assert.equal(score.title, "Вечерний этюд");
  assert.deepEqual(score.parts.map((part) => part.name), [
    "Флейта", "Бас-кларнет", "Контрафагот", "Валторна", "Скрипки", "Подкладка", "Литавры",
  ]);
  assert.equal(score.parts.length, 7);
  assert.ok(score.parts.every((part) => part.noteCount > 0));

  const flute = score.parts.find((part) => part.id === "fl");
  assert.equal(flute.durationBeats, 24);
  assert.deepEqual(flute.notes.slice(0, 3).map((note) => note.midi), [69, 74, 77]);
  assert.ok(flute.notes.some((note) => note.articulations.includes("staccato")));
  assert.ok(flute.notes.some((note) => note.articulations.includes("accent")));
  assert.equal(flute.hairpins[0].kind, "crescendo");

  const bass = score.parts.find((part) => part.id === "bcl");
  assert.equal(bass.notes[0].midi, 55 - 14);
  assert.equal(bass.durationBeats, 32);

  const contra = score.parts.find((part) => part.id === "cbn");
  assert.equal(contra.notes[0].midi, 50 - 12);

  const violin = score.parts.find((part) => part.id === "vln");
  assert.equal(violin.notes[0].tremolo, 16);
  assert.ok(violin.notes.some((note) => note.technique === "pizzicato"));
  assert.equal(violin.hairpins[0].kind, "diminuendo");

  const pad = score.parts.find((part) => part.id === "pad");
  assert.equal(pad.notes.length, 24);

  const timp = score.parts.find((part) => part.id === "timp");
  assert.equal(timp.notes[0].midi, 50);
  assert.equal(timp.notes[0].tremolo, 16);

  assert.deepEqual(score.tempoMap.map((point) => [point.beat, point.bpm]), [
    [0, 66],
    [16, 84],
  ]);
  assert.equal(score.sections[0].label, "Сумерки");
  assert.equal(score.durationBeats, 32);
});

test("OrchScore instruments map to distinct GeneralUser voices", () => {
  const score = parseOrchScore(example);
  const voices = Object.fromEntries(score.parts.map((part) => [
    part.id,
    resolveInstrument(part.name, { instrument: part.instrument, drums: part.drums }),
  ]));
  assert.equal(voices.fl.program, 73);
  assert.equal(voices.bcl.ru, "Бас-кларнет");
  assert.equal(voices.bcl.program, 71);
  assert.equal(voices.cbn.ru, "Контрафагот");
  assert.equal(voices.cbn.program, 70);
  assert.equal(voices.pad.bank, 8);
  assert.equal(voices.pad.program, 48);
  assert.equal(voices.hn.bank, 1);
  assert.equal(voices.vln.program, 40);
  assert.equal(voices.timp.program, 47);
});

test("invalid OrchScore reports a readable Russian error", () => {
  assert.throws(
    () => parseOrchScore("orchscore 1\ntitle X\nmeter 4/4\ntempo 1 1 60\npart fl\nname F\ninstrument flute\nbar 1\nD5 1/4\n"),
    /Такт 1 партии fl заполнен/,
  );
  assert.throws(
    () => parseOrchScore("not a score"),
    /orchscore 1/,
  );
  assert.throws(
    () => parseOrchScore("orchscore 1\ntitle X\nmeter 4/4\ntempo 1 1 60\npart fl\nname F\ninstrument kazoo\n"),
    /Неизвестный инструмент «kazoo» \(строка 7\)/,
  );
  assert.throws(
    () => parseOrchScore("orchscore 1\ntitle X\nmeter 4/4\ntempo 1 1 60\npart fl\nname F\ninstrument flute\nbar 1\nstaccato\nC5 1/1\n"),
    /Знак «staccato» пишется на строке ноты/,
  );
});

test("Wellerman score loads, including a tie written on the next line", () => {
  const wellerman = readFileSync(new URL("../examples/wellerman.orch", import.meta.url), "utf8");
  const score = parseOrchScore(wellerman);
  assert.equal(score.title, "Wellerman (Велерман)");
  assert.deepEqual(score.parts.map((part) => part.name), [
    "Flute", "Clarinet in Bb", "Violin I", "Violin II", "Cello",
  ]);
  const clarinet = score.parts.find((part) => part.id === "cl");
  assert.equal(clarinet.notes[0].midi, 74 - 2);
  const violin = score.parts.find((part) => part.id === "vn1");
  assert.equal(violin.notes.at(-1).midi, 72);
  assert.equal(violin.notes.at(-1).duration, 2);

  const tied = parseOrchScore(`orchscore 1
title Tie
meter 4/4
tempo 1 1 96
part vn
name Violin
instrument violin
bar 1
C5 1/2
tie
C5 1/2
`);
  assert.equal(tied.parts[0].notes.length, 1);
  assert.equal(tied.parts[0].notes[0].duration, 4);
});
