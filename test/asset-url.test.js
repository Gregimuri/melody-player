import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("production asset paths follow the GitHub Pages base", () => {
  const vite = readFileSync(new URL("../vite.config.js", import.meta.url), "utf8");
  const player = readFileSync(new URL("../src/player.js", import.meta.url), "utf8");
  const main = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  assert.match(vite, /base:\s*"\/melody-player\/"/);
  assert.match(player, /assetUrl\("spessasynth_processor\.min\.js"\)/);
  assert.match(player, /assetUrl\("soundfonts\/GeneralUser\.sf2"\)/);
  assert.match(main, /assetUrl\("scores\/sauron-overture\.ly"\)/);
  assert.doesNotMatch(player, /\.\/soundfonts\/GeneralUser\.sf2/);
  assert.doesNotMatch(main, /\.\/scores\/sauron-overture\.ly/);
});
