import { parseLilyPond } from "./lilypond.js";
import { parseMidi } from "./midi.js";
import { looksLikeOrchScore, parseOrchScore } from "./orchscore.js";
import { FAMILY_RU, familyRank } from "./instruments.js";
import { OrchestraPlayer } from "./player.js";

const player = new OrchestraPlayer();
const els = {
  status: document.getElementById("status"),
  title: document.getElementById("title"),
  section: document.getElementById("section"),
  play: document.getElementById("play"),
  pause: document.getElementById("pause"),
  stop: document.getElementById("stop"),
  file: document.getElementById("file"),
  seek: document.getElementById("seek"),
  time: document.getElementById("time"),
  duration: document.getElementById("duration"),
  volume: document.getElementById("volume"),
  rate: document.getElementById("rate"),
  rateLabel: document.getElementById("rateLabel"),
  parts: document.getElementById("parts"),
  partCount: document.getElementById("partCount"),
  meter: document.getElementById("meter"),
  soundingNow: document.getElementById("soundingNow"),
};

let seeking = false;

function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(total / 60);
  const s = String(total % 60).padStart(2, "0");
  return `${m}:${s}`;
}

function setStatus(text) {
  els.status.textContent = text;
}

function renderParts() {
  const groups = new Map();
  for (const part of player.parts) {
    const family = part.voice.family;
    if (!groups.has(family)) groups.set(family, []);
    groups.get(family).push(part);
  }
  const families = [...groups.keys()].sort((a, b) => familyRank(a) - familyRank(b));
  els.parts.innerHTML = families.map((family) => {
    const rows = groups.get(family).map((part) => {
      const silent = part.noteCount === 0;
      const sample = part.voice.sampleNote ? ` · ${part.voice.sampleNote}` : "";
      return `<article class="part ${silent ? "silent" : ""} ${part.mute ? "muted" : ""}" data-part="${part.index}">
        <div>
          <strong>${escapeHtml(part.name)}</strong>
          <span>${escapeHtml(part.voice.ru)} · программа ${part.voice.drums ? "ударные" : `${part.voice.bank ? `${part.voice.bank}:` : ""}${part.voice.program + 1}`}${escapeHtml(sample)}</span>
          <em>${silent ? "в этой партитуре молчит" : `${part.noteCount} нот`}</em>
        </div>
        <div class="partActions">
          <button type="button" data-mute="${part.index}" aria-pressed="${part.mute}">${part.mute ? "Вкл." : "Выкл."}</button>
          <button type="button" data-solo="${part.index}" aria-pressed="${part.solo}">Соло</button>
        </div>
      </article>`;
    }).join("");
    return `<section><h4>${FAMILY_RU[family] || "Партии"}</h4>${rows}</section>`;
  }).join("");
  const sounding = player.parts.filter((part) => part.noteCount > 0).length;
  els.partCount.textContent = `${player.parts.length} партий, звучат ${sounding}`;
}

function renderEmpty() {
  els.title.textContent = "Партитура не загружена";
  els.section.textContent = "Загрузите файл OrchScore, LilyPond или MIDI.";
  els.partCount.textContent = "—";
  els.parts.innerHTML = `<p class="emptyParts">Партий пока нет. Загрузите партитуру.</p>`;
  els.soundingNow.textContent = "Партитура ещё не загружена.";
  setTransport(false);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

async function showScore(score, title, loadedText) {
  score.title = title;
  await player.loadScore(score, title);
  els.title.textContent = score.title || title;
  els.section.textContent = loadedText;
  renderParts();
  setTransport(true);
  setStatus(`Загружено партий: ${score.parts.length}. Можно играть.`);
}

function setTransport(enabled) {
  els.play.disabled = !enabled || !player.ready;
  els.pause.disabled = !enabled || !player.ready;
  els.stop.disabled = !enabled || !player.ready;
}

function tickUi() {
  const duration = player.duration();
  const current = player.currentTime();
  els.time.textContent = formatTime(current);
  els.duration.textContent = formatTime(duration);
  if (!seeking && duration > 0) els.seek.value = String(Math.round((current / duration) * 1000));
  const section = player.currentSection();
  if (section) els.section.textContent = section;
  const rms = player.rms();
  els.meter.style.width = `${Math.min(100, rms * 280)}%`;
  const sounding = new Set(player.soundingParts());
  for (const node of els.parts.querySelectorAll(".part")) {
    node.classList.toggle("live", sounding.has(Number(node.dataset.part)));
  }
  const names = [...sounding].map((index) => {
    const part = player.parts[index];
    return part ? `${part.name} — ${part.voice.ru}` : "";
  }).filter(Boolean);
  els.soundingNow.textContent = names.length
    ? names.join(", ")
    : (!player.score
      ? "Партитура ещё не загружена."
      : (player.playing ? "Сейчас в партитуре пауза." : "Воспроизведение не запущено."));
  window.__orchestra = player.snapshot();
  requestAnimationFrame(tickUi);
}

els.parts.addEventListener("click", (event) => {
  const mute = event.target.closest("[data-mute]");
  const solo = event.target.closest("[data-solo]");
  if (mute) {
    const index = Number(mute.dataset.mute);
    player.setMute(index, !player.parts[index].mute);
    renderParts();
  }
  if (solo) {
    const index = Number(solo.dataset.solo);
    player.setSolo(index, !player.parts[index].solo);
    renderParts();
  }
});

els.play.addEventListener("click", async () => {
  try {
    await player.play();
    setStatus("Исполнение");
  } catch (error) {
    setStatus(error.message || "Не удалось начать воспроизведение");
  }
});
els.pause.addEventListener("click", () => {
  player.pause();
  setStatus("Пауза");
});
els.stop.addEventListener("click", () => {
  player.stop();
  setStatus("Остановлено");
});
els.file.addEventListener("change", async () => {
  const file = els.file.files?.[0];
  if (!file) return;
  try {
    if (/\.midi?$/i.test(file.name)) {
      const score = parseMidi(await file.arrayBuffer());
      await showScore(score, file.name, "Файл MIDI");
      setStatus(`MIDI: ${score.parts.length} партий.`);
      return;
    }
    const text = await file.text();
    if (looksLikeOrchScore(text, file.name)) {
      const score = parseOrchScore(text);
      await showScore(score, score.title || file.name, "Партитура OrchScore");
      return;
    }
    const score = parseLilyPond(text);
    await showScore(score, file.name, "Партитура LilyPond");
  } catch (error) {
    setStatus(error.message || "Не удалось прочитать файл");
  }
});
els.seek.addEventListener("input", () => {
  seeking = true;
  const duration = player.duration();
  els.time.textContent = formatTime((Number(els.seek.value) / 1000) * duration);
});
els.seek.addEventListener("change", () => {
  const duration = player.duration();
  player.seek((Number(els.seek.value) / 1000) * duration);
  seeking = false;
});
els.volume.addEventListener("input", () => player.setVolume(Number(els.volume.value)));
els.rate.addEventListener("input", () => {
  const rate = Number(els.rate.value);
  player.setRate(rate);
  els.rateLabel.textContent = `${Math.round(rate * 100)}%`;
});
document.addEventListener("keydown", (event) => {
  if (event.code === "Space" && event.target === document.body) {
    event.preventDefault();
    if (player.playing) player.pause();
    else player.play();
  }
});

tickUi();

renderEmpty();

player.init().then(() => {
  setStatus("Оркестр готов. Загрузите партитуру OrchScore, LilyPond или MIDI.");
}).catch((error) => {
  setStatus(error.message || "Оркестр не запустился");
});
