// The public page: read, write, reply and report. A post shows at once; the owner removes bad ones on moderate.html.
(function () {
  const PAGE = 15, list = document.getElementById("topics"), more = document.getElementById("more"), form = document.getElementById("write");
  let last = null;
  if (!FORUM.open) { document.getElementById("closed").hidden = false; form.hidden = true; list.hidden = true; return; }

  function say(f, text, bad) { const s = f.querySelector(".fsay"); s.textContent = text; s.classList.toggle("bad", !!bad); }
  function wire(f, to, done) {
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const get = n => (f.elements[n] ? f.elements[n].value.trim() : "");
      if (get("website")) { say(f, "Thank you."); return; }                 // a box only a robot sees and fills in
      const text = get("text"), b = f.querySelector("button[type=submit]");
      if (text.length < 3) { say(f, "Write a few words first.", true); return; }
      if (/https?:|www\./i.test(text + get("name"))) { say(f, "Links are not allowed here. Please take the link out.", true); return; }
      if (/runefall|developer/i.test(get("name"))) { say(f, "Please pick another name.", true); return; }
      b.disabled = true; say(f, "Sending...");
      try {
        const post = { name: get("name"), text, dev: false };
        await FORUM.send(to ? "replies" : "posts", to ? { ...post, to } : { ...post, kind: get("kind") });
        f.elements.text.value = "";
        say(f, "Thank you. Your post is up.");
        setTimeout(() => { b.disabled = false; }, 15000);
        if (to) done({ ...post, at: new Date() }); else { last = null; await load(); }
      } catch (err) {
        say(f, err.status === 429 ? "The board is full for today. Please try again tomorrow." : err.status === 403 ? "The board is not taking posts right now." : "That did not go through. Please try again in a minute.", true);
        b.disabled = false;
      }
    });
  }
  // Report asks once more on the same button, then puts the post on the owner's list
  function shown(p, box, cls) {
    const b = bubble(p, cls); if (p.dev || !p.id) return b;
    const r = el("button", "flink freport", "Report"); r.type = "button"; let sure = false;
    r.addEventListener("click", async () => {
      if (!sure) { sure = true; r.textContent = "Tap again to report"; setTimeout(() => { if (!r.disabled) { sure = false; r.textContent = "Report"; } }, 4000); return; }
      r.disabled = true; r.textContent = "Reported";
      try { await FORUM.report(box, p.id); } catch (e) { if (e.status !== 403 && e.status !== 409) { r.disabled = false; sure = false; r.textContent = "Report"; } }
    });
    b.querySelector(".fhead").append(r);
    return b;
  }
  function topic(p) {
    const a = el("article", "topic"); a.append(shown(p, "posts", "fpost"));
    (p.replies || []).forEach(r => a.append(shown(r, "replies", "freply")));
    const b = el("button", "flink", "Reply"); b.type = "button";
    b.addEventListener("click", () => {
      const f = document.getElementById("replyform").content.firstElementChild.cloneNode(true);
      wire(f, p.id, r => f.before(shown(r, "replies", "freply"))); b.replaceWith(f); f.elements.text.focus();
    });
    a.append(b);
    return a;
  }
  async function load() {
    more.disabled = true;
    try {
      const got = await FORUM.topics(PAGE, last);
      if (!last) list.textContent = "";
      got.forEach(p => list.append(topic(p)));
      if (!last && !got.length) list.append(el("p", "fempty", "Nothing here yet. Be the first to write."));
      if (got.length) last = got[got.length - 1].at;
      more.hidden = got.length < PAGE;
    } catch (e) {
      if (!last) { list.textContent = ""; list.append(el("p", "fempty", "The posts could not be loaded just now. Please try again later.")); }
    }
    more.disabled = false;
  }
  wire(form); more.addEventListener("click", load); load();
})();
