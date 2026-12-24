// Makes the PDFs in print/ that the Library's print buttons open, from courses.json and the Print* components in src/app.jsx.
// Run after node src/build.js: node src/pdfs.js   (needs Playwright with Chromium installed globally)
const fs = require("fs");
const os = require("os");
const path = require("path");
const crypto = require("crypto");
const { execSync } = require("child_process");
const root = path.join(__dirname, "..");
const { chromium } = require(execSync("npm root -g").toString().trim() + "/playwright");

const lib = path.join(os.tmpdir(), "bm-pdf-react");
if (!fs.existsSync(lib + "/node_modules/react-dom")) execSync(`npm install --prefix "${lib}" --ignore-scripts react@18.3.1 react-dom@18.3.1`);
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const START = 'ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(App, null));';
const app = read("app.js");
if (!app.includes(START)) throw new Error("app.js no longer ends with the line this script replaces");
const js = app.replace(START, "window.BM_PRINT = { printables, printPage };");
const courses = read("courses.json");
const out = path.join(root, "print");
fs.rmSync(out, { recursive: true, force: true });

(async () => {
  const browser = await chromium.launch();
  const openPage = async () => {
    const page = await browser.newPage();
    await page.setContent(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Bright Minds</title><style>${read("app.css")}</style></head><body><div id="root"></div></body></html>`);
    for (const m of ["react", "react-dom"]) await page.addScriptTag({ path: `${lib}/node_modules/${m}/umd/${m}.production.min.js` });
    await page.addScriptTag({ content: read("config.js") });
    await page.addScriptTag({ content: js });
    const files = await page.evaluate((raw) => {
      window.print = () => {};
      window.list = window.BM_PRINT.printables(JSON.parse(raw));
      return window.list.map((x) => x.file);
    }, courses);
    return { page, files };
  };
  const pages = await Promise.all([0, 1, 2, 3].map(openPage));
  const files = pages[0].files;
  let next = 0;
  await Promise.all(pages.map(async ({ page }) => {
    while (next < files.length) {
      const k = next++;
      const file = path.join(out, files[k] + ".pdf");
      fs.mkdirSync(path.dirname(file), { recursive: true });
      await page.evaluate((i) => window.BM_PRINT.printPage(window.list[i].title, window.list[i].page), k);
      await page.pdf({ path: file, format: "A4", preferCSSPageSize: true });
    }
  }));
  await browser.close();
  // A page left open since before a lesson got its own sheets still links to the old handout: give it the sheets instead of a 404.
  for (const c of JSON.parse(courses).courses) for (const it of c.items) {
    if (it.sheets && it.send) fs.copyFileSync(path.join(root, "sheets", it.sheets.file + ".pdf"), path.join(out, c.id, it.id + "-handout.pdf"));
  }
  fs.writeFileSync(path.join(out, "made-from.txt"), crypto.createHash("sha1").update(courses).digest("hex").slice(0, 8) + "\n");
  console.log("made", files.length, "PDFs");
})().catch((e) => { console.error(e); process.exit(1); });
