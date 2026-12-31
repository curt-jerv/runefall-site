// The owner's page: sign in with Google, then see what was reported, remove posts, answer, or pause the whole board.
// Hiding this page is not what protects the forum: the database's rules refuse everybody but the owner's own account.
import { start } from "./assets/js/owner-signin.js";
const $ = id => document.getElementById(id);
const say = (t, bad) => { $("msg").textContent = t; $("msg").classList.toggle("bad", !!bad); };

function button(text, act) {
  const b = el("button", "flink", text); b.type = "button";
  b.addEventListener("click", async () => {
    b.disabled = true;
    try { await act(b); } catch (e) { say(e.status === 403 ? "This Google account is not the owner's." : "That did not work. Try again.", true); if (e.status !== 403) await refresh(); }
    b.disabled = false;
  });
  return b;
}
// Deleting asks once more on the same button
function deleter(text, act) {
  let sure = false;
  return button(text, async b => { if (!sure) { sure = true; b.textContent = "Tap again to delete"; setTimeout(() => { sure = false; b.textContent = text; }, 4000); return; } await act(); });
}
const gone = (box, i) => ({ delete: FORUM.name(box, i) });
const PAGE = 20; let last = null;

// A topic goes with all its replies; a report on any of them goes too
async function drop(box, p) {
  const all = box === "posts" ? await FORUM.ask({ from: [{ collectionId: "replies" }], limit: 200, where: { fieldFilter: { field: { fieldPath: "to" }, op: "EQUAL", value: FORUM.pack(p.id) } } }) : [];
  await FORUM.commit([gone(box, p.id), gone("reports", p.id), ...all.flatMap(r => [gone("replies", r.id), gone("reports", r.id)])]);
  say("Deleted."); await refresh();
}
async function fetchOne(box, i) {
  try { return FORUM.record(await FORUM.call(`/${box}/${i}`)); } catch (e) { if (e.status === 404) return null; throw e; }
}
function topic(p) {
  const a = el("article", "topic"); a.append(bubble(p, "fpost"));
  for (const r of p.replies || []) { const b = bubble(r, "freply"); b.append(deleter("Delete reply", () => drop("replies", r))); a.append(b); }
  const t = el("textarea"); t.maxLength = 2000; t.rows = 2; t.placeholder = "Answer as Runefall"; t.setAttribute("aria-label", "Answer as Runefall");
  const row = el("div", "frow");
  row.append(button("Send answer", async () => {
    if (t.value.trim().length < 3) { t.focus(); return; }
    await FORUM.send("replies", { name: "", text: t.value.trim(), dev: true, to: p.id }); say("Your answer is on the page."); await refresh();
  }), deleter("Delete post", () => drop("posts", p)));
  a.append(t, row); return a;
}
async function older() {
  const got = await FORUM.topics(PAGE, last);
  got.forEach(p => $("up").append(topic(p)));
  if (got.length) last = got[got.length - 1].at;
  $("older").hidden = got.length < PAGE;
}
async function refresh() {
  const [rep, paused] = await Promise.all([FORUM.call("/reports?pageSize=50"), fetchOne("settings", "paused")]);
  const bad = $("reported"), list = rep.documents ? rep.documents.map(d => FORUM.record(d)) : [];
  $("count").textContent = list.length + (rep.nextPageToken ? "+" : "");
  bad.textContent = ""; $("up").textContent = ""; last = null;
  for (const r of list) {
    const p = await fetchOne(r.box, r.id);
    if (!p) { await FORUM.commit([gone("reports", r.id)]); continue; }           // already deleted
    const a = el("article", "topic"), row = el("div", "frow");
    row.append(deleter("Delete", () => drop(r.box, p)), button("Keep it", async () => { await FORUM.commit([gone("reports", r.id)]); say("Kept."); await refresh(); }));
    a.append(bubble(p, "fpost"), row); bad.append(a);
  }
  if (!bad.firstChild) bad.append(el("p", "fempty", "Nothing is reported."));
  $("pause").textContent = ""; $("pause").append(el("span", "fto", paused ? "The board is paused: nobody can post." : "The board is open."),
    button(paused ? "Open it again" : "Pause the board", async () => {
      await FORUM.commit([paused ? gone("settings", "paused") : { update: { name: FORUM.name("settings", "paused"), fields: FORUM.fields({ on: true }) } }]);
      say(paused ? "The board is open." : "The board is paused."); await refresh();
    }));
  await older();
  if (!$("up").firstChild) $("up").append(el("p", "fempty", "Nothing is on the page yet."));
}

if (!FORUM.open) say("The forum is not set up yet.");
else {
  const door = start(FORUM, async user => {
    $("in").hidden = !!user; $("out").hidden = !user; $("desk").hidden = true;
    if (!user) { say(""); return; }
    try { await refresh(); $("desk").hidden = false; say(""); }
    catch (e) { say(e.status === 403 ? "This Google account is not the owner's. Sign out and pick the other one." : "The posts could not be loaded. Try again later.", true); }
  });
  $("in").addEventListener("click", () => door.in().catch(() => say("Sign-in did not finish. Allow the pop-up window and try again.", true)));
  $("out").addEventListener("click", door.out);
  $("older").addEventListener("click", () => older().catch(() => say("That did not work. Try again.", true)));
}
