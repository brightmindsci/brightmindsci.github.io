// Bright Minds: tells your phone when a student sends homework, or someone signs up or writes to you.
// Runs in your own Google account, once a minute. Keep it private: it holds the password that sends notifications.
function start() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("check").timeBased().everyMinutes(1).create();
  check();
  Logger.log("Done. You can close this page.");
}
var KEY = __KEY__;
var BASE = "https://firestore.googleapis.com/v1/projects/__PROJECT__/databases/(default)/documents";

function check() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  var props = PropertiesService.getScriptProperties(), now = Date.now();
  /* two hours back each time: a phone's clock can be off. After a failure it looks further back, up to three days. */
  var last = Number(props.getProperty("last")) || now;
  var since = new Date(Math.max(last - 2 * 3600e3, now - 3 * 864e5)).toISOString();
  var rows = UrlFetchApp.fetchAll(["answers", "voice", "signups"].map(function (c) { return ask(c, "at", "GREATER_THAN", since); })).map(read);
  var fresh = function (d) { return !flag(d, "heard") && !flag(d, "done") && !flag(d, "told"); };
  var work = rows[0].concat(rows[1]).filter(fresh), people = rows[2].filter(fresh), ok = true, phones = null;
  if (work.length || people.length) phones = read(UrlFetchApp.fetchAll([ask("push", "sid", "EQUAL", "teacher")])[0]).filter(function (p) { return str(p, "token"); });
  if (phones && phones.length) {
    people.forEach(function (d) {
      var id = idOf(d), msg = id.indexOf("msg-") === 0, age = str(d, "age");
      ok = tell(phones, [d], { title: (msg ? "New message: " : "New sign-up: ") + str(d, "name") + (age ? ", " + age : ""), body: msg ? "Tap to read it and see the phone number." : "Tap to see the phone number and best times.", tag: "su-" + id, lang: "en", open: "signups" }) && ok;
    });
    var by = {};
    work.forEach(function (d) { (by[str(d, "sid")] = by[str(d, "sid")] || []).push(d); });
    Object.keys(by).forEach(function (sid) {
      var list = by[sid], titles = list.map(function (d) { return str(d, "title"); }).filter(function (t, k, all) { return t && all.indexOf(t) === k; });
      ok = tell(phones, list, { title: (str(list[0], "name") || "A student") + " sent homework", body: titles.join(", ").slice(0, 200), tag: "ans-" + sid + "-" + idOf(list[0]), lang: "en", open: "answers" }) && ok;
    });
  }
  if (ok) props.setProperty("last", String(now));
  /* lets the app show that this is running */
  if (now - (Number(props.getProperty("shown")) || 0) > 9 * 60e3) {
    send(BASE + "/push/google", "patch", { fields: { sid: { stringValue: "google" }, at: { stringValue: new Date(now).toISOString() } } });
    props.setProperty("shown", String(now));
  }
  lock.releaseLock();
}

function tell(phones, list, data) {
  var sent = 0;
  phones.forEach(function (p) {
    var r = send("https://fcm.googleapis.com/v1/projects/__PROJECT__/messages:send", "post", { message: { token: str(p, "token"), data: data, webpush: { headers: { Urgency: "high", TTL: "259200" } } } });
    if (r === 200) sent++;
    if (r === 404) send(BASE + "/push/" + idOf(p), "delete"); // the app was removed from that phone
  });
  if (sent) list.forEach(function (d) { send(BASE + "/" + d.name.split("/documents/")[1] + "?updateMask.fieldPaths=told&currentDocument.exists=true", "patch", { fields: { told: { booleanValue: true } } }); });
  return sent > 0;
}
function str(d, k) { return ((d.fields || {})[k] || {}).stringValue || ""; }
function flag(d, k) { return !!((d.fields || {})[k] || {}).booleanValue; }
function idOf(d) { return d.name.split("/").pop(); }
function read(r) {
  if (r.getResponseCode() !== 200) throw new Error("The database answered " + r.getResponseCode());
  return JSON.parse(r.getContentText()).map(function (x) { return x.document; }).filter(Boolean);
}
function ask(from, field, op, value) {
  return { url: BASE + ":runQuery", method: "post", contentType: "application/json", headers: { Authorization: "Bearer " + pass() }, muteHttpExceptions: true,
    payload: JSON.stringify({ structuredQuery: { from: [{ collectionId: from }], where: { fieldFilter: { field: { fieldPath: field }, op: op, value: { stringValue: value } } } } }) };
}
function send(url, method, body) {
  var o = { method: method, contentType: "application/json", headers: { Authorization: "Bearer " + pass() }, muteHttpExceptions: true };
  if (body) o.payload = JSON.stringify(body);
  return UrlFetchApp.fetch(url, o).getResponseCode();
}
function pass() {
  var cache = CacheService.getScriptCache(), had = cache.get("pass");
  if (had) return had;
  var enc = function (x) { return Utilities.base64EncodeWebSafe(x).replace(/=+$/, ""); };
  var now = Math.floor(Date.now() / 1000), url = "https://oauth2.googleapis.com/token";
  var head = enc(JSON.stringify({ alg: "RS256", typ: "JWT" })) + "." + enc(JSON.stringify({ iss: KEY.email, scope: "https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging", aud: url, iat: now - 30, exp: now + 3000 }));
  var r = UrlFetchApp.fetch(url, { method: "post", payload: { grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: head + "." + enc(Utilities.computeRsaSha256Signature(head, KEY.key)) } });
  var got = JSON.parse(r.getContentText()).access_token;
  cache.put("pass", got, 2400);
  return got;
}
