// The Questions & Feedback page (feedback.html) and the owner's page (moderate.html) both talk to one small Firebase database.
// PROJECT / KEY come from the Firebase console (Project settings). They are meant to be public: what a visitor may do is
// decided by the database's own rules (website/tools/forum/firestore.rules). While PROJECT is "" the page says it is not open yet.
const PROJECT = "runefall-forum", KEY = "AIzaSyAhKPYeoLTyeCYeFj0VDPJ23LUjdeM-fb4";

const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);       // practice copy: website/tools/forum/README.md
const FORUM = {
  open: LOCAL || !!PROJECT, local: LOCAL, key: KEY || "practice", project: PROJECT || "demo-runefall", token: null,
  path() { return `projects/${this.project}/databases/(default)/documents`; },
  async call(what, body, method) {
    const base = LOCAL ? "http://127.0.0.1:8080/v1/" : "https://firestore.googleapis.com/v1/";
    const headers = body ? { "Content-Type": "application/json" } : {};
    if (this.token) headers.Authorization = "Bearer " + await this.token();
    const r = await fetch(base + this.path() + what + (what.includes("?") ? "&" : "?") + "key=" + this.key,
      { method: method || (body ? "POST" : "GET"), headers, body: body && JSON.stringify(body) });
    if (!r.ok) { const e = new Error("database said " + r.status); e.status = r.status; throw e; }
    return r.json();
  },
  // A database record <-> a plain object
  pack(v) {
    if (v instanceof Date) return { timestampValue: v.toISOString() };
    if (Array.isArray(v)) return { arrayValue: { values: v.map(x => this.pack(x)) } };
    if (typeof v === "boolean") return { booleanValue: v };
    if (typeof v === "object") return { mapValue: { fields: this.fields(v) } };
    return { stringValue: String(v) };
  },
  fields(o) { return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, this.pack(v)])); },
  open_(v) {
    if ("timestampValue" in v) return new Date(v.timestampValue);
    if ("arrayValue" in v) return (v.arrayValue.values || []).map(x => this.open_(x));
    if ("mapValue" in v) return this.plain(v.mapValue.fields || {});
    return "booleanValue" in v ? v.booleanValue : v.stringValue;
  },
  plain(f) { return Object.fromEntries(Object.entries(f).map(([k, v]) => [k, this.open_(v)])); },
  record(d) { return { ...this.plain(d.fields || {}), id: d.name.split("/").pop() }; },
  async ask(q) { return (await this.call(":runQuery", { structuredQuery: q })).filter(r => r.document).map(r => this.record(r.document)); },
  // One page of topics, newest first, each with its replies, oldest first
  async topics(count, before) {
    const q = { from: [{ collectionId: "posts" }], orderBy: [{ field: { fieldPath: "at" }, direction: "DESCENDING" }], limit: count };
    if (before) q.startAt = { values: [this.pack(before)], before: false };
    const got = await this.ask(q);
    if (!got.length) return got;
    const rs = await this.ask({ from: [{ collectionId: "replies" }], limit: 200,
      where: { fieldFilter: { field: { fieldPath: "to" }, op: "IN", value: this.pack(got.map(p => p.id)) } } });
    rs.sort((x, y) => x.at - y.at);
    got.forEach(p => { p.replies = rs.filter(r => r.to === p.id); });
    return got;
  },
  name(box, id) { return `${this.path()}/${box}/${id}`; },
  commit(writes) { return this.call(":commit", { writes }); },
  // The time on a post is the database's own clock, never the visitor's
  send(box, post) {
    return this.commit([{ update: { name: this.name(box, crypto.randomUUID()), fields: this.fields(post) },
      updateTransforms: [{ fieldPath: "at", setToServerValue: "REQUEST_TIME" }], currentDocument: { exists: false } }]);
  },
  // One report a post is enough: the second is refused, which is fine
  report(box, id) { return this.commit([{ update: { name: this.name("reports", id), fields: this.fields({ box }) }, currentDocument: { exists: false } }]); },
};

// Words from visitors only ever go in as plain text, never as page code
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
const when = d => d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
function bubble(p, cls) {
  const b = el("div", cls + (p.dev ? " dev" : "")), h = el("div", "fhead");
  h.append(el("b", "", p.dev ? "Runefall" : p.name || "Wanderer"));
  if (p.dev) h.append(el("span", "tag", "Developer"));
  if (p.kind) h.append(el("span", "tag", p.kind));
  h.append(el("time", "", when(p.at)));
  b.append(h, el("p", "ftext", p.text));
  return b;
}
