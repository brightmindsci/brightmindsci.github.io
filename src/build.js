// Builds the site (index.html, app.js, app.css) at the repo root from src/app.jsx and src/styles.css.
// Run: node src/build.js
const fs = require("fs");
const crypto = require("crypto");
const { execSync } = require("child_process");
const G = execSync("npm root -g").toString().trim();
const ts = require(G + "/typescript");
const root = __dirname + "/..";
const out = root;

// The app shows the teacher the database rules to paste in the Firebase console (Business, Settings).
const src = fs.readFileSync(__dirname + "/app.jsx", "utf8").replace('"__RULES__"', () => JSON.stringify(fs.readFileSync(root + "/firestore.rules", "utf8")))
  .replace('"__NOTIFY__"', () => JSON.stringify(fs.readFileSync(__dirname + "/notify-script.js", "utf8")));
const sf = ts.createSourceFile("app.jsx", src, ts.ScriptTarget.Latest, true, ts.ScriptKind.JSX);
if (sf.parseDiagnostics.length) { console.error(sf.parseDiagnostics.map((d) => d.messageText + " @" + d.start).join("\n")); process.exit(1); }
const js = ts.transpileModule(src, { compilerOptions: { jsx: ts.JsxEmit.React, target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.None } }).outputText;

const baseCss = fs.readFileSync(__dirname + "/styles.css", "utf8");
const css = `/* Bright Minds */
html{-webkit-text-size-adjust:100%}
body{margin:0}
:root{padding-top:env(safe-area-inset-top,0px)}
img{max-width:100%}
[hidden]{display:none!important}
.teacher-link{margin-top:32px;text-align:center}
` + baseCss;

const hash = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 8);
fs.writeFileSync(out + "/app.js", js);
fs.writeFileSync(out + "/app.css", css);
if (!fs.existsSync(out + "/config.js")) { console.error("config.js is missing at the repo root"); process.exit(1); }
const cfg = fs.readFileSync(out + "/config.js", "utf8");
// courses.json: the lesson plans shown in Lessons → Library. Checked here so a broken edit fails the build.
const coursesPath = out + "/courses.json";
let coursesTag = "";
if (fs.existsSync(coursesPath)) {
  const raw = fs.readFileSync(coursesPath, "utf8");
  try { JSON.parse(raw); } catch (e) { console.error("courses.json is not valid JSON: " + e.message); process.exit(1); }
  coursesTag = `<script>window.BM_COURSES = "courses.json?v=${hash(raw)}";</script>\n`;
}

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Bright Minds</title>
<meta name="description" content="Cours d'anglais à Grand-Bassam pour enfants et adultes. Réservez un cours d'essai gratuit.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Bright Minds">
<meta property="og:locale" content="fr_FR">
<meta property="og:url" content="https://brightmindsci.github.io/">
<meta property="og:title" content="Bright Minds : cours d'anglais à Grand-Bassam">
<meta property="og:description" content="Enfants dès 3 ans et adultes. Réservez un cours d'essai gratuit.">
<meta property="og:image" content="https://brightmindsci.github.io/share.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Bright Minds, cours d'anglais, cours d'essai gratuit">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#F6F8FC" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0E1527" media="(prefers-color-scheme: dark)">
<script>try{var t=JSON.parse(localStorage.getItem("bm:theme"));if(t==="dark"||t==="light"){document.documentElement.dataset.theme=t;document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.content=t==="dark"?"#0E1527":"#F6F8FC"})}}catch(e){}</script>
<link rel="manifest" href="manifest.webmanifest?v=2">
<link rel="icon" type="image/png" href="icon-192.png?v=2">
<link rel="apple-touch-icon" href="apple-touch-icon.png?v=2">
<meta name="apple-mobile-web-app-title" content="Bright Minds">
<meta name="apple-mobile-web-app-capable" content="yes">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,700;1,9..40,400&family=Poppins:wght@700&display=swap">
<link rel="stylesheet" href="app.css?v=${hash(css)}">
</head>
<body>
<div id="root"><p class="boot">Opening Bright Minds...</p></div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js"></script>
${coursesTag}<script src="config.js?v=${hash(cfg)}"></script>
<script src="app.js?v=${hash(js)}"></script>
</body>
</html>
`;
fs.writeFileSync(out + "/index.html", html);
console.log("built: app.js", js.length, "bytes; app.css", css.length);

// Every Vocab word must have its recording, and every recording its file.
const voice = JSON.parse(fs.readFileSync(out + "/voice/voice.json", "utf8"));
require("./voice-texts.js")(coursesPath).forEach((x) => {
  if (!voice[x]) { console.error("no recording in voice/ for: " + x); process.exitCode = 1; }
});
Object.values(voice).forEach((f) => { if (!fs.existsSync(`${out}/voice/${f}.mp3`)) { console.error("missing voice/" + f + ".mp3"); process.exitCode = 1; } });
// Every lesson's own pages (sheets) must have its PDF and one preview picture per page.
JSON.parse(fs.readFileSync(coursesPath, "utf8")).courses.forEach((c) => c.items.forEach((it) => {
  if (!it.sheets) return;
  [`${it.sheets.file}.pdf`, ...((it.sheets.student || []).length ? [`${it.sheets.file}-student.pdf`] : []), ...it.sheets.pages.map((_, k) => `${it.sheets.file}-${k + 1}.webp`)].forEach((f) => {
    if (!fs.existsSync(out + "/sheets/" + f)) { console.error("missing sheets/" + f + " for " + it.title); process.exitCode = 1; }
  });
}));
// The PDFs in print/ are made from courses.json by src/pdfs.js; say so when they're out of date.
const stamp = out + "/print/made-from.txt";
const want = hash(fs.readFileSync(coursesPath, "utf8"));
if (!fs.existsSync(stamp) || fs.readFileSync(stamp, "utf8").trim() !== want) {
  console.error("The PDFs in print/ don't match courses.json. Run: node src/pdfs.js");
  process.exitCode = 1;
}
