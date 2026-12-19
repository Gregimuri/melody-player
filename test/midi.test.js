import test from "node:test";
import assert from "node:assert/strict";
import { parseMidi } from "../src/midi.js";

function vlq(n) {
  const out = [n & 0x7f];
  n >>= 7;
  while (n) {
    out.push((n & 0x7f) | 0x80);
    n >>= 7;
  }
  return out.reverse();
}

test("MIDI reader keeps program and notes", () => {
  const track = [
    0x00, 0xff, 0x03, 0x04, 0x48, 0x61, 0x72, 0x70,
    0x00, 0xc0, 46,
    0x00, 0x90, 60, 90,
    ...vlq(480), 0x80, 60, 0,
    0x00, 0xff, 0x2f, 0x00,
  ];
  const bytes = Uint8Array.from([
    0x4d, 0x54, 0x68, 0x64, 0x00, 0x00, 0x00, 0x06,
    0x00, 0x00, 0x00, 0x01, 0x01, 0xe0,
    0x4d, 0x54, 0x72, 0x6b,
    (track.length >>> 24) & 255, (track.length >>> 16) & 255, (track.length >>> 8) & 255, track.length & 255,
    ...track,
  ]);
  const score = parseMidi(bytes);
  assert.equal(score.parts.length, 1);
  assert.equal(score.parts[0].name, "Harp");
  assert.equal(score.parts[0].program, 46);
  assert.equal(score.parts[0].notes[0].midi, 60);
  assert.equal(score.parts[0].notes[0].duration, 1);
});
