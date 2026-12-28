// Every fixed text the site says aloud. build.js checks that each one has a recording in voice/voice.json.
// Run it alone to list the texts: node src/voice-texts.js
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "app.jsx"), "utf8");
const cut = (from, to) => { const i = src.indexOf(from); const j = src.indexOf(to, i); if (i < 0 || j < 0) throw new Error("voice-texts: can't find " + from); return src.slice(i, j + to.length); };
const practiceItems = new Function(cut("function practiceItems(", "\n}") + "\nreturn practiceItems;")();
const tests = new Function(cut("const KIDS_TEST = [", "\n];") + cut("const ADULT_TEST = [", "\n];") + "\nreturn [...KIDS_TEST, ...ADULT_TEST];")();
const voiceKey = (text) => String(text).replace(/_{2,}/g, "…").replace(/→/g, ",");
module.exports = function voiceTexts(coursesFile) {
  const { courses, wordLists } = JSON.parse(fs.readFileSync(coursesFile, "utf8"));
  const out = new Set();
  wordLists.forEach((w) => w.cards.forEach((c) => { out.add(c.en); if (c.ex) out.add(c.ex); }));
  courses.forEach((c) => c.items.forEach((it) => { if (it.send) practiceItems(it.send.notes).forEach((x) => out.add(x)); }));
  [...src.matchAll(/trialLessonNotes: ("(?:[^"\\]|\\.)*")/g)].forEach((m) => practiceItems(JSON.parse(m[1])).forEach((x) => out.add(x)));
  tests.forEach((q) => out.add(q.say || q.q.replace("___", "blank")));
  /* the praise at the end of a game */
  new Function(cut("const PRAISE = [", "];") + "\nreturn PRAISE;")().concat("You win!", "So close!").forEach((x) => out.add(x));
  return [...out].map(voiceKey);
};
if (require.main === module) console.log(module.exports(path.join(__dirname, "..", "courses.json")).join("\n"));
