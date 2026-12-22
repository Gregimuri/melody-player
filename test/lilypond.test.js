import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseLilyPond, beatsToSeconds } from "../src/lilypond.js";
import { resolveInstrument } from "../src/instruments.js";

const source = readFileSync(new URL("./fixtures/sauron-overture.ly", import.meta.url), "utf8");

test("sauron overture keeps every named orchestral part", () => {
  const score = parseLilyPond(source);
  const names = score.parts.map((part) => part.name);
  assert.deepEqual(names, [
    "Picc.", "Fl. 1", "Fl. 2", "Ob. 1", "Ob. 2", "C. ingl.", "Cl. 1", "Cl. 2",
    "B. cl.", "Bn. 1", "Bn. 2", "Cbn.",
    "Hn. 1-2", "Hn. 3-4", "Tpt. 1-2", "Tpt. 3", "Tbn. 1-3", "Tuba",
    "Timp.", "Perc.",
    "Harp", "Cel.", "Organ",
    "Vln. 1", "Vln. 2", "Vla.", "Vc.", "Cb.",
  ]);
  assert.equal(score.parts.length, 28);
});

test("note counts and concert pitches match a LilyPond MIDI reference", () => {
  const score = parseLilyPond(source);
  const counts = Object.fromEntries(score.parts.map((part) => [part.name, part.noteCount]));
  assert.equal(counts["Picc."], 10);
  assert.equal(counts["Fl. 1"], 272);
  assert.equal(counts["Fl. 2"], 0);
  assert.equal(counts["Ob. 1"], 32);
  assert.equal(counts["C. ingl."], 32);
  assert.equal(counts["B. cl."], 96);
  assert.equal(counts["Cbn."], 96);
  assert.equal(counts["Hn. 1-2"], 272);
  assert.equal(counts["Hn. 3-4"], 176);
  assert.equal(counts["Tpt. 1-2"], 160);
  assert.equal(counts["Tbn. 1-3"], 240);
  assert.equal(counts["Tuba"], 96);
  assert.equal(counts["Timp."], 2);
  assert.equal(counts["Perc."], 40);
  assert.equal(counts["Harp"], 32);
  assert.equal(counts["Vln. 1"], 272);
  assert.equal(counts["Vln. 2"], 128);
  assert.equal(counts["Vla."], 128);
  assert.equal(counts["Vc."], 96);
  assert.equal(counts["Cb."], 96);

  const flute = score.parts.find((part) => part.name === "Fl. 1");
  assert.deepEqual(flute.notes.slice(0, 5).map((note) => note.midi), [74, 77, 76, 73, 74]);

  const viola = score.parts.find((part) => part.name === "Vla.");
  const violaPitches = [...new Set(viola.notes.map((note) => note.midi))].sort((a, b) => a - b);
  assert.deepEqual(violaPitches, [40, 41, 45, 46, 48, 50, 52, 53, 57, 58, 62]);
  assert.deepEqual(viola.notes.slice(12, 14).map((note) => note.midi), [62, 57]);

  const perc = score.parts.find((part) => part.name === "Perc.");
  assert.deepEqual([...new Set(perc.notes.map((note) => note.midi))].sort((a, b) => a - b), [36, 38]);
  assert.equal(perc.drums, true);

  const timp = score.parts.find((part) => part.name === "Timp.");
  assert.deepEqual(timp.notes.map((note) => note.midi), [50, 50]);
});

test("tempo map follows the overture and instruments stay distinct", () => {
  const score = parseLilyPond(source);
  assert.deepEqual(score.tempoMap.map((point) => [point.beat, point.bpm]), [
    [0, 60],
    [320, 96],
    [384, 40],
  ]);
  assert.equal(score.sections[0].label, "Пепел");
  assert.equal(score.sections.find((section) => section.startBar === 17).label, "Тема Саурона");
  const seconds = beatsToSeconds(score.durationBeats, score.tempoMap);
  // 80 bars at 60, 16 bars at 96, 16 bars at 40.
  assert.ok(Math.abs(seconds - (320 + 40 + 96)) < 0.01);

  const voices = score.parts.map((part) => resolveInstrument(part.name, { drums: part.drums }));
  const byName = Object.fromEntries(score.parts.map((part, i) => [part.name, voices[i].ru]));
  assert.equal(byName["Picc."], "Пикколо");
  assert.equal(byName["Fl. 1"], "Флейта");
  assert.equal(byName["C. ingl."], "Английский рожок");
  assert.equal(byName["Hn. 1-2"], "Валторны");
  assert.equal(byName["B. cl."], "Бас-кларнет");
  assert.equal(byName["Cbn."], "Контрафагот");
  assert.equal(byName["Tbn. 1-3"], "Тромбон");
  assert.equal(byName["Vln. 1"], "Скрипка");
  assert.equal(byName["Cb."], "Контрабас");
  assert.equal(byName["Perc."], "Ударные");
  assert.equal(new Set(voices.filter((voice) => !voice.drums).map((voice) => voice.program)).size >= 12, true);
});

test("strict LilyPond references still parse", () => {
  const score = parseLilyPond(String.raw`
    \version "2.24.0"
    theme = \relative c'' { d4 f8 e cs4 d4 }
    \score {
      \new Staff \with { instrumentName = "Fl. 1" } \theme
      \layout { }
      \midi { }
    }
  `);
  assert.equal(score.parts[0].noteCount, 5);
  assert.deepEqual(score.parts[0].notes.map((note) => note.midi), [74, 77, 76, 73, 74]);
});

test("staccato, trailing dash, and tremolo suffixes keep written pitches", () => {
  const score = parseLilyPond(String.raw`
    \version "2.24.0"
    \language "english"
    ost16 = { d,16-. d-. d-. d- }
    timp = \fixed c' { d,1:32\pp }
    fl1 = \fixed c' { \ost16 \timp }
    \score {
      \new Staff \with { instrumentName = "Fl. 1" } \fl1
    }
  `);
  assert.equal(score.parts[0].noteCount, 5);
  assert.deepEqual(score.parts[0].notes.map((note) => note.midi), [38, 50, 50, 50, 38]);
  assert.equal(score.parts[0].notes[0].duration, 0.25);
  assert.equal(score.parts[0].notes[4].duration, 4);
  assert.equal(score.parts[0].notes[4].velocity, 48);
  assert.ok(score.parts[0].notes[0].articulations.includes("staccato"));
  assert.equal(score.parts[0].notes[4].tremolo, 32);
});

test("zimmer overture keeps digit part names and loads every staff", () => {
  const zimmer = readFileSync(new URL("./fixtures/sauron-overture-zimmer.ly", import.meta.url), "utf8");
  const score = parseLilyPond(zimmer);
  assert.deepEqual(score.parts.map((part) => part.name), [
    "Fl. 1", "Fl. 2", "Ob.", "C. ingl.", "Cl.", "B. cl.", "Bn.", "Cbn.",
    "Hn. 1-4", "Tpt.", "Tbn. 1-3", "Tuba",
    "Timp.", "Perc.",
    "Harp", "Cel.", "Pad",
    "Vln. 1", "Vln. 2", "Vla.", "Vc.", "Cb.",
  ]);
  const flute = score.parts.find((part) => part.name === "Fl. 1");
  assert.ok(flute.noteCount > 0);
  const timp = score.parts.find((part) => part.name === "Timp.");
  assert.ok(timp.noteCount > 0);
  assert.equal(timp.notes[0].midi, 38);
  const bassoon = score.parts.find((part) => part.name === "Bn.");
  assert.ok(bassoon.noteCount > 0);
});
