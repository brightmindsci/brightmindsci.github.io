// Run by .github/workflows/homework-alert.yml: finds homework answers, finished homework games and sign-ups the teacher hasn't been told about and notifies their phone.
// The log is public, so it must never print a name, a title or anything from the database.
const crypto = require("crypto");
const PROJECT = process.env.FB_PROJECT || "brightminds-3a9d6";
const TOKEN_URL = process.env.TOKEN_URL || "https://oauth2.googleapis.com/token";
const FCM = process.env.FCM_URL || "https://fcm.googleapis.com";
const DOCS = `${process.env.FS_URL || "https://firestore.googleapis.com"}/v1/projects/${PROJECT}/databases/(default)/documents`;

const str = (d, k) => ((d.fields || {})[k] || {}).stringValue || "";
const items = (d, k) => ((((((d || {}).fields || {})[k] || {}).arrayValue || {}).values) || []).map((v) => v.stringValue || "");
const flag = (d, k) => !!((d.fields || {})[k] || {}).booleanValue;
let pass = "";
async function call(url, method = "GET", body) {
  const r = await fetch(url, { method, headers: { authorization: "Bearer " + pass, "content-type": "application/json" }, body: body && JSON.stringify(body) });
  if (!r.ok && r.status !== 404) throw new Error("answer " + r.status);
  return r.status === 404 ? null : r.json();
}
async function signIn(key) {
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const head = enc({ alg: "RS256", typ: "JWT" }) + "." + enc({ iss: key.email, scope: "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging", aud: "https://oauth2.googleapis.com/token", iat: now - 30, exp: now + 600 });
  const sig = crypto.sign("RSA-SHA256", Buffer.from(head), key.key).toString("base64url");
  const r = await fetch(TOKEN_URL, { method: "POST", body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: head + "." + sig }) });
  if (!r.ok) throw new Error("the key was refused");
  pass = (await r.json()).access_token;
}
/* the last three days are enough: older answers were seen or told already */
const query = (from, field, op, value) => call(DOCS + ":runQuery", "POST", { structuredQuery: { from: [{ collectionId: from }], where: { fieldFilter: { field: { fieldPath: field }, op, value: { stringValue: value } } } } })
  .then((rows) => rows.map((x) => x.document).filter(Boolean));

async function main() {
  if (!process.env.HOMEWORK) return "not set up yet";
  let key;
  try { key = JSON.parse(process.env.HOMEWORK); } catch (e) { throw new Error("the secret HOMEWORK is not the text the app copies"); }
  await signIn(key);
  const phones = await query("push", "sid", "EQUAL", "teacher");
  /* lets the app show that this is running; games: the finished homework games already told, as "code/homework" */
  const robot = await call(`${DOCS}/push/robot`);
  let games = items(robot, "games");
  const mark = () => call(`${DOCS}/push/robot`, "PATCH", { fields: { sid: { stringValue: "robot" }, at: { stringValue: new Date().toISOString() }, games: { arrayValue: { values: games.slice(-400).map((x) => ({ stringValue: x })) } } } });
  await mark();
  if (!phones.length) return "no phone to tell";
  const since = new Date(Date.now() - 3 * 864e5).toISOString();
  const recent = (await Promise.all(["answers", "voice"].map((c) => query(c, "at", "GREATER_THAN", since)))).flat();
  const found = recent.filter((d) => !flag(d, "heard") && !flag(d, "told"));
  const by = new Map();
  found.forEach((d) => { const k = str(d, "sid"); by.set(k, [...(by.get(k) || []), d]); });
  let told = 0;
  const refused = new Set(); // only what the sending service answered: no names, no numbers of people
  const tell = async (list, data) => {
    let sent = 0;
    for (const p of phones) {
      const token = str(p, "token");
      if (!token) continue;
      const r = await fetch(`${FCM}/v1/projects/${PROJECT}/messages:send`, { method: "POST", headers: { authorization: "Bearer " + pass, "content-type": "application/json" }, body: JSON.stringify({ message: { token, data, webpush: { headers: { Urgency: "high", TTL: "259200" } } } }) });
      if (r.ok) sent++;
      else refused.add(r.status);
      if (r.status === 404) await fetch(`${DOCS}/push/${p.name.split("/").pop()}`, { method: "DELETE", headers: { authorization: "Bearer " + pass } }); // the app was removed from that phone
    }
    if (sent) told++;
    /* marked only once a phone has it, so a failed send is tried again; exists: don't bring back something deleted meanwhile */
    if (sent) await Promise.all(list.map((d) => call(`${DOCS}/${d.name.split("/documents/")[1]}?updateMask.fieldPaths=told&currentDocument.exists=true`, "PATCH", { fields: { told: { booleanValue: true } } }).catch(() => null)));
    return sent;
  };
  /* sign-ups first: someone is waiting to be called. The phone number stays in the app, off the lock screen. */
  const signups = (await query("signups", "at", "GREATER_THAN", since)).filter((d) => !flag(d, "done") && !flag(d, "told"));
  for (const d of signups) {
    const age = str(d, "age");
    const id = d.name.split("/").pop(), msg = id.startsWith("msg-"); // a question from the trial page, see MSG_ID in app.jsx
    await tell([d], { title: (msg ? "New message: " : "New sign-up: ") + str(d, "name") + (age ? ", " + age : ""), body: msg ? "Tap to read it and see the phone number." : "Tap to see the phone number and best times.", tag: "su-" + id, lang: "en", open: "signups" });
  }
  for (const [sid, list] of by) {
    const titles = [...new Set(list.map((d) => str(d, "title")).filter(Boolean))];
    await tell(list, { title: `${str(list[0], "name") || "A student"} sent homework`, body: titles.join(", ").slice(0, 200), tag: "ans-" + sid + "-" + list[0].name.split("/").pop(), lang: "en", open: "answers" });
  }
  /* a kid who won all the games of a homework: "2027-01/<homework>+games" in their tortoise's record */
  for (const d of await query("tort", "at", "GREATER_THAN", since)) {
    const code = d.name.split("/").pop();
    const fresh = items(d, "sent").filter((k) => k.endsWith("+games")).map((k) => code + "/" + k.split("/").pop()).filter((k) => !games.includes(k));
    if (!fresh.length) continue;
    const r = await call(`${DOCS}/students/${code}`);
    if (!r || !(await tell([], { title: `${str(r, "name") || "A student"} finished the games`, body: "All the homework games are done.", tag: "games-" + fresh[0].replace(/[^a-z0-9]+/gi, "-"), lang: "en", open: "games" }))) continue;
    games = [...games, ...fresh];
    await mark();
  }
  return refused.size ? "a phone refused it: " + [...refused].join(", ") : told ? "sent" : "nothing new, " + (recent.some((d) => flag(d, "told")) ? "an alert did go out in the last three days" : recent.length ? "homework was opened in the app before any alert" : "no homework in the last three days");
}
main().then((x) => console.log(x), (e) => { console.error("Failed: " + e.message); process.exitCode = 1; });
