/** Standard MIDI file reader for Type 0 and Type 1 files. */

import { GM_PROGRAMS } from "./instruments.js";

export function parseMidi(buffer) {
  const data = buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : buffer;
  if (data.length < 14 || String.fromCharCode(...data.slice(0, 4)) !== "MThd") {
    throw new Error("Это не MIDI-файл");
  }
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const headerLen = view.getUint32(4);
  const format = view.getUint16(8);
  const trackCount = view.getUint16(10);
  const division = view.getUint16(12);
  if (format > 1) throw new Error("Поддерживаются MIDI Type 0 и Type 1");
  if (division & 0x8000) throw new Error("MIDI с SMPTE-временем не поддерживается");

  let offset = 8 + headerLen;
  const tracks = [];
  for (let t = 0; t < trackCount; t += 1) {
    if (offset + 8 > data.length) break;
    const id = String.fromCharCode(...data.slice(offset, offset + 4));
    const len = view.getUint32(offset + 4);
    offset += 8;
    if (id !== "MTrk") {
      offset += len;
      continue;
    }
    tracks.push(readTrack(data, offset, len));
    offset += len;
  }

  const ticksPerBeat = division || 480;
  const tempos = [{ tick: 0, bpm: 120 }];
  const partsByKey = new Map();

  for (const track of tracks) {
    let tick = 0;
    let running = 0;
    let trackName = track.name || "";
    const active = new Map();
    let i = 0;
    const bytes = track.bytes;
    while (i < bytes.length) {
      const delta = readVlq(bytes, i);
      tick += delta.value;
      i = delta.next;
      let status = bytes[i];
      if (status < 0x80) {
        status = running;
      } else {
        i += 1;
        if (status < 0xf0) running = status;
      }
      if (status === 0xff) {
        const meta = bytes[i];
        i += 1;
        const size = readVlq(bytes, i);
        i = size.next;
        const payload = bytes.slice(i, i + size.value);
        i += size.value;
        if (meta === 0x03 || meta === 0x04) trackName = decodeText(payload) || trackName;
        if (meta === 0x51 && payload.length === 3) {
          const us = (payload[0] << 16) | (payload[1] << 8) | payload[2];
          tempos.push({ tick, bpm: 60000000 / us });
        }
        if (meta === 0x2f) break;
        continue;
      }
      if (status === 0xf0 || status === 0xf7) {
        const size = readVlq(bytes, i);
        i = size.next + size.value;
        continue;
      }
      const cmd = status & 0xf0;
      const channel = status & 0x0f;
      if (cmd === 0xc0 || cmd === 0xd0) {
        const value = bytes[i];
        i += 1;
        if (cmd === 0xc0) {
          const part = ensurePart(partsByKey, trackName, channel, track.index);
          part.program = value;
        }
        continue;
      }
      if (cmd === 0x80 || cmd === 0x90 || cmd === 0xa0 || cmd === 0xb0 || cmd === 0xe0) {
        const a = bytes[i];
        const b = bytes[i + 1];
        i += 2;
        if (cmd === 0x90 && b > 0) {
          const key = `${channel}:${a}`;
          const stack = active.get(key) || [];
          stack.push({ tick, velocity: b, channel, trackName, programHint: null });
          active.set(key, stack);
        } else if (cmd === 0x80 || (cmd === 0x90 && b === 0)) {
          const key = `${channel}:${a}`;
          const stack = active.get(key) || [];
          const start = stack.pop();
          if (!start) continue;
          const part = ensurePart(partsByKey, start.trackName || trackName, channel, track.index);
          part.notes.push({
            beat: start.tick / ticksPerBeat,
            duration: Math.max(0.05, (tick - start.tick) / ticksPerBeat),
            midi: a,
            velocity: start.velocity,
            drum: channel === 9,
          });
          part.drums = channel === 9;
        }
        continue;
      }
      break;
    }
  }

  tempos.sort((a, b) => a.tick - b.tick);
  const tempoMap = [];
  for (const tempo of tempos) {
    const beat = tempo.tick / ticksPerBeat;
    const last = tempoMap[tempoMap.length - 1];
    if (last && Math.abs(last.beat - beat) < 1e-6) last.bpm = tempo.bpm;
    else tempoMap.push({ beat, bpm: tempo.bpm, label: "" });
  }

  const parts = [...partsByKey.values()]
    .filter((part) => part.notes.length)
    .map((part, index) => ({
      id: `midi-${index}`,
      name: part.name,
      section: part.drums ? "Percussion" : null,
      drums: part.drums,
      program: part.program,
      notes: part.notes.sort((a, b) => a.beat - b.beat),
      noteCount: part.notes.length,
    }));

  if (!parts.length) throw new Error("В MIDI нет нот");
  const durationBeats = Math.max(...parts.flatMap((p) => p.notes.map((n) => n.beat + n.duration)));
  return {
    format: "midi",
    title: "MIDI",
    parts,
    tempoMap,
    durationBeats,
  };
}

function ensurePart(map, trackName, channel, trackIndex) {
  const key = `${trackIndex}:${channel}`;
  if (!map.has(key)) {
    const gm = channel === 9 ? "Ударные" : GM_PROGRAMS[0];
    map.set(key, {
      name: trackName || `Канал ${channel + 1}`,
      program: channel === 9 ? 0 : 0,
      drums: channel === 9,
      notes: [],
      fallback: gm,
    });
  }
  const part = map.get(key);
  if (trackName && (part.name.startsWith("Канал ") || !part.name)) part.name = trackName;
  return part;
}

function readTrack(data, offset, len) {
  const bytes = data.slice(offset, offset + len);
  let name = "";
  // Lightweight scan for the first track/instrument name.
  let i = 0;
  let running = 0;
  while (i < bytes.length) {
    const delta = readVlq(bytes, i);
    i = delta.next;
    let status = bytes[i];
    if (status < 0x80) status = running;
    else {
      i += 1;
      if (status < 0xf0) running = status;
    }
    if (status === 0xff) {
      const meta = bytes[i];
      i += 1;
      const size = readVlq(bytes, i);
      i = size.next;
      if ((meta === 0x03 || meta === 0x04) && !name) name = decodeText(bytes.slice(i, i + size.value));
      i += size.value;
      if (meta === 0x2f) break;
      continue;
    }
    if (status === 0xf0 || status === 0xf7) {
      const size = readVlq(bytes, i);
      i = size.next + size.value;
      continue;
    }
    const cmd = status & 0xf0;
    if (cmd === 0xc0 || cmd === 0xd0) i += 1;
    else i += 2;
  }
  return { bytes, name, index: offset };
}

function readVlq(bytes, i) {
  let value = 0;
  while (i < bytes.length) {
    const b = bytes[i];
    i += 1;
    value = (value << 7) | (b & 0x7f);
    if ((b & 0x80) === 0) break;
  }
  return { value, next: i };
}

function decodeText(bytes) {
  try {
    return new TextDecoder("utf-8").decode(bytes).replace(/\0/g, "").trim();
  } catch {
    return "";
  }
}
