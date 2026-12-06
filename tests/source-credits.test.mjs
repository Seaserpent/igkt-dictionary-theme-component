// SPDX-License-Identifier: MIT
//
// Every approved dictionary source is credited everywhere the credits are written.
//
// Svensson (1941) is an approved source. It dropped out when the v2 code was
// imported, and nothing failed. The first fix (ba7443f) then restored it in three
// of the five places and still missed the local preview and the exporter, which
// a second commit (bec3003, both in #12) had to add. The credits live in five
// hand-written places, so this test reads all five.
//
// To add a source: add it to APPROVED below and to each place the failure names.
// To remove one: Niclas must approve it, because the permissions behind some
// sources require the credit (Ezelius, Virittäjä).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { SOURCE_LABELS } from "../javascripts/discourse/lib/ordbok-sources.js";

const root = new URL("../", import.meta.url);
const read = (file) => readFile(new URL(file, root), "utf8");

// id in ordbok.json -> words every credit text must contain for that source.
const APPROVED = {
  wikidata: ["Wikidata"],
  "wiktionary-en": ["Wiktionary"],
  "fi.wikipedia": ["Finnish Wikipedia"],
  ohrvall: ["Öhrvall", "1916"],
  ezelius: ["Ezelius"],
  witcomb1883: ["Witcomb", "1883"],
  svensson1941: ["Svensson", "1941"],
  jeanb: ["JeanB"],
  virittaja: ["Virittäjä"],
};
// IGKT's own additions, not a published source; no credit line.
const OWN = ["niclas", "egen"];

function between(text, start, end, file) {
  const from = text.indexOf(start);
  assert.notEqual(from, -1, `${file}: could not find ${JSON.stringify(start)}; update tests/source-credits.test.mjs if the credits moved.`);
  const to = text.indexOf(end, from + start.length);
  assert.notEqual(to, -1, `${file}: could not find the end of the credits after ${JSON.stringify(start)}.`);
  return text.slice(from + start.length, to);
}

// The sources_note block in settings.yml runs until the next top-level key.
function settingsNote(settings) {
  const from = settings.search(/^sources_note:/m);
  assert.notEqual(from, -1, "settings.yml: no sources_note setting; update tests/source-credits.test.mjs if it moved.");
  const rest = settings.slice(from + "sources_note:".length);
  const next = rest.search(/^\S/m);
  return next === -1 ? rest : rest.slice(0, next);
}

async function creditPlaces() {
  const settings = await read("settings.yml");
  const harness = await read("harness/app.js");
  const exporter = await read("tools/export_data.py");
  const readme = await read("README.md");
  return {
    "settings.yml (sources_note default, shown on the forum)": settingsNote(settings),
    "harness/app.js (SOURCES_NOTE, local preview)": between(harness, "const SOURCES_NOTE = `", "`;", "harness/app.js"),
    "tools/export_data.py (POST1_INTRO, forum data topic)": between(exporter, 'POST1_INTRO = """', '"""', "tools/export_data.py"),
    "README.md (## Licence list)": between(readme, "## Licence", "\n## ", "README.md"),
  };
}

test("the source-id labels list exactly the approved sources", () => {
  const ids = Object.keys(SOURCE_LABELS).filter((id) => !OWN.includes(id)).sort();
  for (const id of Object.keys(APPROVED)) {
    assert.ok(ids.includes(id), `Approved source "${id}" is missing from SOURCE_LABELS in javascripts/discourse/lib/ordbok-sources.js.`);
  }
  for (const id of ids) {
    assert.ok(APPROVED[id], `Source "${id}" in ordbok-sources.js is not in APPROVED in tests/source-credits.test.mjs. Add it there and credit it in every place this test reads.`);
  }
});

test("every approved source is credited in every credit text", async () => {
  const places = await creditPlaces();
  const missing = [];
  for (const [place, text] of Object.entries(places)) {
    for (const [id, words] of Object.entries(APPROVED)) {
      for (const word of words) {
        if (!text.includes(word)) missing.push(`${place}: no "${word}" for source ${id}`);
      }
    }
  }
  assert.deepEqual(missing, [], "Credit missing. Copy the wording from settings.yml:\n" + missing.join("\n"));
});

test("the README source-id table lists every approved id", async () => {
  const readme = await read("README.md");
  for (const id of Object.keys(APPROVED)) {
    assert.match(readme, new RegExp("^\\| `" + id.replace(/[.]/g, "\\.") + "` \\|", "m"),
      `README.md: the source-id table has no row for \`${id}\`.`);
  }
});
