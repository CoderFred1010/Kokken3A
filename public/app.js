(() => {
  const C = window.CONTENT;
  const TABS = ["hjem", "rengoering", "koeleskab", "affald", "kalender", "kasse", "regler"];
  const ICONS = { hjem: "🏠", rengoering: "🧽", regler: "📋", koeleskab: "🧊", affald: "♻️", kalender: "📅", kasse: "💰" };

  // ---------- Sprog ----------
  let lang = "da";
  try { lang = localStorage.getItem("lang") || (navigator.language.startsWith("da") ? "da" : "en"); } catch {}
  if (!["da", "en"].includes(lang)) lang = "da";
  const t = (section) => C[section][lang];
  const pick = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v[lang] : v);
  const locale = () => (lang === "da" ? "da-DK" : "en-GB");

  // ---------- Hjælpere ----------
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (sel, root = document) => root.querySelector(sel);
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };

  const parseYMD = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const mondayOf = (d) => addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -((d.getDay() + 6) % 7));
  function isoWeek(d) {
    const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    x.setUTCDate(x.getUTCDate() + 4 - (x.getUTCDay() || 7));
    const y0 = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
    return Math.ceil(((x - y0) / 86400000 + 1) / 7);
  }
  const fmtShort = (d) => d.toLocaleDateString(locale(), { day: "numeric", month: "short" });
  function formatDate(dateStr) {
    return parseYMD(dateStr).toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  }

  // ---------- Rengøringsrotation ----------
  const CL = C.cleaning;
  const anchor = parseYMD(CL.anchorMonday);
  const toKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  // Standardpauser fra content.js (perioder) omsat til en liste af mandage.
  function defaultPauses() {
    const out = [];
    for (const [a, b] of CL.pauses) {
      for (let w = mondayOf(parseYMD(a)); w <= parseYMD(b); w = addDays(w, 7)) out.push(toKey(w));
    }
    return out;
  }
  // Pauser kan rettes fra siden (settings.pauses); ellers bruges standarden.
  let pauseCache = { src: undefined, set: null };
  function pauseSet() {
    const src = settings.pauses;
    if (pauseCache.set && pauseCache.src === src) return pauseCache.set;
    pauseCache = { src, set: new Set(src || defaultPauses()) };
    return pauseCache.set;
  }
  const isPaused = (monday) => pauseSet().has(toKey(monday));

  // Returnerer gruppe-index (0-baseret), -1 ved pause, null før start.
  function groupForWeek(monday) {
    if (monday < anchor) return null;
    if (isPaused(monday)) return -1;
    let count = 0;
    for (let w = new Date(anchor); w < monday; w = addDays(w, 7)) if (!isPaused(w)) count++;
    return count % groups().length;
  }
  function nextActiveMonday(from) {
    let w = mondayOf(from);
    for (let i = 0; i < 60 && isPaused(w); i++) w = addDays(w, 7);
    return w;
  }
  function roomsLabel(g) {
    const inactive = g.inactive || [];
    return g.rooms.map((r) => (inactive.includes(r) ? `(${r})` : String(r))).join(", ");
  }

  // ---------- Indstillinger der kan rettes (køleskab, grupper) ----------
  const settings = {};
  const groups = () => settings.groups || CL.groups;
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const weekOverride = (monday) => (settings.weeks || {})[ymd(monday)] || null;
  // Hvem gør rent i en given uge: en evt. bytning, ellers gruppens aktive medlemmer.
  function weekRooms(monday, gi) {
    const o = weekOverride(monday);
    if (o) return o.rooms;
    const g = groups()[gi];
    return g.rooms.filter((n) => !(g.inactive || []).includes(n));
  }
  function weekRoomsLabel(monday, gi) {
    return weekOverride(monday) ? weekRooms(monday, gi).join(", ") : roomsLabel(groups()[gi]);
  }
  const fridgeData = () => settings.fridges || { fridges: C.koeleskab.fridges, extraFreezer: C.koeleskab.extraFreezer };

  async function loadSettings() {
    try {
      const res = await fetch("/api/settings");
      if (res.ok) Object.assign(settings, await res.json());
    } catch {}
    renderHjem();
    renderRengoering();
    renderKoeleskab();
  }

  // Fælles redigeringsvindue med køkkenkode. save(form, code) returnerer HTTP-status.
  function openEditor({ title, body, save }) {
    const k = t("kalender");
    const box = $("#modal");
    const draw = (error, keep) => {
      const hasCode = !!getCode();
      box.innerHTML = `
        <form class="modal-card form" role="dialog" aria-modal="true" aria-label="${esc(title)}">
          <h2>${esc(title)}</h2>
          ${error ? `<p class="flash flash-err">${esc(error)}</p>` : ""}
          ${body}
          ${hasCode ? "" : `<label>${esc(k.code)}<input type="password" name="code" autocomplete="off" required></label>`}
          <div class="form-actions">
            <button class="btn" type="submit">${esc(k.update)}</button>
            <button class="btn btn-ghost" type="button" data-close>${esc(k.cancel)}</button>
          </div>
        </form>`;
      const form = box.querySelector("form");
      // Behold det brugeren skrev, hvis vinduet tegnes igen efter en fejl
      if (keep) {
        const vals = {};
        for (const [n, v] of keep) (vals[n] = vals[n] || []).push(String(v));
        for (const el of form.elements) {
          if (!el.name || el.name === "code") continue;
          if (el.type === "checkbox") el.checked = (vals[el.name] || []).includes(el.value);
          else if (vals[el.name]) el.value = vals[el.name][0];
        }
      }
      box.querySelector("[data-close]").addEventListener("click", close);
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const code = String(fd.get("code") || "") || getCode();
        form.querySelector("button[type=submit]").disabled = true;
        let status = 0;
        try { status = await save(fd, code); } catch {}
        if (status === 200) {
          setCode(code);
          close();
          renderHjem(); renderRengoering(); renderKoeleskab();
          return;
        }
        if (status === 401) clearCode();
        draw(status === 401 ? k.wrongCode : status === 400 ? k.invalid : k.error, [...fd.entries()]);
      });
      const first = error === 401 || (error && !getCode()) ? form.elements.code : form.querySelector("input, select");
      if (first) first.focus();
    };
    const close = () => { box.hidden = true; box.innerHTML = ""; };
    box.onclick = (e) => { if (e.target === box) close(); };
    box.onkeydown = (e) => { if (e.key === "Escape") close(); };
    box.hidden = false;
    draw();
  }

  // ---------- Møder (API) ----------
  let meetings = null;
  let meetingsError = false;

  let pastMeetings = [];
  const findMeeting = (id) => [...(meetings || []), ...pastMeetings].find((m) => String(m.id) === String(id));

  async function loadMeetings() {
    try {
      const res = await fetch("/api/meetings?all=1");
      if (!res.ok) throw new Error(res.status);
      const all = await res.json();
      const todayKey = ymd(new Date());
      meetings = all.filter((m) => m.date >= todayKey);
      pastMeetings = all.filter((m) => m.date < todayKey).reverse(); // nyeste først
      meetingsError = false;
    } catch {
      meetings = [];
      pastMeetings = [];
      meetingsError = true;
    }
    renderHjem();
    renderKalender();
  }

  function getCode() { try { return sessionStorage.getItem("kitchenCode") || ""; } catch { return ""; } }
  function setCode(c) { try { sessionStorage.setItem("kitchenCode", c); } catch {} }
  function clearCode() { try { sessionStorage.removeItem("kitchenCode"); } catch {} }

  // ---------- Rendering ----------
  const section = (k) => $(`#tab-${k}`);

  function renderNav() {
    const ui = t("ui");
    $("#tabs").innerHTML = TABS.map(
      (k) => `<a href="#${k}" data-tab="${k}"><span aria-hidden="true">${ICONS[k]}</span> ${esc(ui.tabs[k])}</a>`
    ).join("");
    $("#footer").textContent = ui.footer;
    $("#lang-toggle").textContent = lang === "da" ? "EN" : "DA";
    document.documentElement.lang = lang;
  }

  function meetingWhen(m) {
    const k = t("kalender");
    return m.time
      ? `${esc(formatDate(m.date))} ${esc(k.at)} ${esc(m.time)}`
      : `${esc(formatDate(m.date))} · <span class="tbd">${esc(k.timeTbd)}</span>`;
  }
  const dateBadge = (m) => {
    const d = parseYMD(m.date);
    return `<div class="date-badge"><span class="day">${d.getDate()}</span><span class="mon">${esc(d.toLocaleDateString(locale(), { month: "short" }).replace(".", ""))}</span></div>`;
  };

  // Et møde i en liste: kun titel og tid. Klik åbner detaljer med noter.
  function meetingCard(m, { past = false } = {}) {
    const k = t("kalender");
    return `
      <button type="button" class="meeting meeting-click ${past ? "past" : ""}" data-id="${m.id}">
        ${dateBadge(m)}
        <div class="meeting-body">
          <h3>${esc(m.title)}</h3>
          <p class="muted">${meetingWhen(m)}</p>
        </div>
        <span class="meeting-more">${m.note ? `<span class="chip">📝 ${esc(k.notes)}</span>` : ""}<span class="chev" aria-hidden="true">›</span></span>
      </button>`;
  }

  function openMeetingDetail(id) {
    const m = findMeeting(id);
    if (!m) return;
    const k = t("kalender");
    const box = $("#modal");
    box.innerHTML = `
      <div class="modal-card meeting-detail" role="dialog" aria-modal="true" aria-label="${esc(m.title)}">
        <div class="detail-head">${dateBadge(m)}<div><h2>${esc(m.title)}</h2><p class="muted">${meetingWhen(m)}</p></div></div>
        <h3>📝 ${esc(k.notes)}</h3>
        ${m.note ? `<div class="detail-notes">${esc(m.note)}</div>` : `<p class="muted">${esc(k.noNotes)}</p>`}
        <div class="form-actions">
          <button class="btn" type="button" data-edit>✎ ${esc(k.editNotes)}</button>
          <button class="btn btn-ghost" type="button" data-close>${esc(k.close)}</button>
        </div>
      </div>`;
    const close = () => { box.hidden = true; box.innerHTML = ""; };
    box.onclick = (e) => { if (e.target === box) close(); };
    box.onkeydown = (e) => { if (e.key === "Escape") close(); };
    box.querySelector("[data-close]").addEventListener("click", close);
    box.querySelector("[data-edit]").addEventListener("click", () => {
      close();
      editing = m;
      flash = null;
      if (location.hash !== "#kalender") location.hash = "#kalender";
      renderKalender();
      const form = $("#create-box");
      form.scrollIntoView({ behavior: "smooth", block: "start" });
      form.querySelector("textarea[name=note]").focus();
    });
    box.hidden = false;
    box.querySelector("[data-edit]").focus();
  }

  function cleaningNowHtml() {
    const h = t("hjem");
    const ui = t("ui");
    const monday = mondayOf(new Date());
    const gi = groupForWeek(monday);
    if (gi === -1) {
      const back = nextActiveMonday(monday);
      return `<p class="big-line">${esc(h.cleaningPaused)} 🎄</p>
        <p class="muted">${esc(h.resumes)}: ${esc(ui.week)} ${isoWeek(back)} (${esc(fmtShort(back))}) – ${esc(ui.group)} ${groupForWeek(back) + 1}</p>`;
    }
    if (gi === null) return "";
    return `<p class="big-line"><span class="group-badge g${gi + 1}">${esc(ui.group)} ${gi + 1}</span></p>
      <p class="muted">${esc(ui.room)}: ${esc(weekRoomsLabel(monday, gi))} · ${esc(ui.week)} ${isoWeek(monday)}</p>`;
  }

  function renderHjem() {
    const h = t("hjem");
    const ui = t("ui");
    let next;
    if (meetings === null) next = `<p class="muted">${esc(t("kalender").loading)}</p>`;
    else if (meetings.length === 0) next = `<p class="muted">${esc(meetingsError ? t("kalender").error : h.noMeeting)}</p>`;
    else next = meetings.slice(0, 2).map((m) => meetingCard(m)).join("");

    section("hjem").innerHTML = `
      <h1>${esc(h.title)}</h1>
      <p class="lead">${esc(h.intro)}</p>
      <div class="two-col">
        <div class="card">
          <h2>🧽 ${esc(h.cleaningNow)}</h2>
          ${cleaningNowHtml()}
          <a class="btn btn-ghost" href="#rengoering">${esc(h.seeCleaning)} →</a>
        </div>
        <div class="card highlight">
          <h2>📅 ${esc(h.nextMeeting)}</h2>
          ${next}
          <a class="btn" href="#kalender">${esc(h.seeCalendar)} →</a>
        </div>
      </div>
      ${C.hjem.contacts.length ? `
      <h2>${esc(h.contacts)}</h2>
      <div class="contacts">
        ${C.hjem.contacts.map((c) => `<div class="contact"><strong>${esc(c.name)}</strong><span class="muted">${esc(pick(c.what))}</span></div>`).join("")}
      </div>` : ""}
      <h2>${esc(h.quick)}</h2>
      <div class="quick-grid">
        ${TABS.filter((k) => k !== "hjem").map((k) => `
          <a class="quick" href="#${k}"><span class="quick-icon" aria-hidden="true">${ICONS[k]}</span>${esc(ui.tabs[k])}</a>`).join("")}
      </div>`;
  }

  let weeksShown = 12; // antal uger i rengøringsoversigten

  function renderRengoering() {
    const r = CL[lang];
    const ui = t("ui");
    const G = groups();
    const monday = mondayOf(new Date());

    // Én boks pr. uge: denne uge, næste uge, osv.
    const cards = [];
    for (let i = 0; i < weeksShown; i++) {
      const w = addDays(monday, 7 * i);
      const gi = groupForWeek(w);
      const label = i === 0 ? r.thisWeek : i === 1 ? r.nextWeek : `${ui.week} ${isoWeek(w)}`;
      const cls = gi === -1 ? "paused" : gi === null ? "" : `g${gi + 1}`;
      const swapped = !!weekOverride(w);
      const body = gi === -1
        ? `<div class="wk-group">${esc(r.paused)} 🎄</div><div class="wk-rooms">${esc(r.noCleaning)}</div>`
        : gi === null ? ""
        : `<div class="wk-group">${esc(ui.group)} ${gi + 1}${swapped ? ` <span class="wk-swapped">⇄ ${esc(r.swapped)}</span>` : ""}</div>
           <div class="wk-rooms">${esc(weekRoomsLabel(w, gi))}</div>`;
      const editable = gi !== null;
      cards.push(`<div class="wk-card ${cls} ${i === 0 ? "current" : ""} ${swapped ? "is-swapped" : ""}">
          <div class="wk-top"><span class="wk-label">${esc(label)}</span>${i < 2 ? `<span class="wk-num">${esc(ui.week)} ${isoWeek(w)}</span>` : ""}</div>
          ${body}
          <div class="wk-dates">${esc(fmtShort(w))} – ${esc(fmtShort(addDays(w, 6)))}</div>
          ${editable ? `<button type="button" class="wk-edit" data-week="${ymd(w)}" title="${esc(r.editWeek)}" aria-label="${esc(r.editWeek)}: ${esc(ui.week)} ${isoWeek(w)}">✎</button>` : ""}
        </div>`);
    }

    const done = new Set(store.get("checklist", []));
    let total = 0;
    CL.checklistSections.forEach((s) => (total += s.items.length));

    section("rengoering").innerHTML = `
      <h1>${esc(r.title)}</h1>
      <p class="lead">${esc(r.intro)}</p>

      <div class="card">
        <h2>${esc(r.schedule)}</h2>
        <div class="wk-grid">${cards.join("")}</div>
        <button class="btn btn-ghost" type="button" id="wk-more">${esc(r.showMore)}</button>
      </div>

      <div class="card">
        <div class="cal-head">
          <h2>${esc(r.groups)}</h2>
          <button class="btn btn-ghost" type="button" id="edit-groups">✎ ${esc(r.editGroups)}</button>
        </div>
        <label class="find">${esc(r.findGroup)}
          <input type="search" inputmode="numeric" id="group-search" placeholder="${esc(r.roomPlaceholder)}">
        </label>
        <p id="group-result" class="muted" aria-live="polite"></p>
        <div class="groups">
          ${G.map((g, i) => `<div class="group" data-rooms="${g.rooms.join(" ")}"><span class="group-badge g${i + 1}">${esc(ui.group)} ${i + 1}</span><span>${esc(roomsLabel(g))}</span></div>`).join("")}
        </div>
        <p class="muted small-note">${esc(r.inactiveNote)}</p>
      </div>

      <div class="card">
        <div class="checklist-head">
          <h2>${esc(r.checklist)}</h2>
          <span class="muted" id="cl-progress">${done.size} / ${total} ${esc(r.progress)}</span>
        </div>
        <p class="muted">${esc(r.checklistNote)}</p>
        ${CL.checklistSections.map((s, si) => `
          <h3 class="cl-heading"><span aria-hidden="true">${s.icon}</span> ${esc(pick(s.heading))}</h3>
          <ul class="checklist">
            ${s.items.map((it, ii) => {
              const id = `${si}-${ii}`;
              return `<li><label><input type="checkbox" data-id="${id}" ${done.has(id) ? "checked" : ""}><span>${esc(pick(it))}</span></label></li>`;
            }).join("")}
          </ul>`).join("")}
        <button class="btn btn-ghost" type="button" id="cl-reset">${esc(r.reset)}</button>
      </div>`;

    section("rengoering").querySelectorAll(".checklist input").forEach((cb) =>
      cb.addEventListener("change", () => {
        const s = new Set(store.get("checklist", []));
        cb.checked ? s.add(cb.dataset.id) : s.delete(cb.dataset.id);
        store.set("checklist", [...s]);
        $("#cl-progress").textContent = `${s.size} / ${total} ${r.progress}`;
      })
    );
    $("#cl-reset").addEventListener("click", () => { store.set("checklist", []); renderRengoering(); });
    $("#wk-more").addEventListener("click", () => { weeksShown += 12; renderRengoering(); });
    section("rengoering").querySelectorAll(".wk-edit").forEach((b) => b.addEventListener("click", () => openWeekEditor(b.dataset.week)));
    $("#edit-groups").addEventListener("click", openGroupEditor);
    $("#group-search").addEventListener("input", (e) => {
      const q = e.target.value.trim();
      const els = section("rengoering").querySelectorAll(".group");
      let found = -1;
      els.forEach((g, i) => {
        const hit = q.length >= 2 && g.dataset.rooms.split(" ").some((n) => n === q || (q.length === 2 && n.endsWith(q)));
        g.classList.toggle("hit", hit);
        if (hit && found === -1) found = i;
      });
      $("#group-result").textContent = !q ? "" : found >= 0 ? `${r.yourGroup} ${found + 1}.` : q.length >= 2 ? r.noGroup : "";
    });
  }

  // Ret hvem der gør rent i én bestemt uge (fx når to bytter). Gruppen ændres ikke.
  // Sæt en uge på pause eller ophæv pausen. Rotationen springer pauseuger over.
  async function savePause(key, paused, code) {
    const set = new Set(pauseSet());
    paused ? set.add(key) : set.delete(key);
    const cutoff = ymd(addDays(new Date(), -365)); // ryd pauser over et år gamle
    const list = [...set].filter((k) => k >= cutoff).sort();
    const res = await api("PUT", "/api/settings/pauses", list, code);
    if (res.status === 200) settings.pauses = res.data;
    return res.status;
  }

  function openWeekEditor(key) {
    const r = CL[lang];
    const ui = t("ui");
    const w = parseYMD(key);
    const gi = groupForWeek(w);
    const dates = `${fmtShort(w)} – ${fmtShort(addDays(w, 6))}`;

    if (gi === -1) {
      // Ugen er på pause: tilbyd at ophæve den
      openEditor({
        title: `${ui.week} ${isoWeek(w)} · ${r.paused}`,
        body: `<p class="muted small-note">${esc(r.pausedHelp)} (${esc(dates)})</p>
          <label class="reset-row"><input type="checkbox" name="unpause" required> ${esc(r.unpauseWeek)}</label>`,
        save: (form, code) => savePause(key, false, code),
      });
      return;
    }

    const current = weekRooms(w, gi);
    const usual = groups()[gi].rooms.filter((n) => !(groups()[gi].inactive || []).includes(n));
    openEditor({
      title: `${ui.week} ${isoWeek(w)} · ${ui.group} ${gi + 1}`,
      body: `<p class="muted small-note">${esc(r.weekHelp)} (${esc(fmtShort(w))} – ${esc(fmtShort(addDays(w, 6)))})</p>
        <fieldset class="room-picks">
          <legend>${esc(r.whoCleans)}</legend>
          ${C.rooms.map((n) => `<label class="room-pick ${usual.includes(n) ? "usual" : ""}"><input type="checkbox" name="room" value="${n}" ${current.includes(n) ? "checked" : ""}><span>${n}</span></label>`).join("")}
        </fieldset>
        <p class="muted small-note">${esc(r.usualMembers)}: ${esc(usual.join(", "))}</p>
        ${weekOverride(w) ? `<label class="reset-row"><input type="checkbox" name="reset"> ${esc(r.resetWeek)}</label>` : ""}
        <label class="reset-row pause-row"><input type="checkbox" name="pause"> ⏸ ${esc(r.pauseWeek)}</label>
        <p class="muted small-note">${esc(r.pauseHelp)}</p>`,
      async save(form, code) {
        if (form.get("pause")) {
          const status = await savePause(key, true, code);
          // En evt. bytning for ugen giver ikke mening længere
          if (status === 200 && weekOverride(w)) {
            const all = { ...(settings.weeks || {}) };
            delete all[key];
            const res = await api("PUT", "/api/settings/weeks", all, code);
            if (res.status === 200) settings.weeks = res.data;
          }
          return status;
        }
        const all = { ...(settings.weeks || {}) };
        const rooms = form.getAll("room").map(Number);
        const same = rooms.length === usual.length && rooms.every((n) => usual.includes(n));
        if (form.get("reset") || same) delete all[key];
        else all[key] = { rooms: rooms.sort((a, b) => a - b) };
        // Ryd gamle bytninger (mere end et halvt år tilbage)
        const cutoff = ymd(addDays(new Date(), -183));
        for (const k of Object.keys(all)) if (k < cutoff) delete all[k];
        const res = await api("PUT", "/api/settings/weeks", all, code);
        if (res.status === 200) settings.weeks = res.data;
        return res.status;
      },
    });
  }

  function openGroupEditor() {
    const r = CL[lang];
    const ui = t("ui");
    openEditor({
      title: r.editGroups,
      body: `<p class="muted small-note">${esc(r.groupsHelp)}</p>
        ${groups().map((g, i) => `<label><span class="group-badge g${i + 1}">${esc(ui.group)} ${i + 1}</span>
          <input type="text" name="g${i}" value="${esc(roomsLabel(g))}" inputmode="numeric" autocomplete="off"></label>`).join("")}`,
      async save(form, code) {
        const next = groups().map((_, i) => {
          const raw = String(form.get(`g${i}`) || "");
          const rooms = [], inactive = [];
          raw.split(/[,\s]+/).filter(Boolean).forEach((tok) => {
            const n = parseInt(tok.replace(/[()]/g, ""), 10);
            if (!Number.isInteger(n)) return;
            rooms.push(n);
            if (/^\(.*\)$/.test(tok)) inactive.push(n);
          });
          return { rooms, inactive };
        });
        const res = await api("PUT", "/api/settings/groups", next, code);
        if (res.status === 200) settings.groups = res.data;
        return res.status;
      },
    });
  }

  function renderRegler() {
    const r = t("regler");
    section("regler").innerHTML = `
      <h1>${esc(r.title)}</h1>
      <p class="lead">${esc(r.intro)}</p>
      <a class="btn btn-big" href="${esc(C.rulesDocUrl)}" target="_blank" rel="noopener">📄 ${esc(r.openDoc)} ↗</a>
      <div class="card">
        <h2>${esc(r.summary)}</h2>
        <ol class="rules">${r.items.map((it) => `<li>${esc(it)}</li>`).join("")}</ol>
      </div>
      <p class="muted">→ <a href="#rengoering">${esc(t("ui").tabs.rengoering)}</a> · <a href="#affald">${esc(t("ui").tabs.affald)}</a></p>`;
  }

  function renderKoeleskab() {
    const tx = C.koeleskab[lang];
    const F = fridgeData();
    // where = sti til pladsen, fx "f0.shelves.2" eller "x.3" (ekstrafryser)
    const cell = (v, label, where) => {
      const cls = v === "shared" ? "shared" : v === null ? "empty" : "";
      const text = v === "shared" ? tx.shared : v === null ? tx.empty : v;
      return `<button type="button" class="slot ${cls}" data-where="${where}" data-label="${esc(label)}" ${typeof v === "number" ? `data-room="${v}"` : ""}
        title="${esc(label)} – ${esc(tx.edit)}"><span>${esc(text)}</span><span class="slot-edit" aria-hidden="true">✎</span></button>`;
    };

    section("koeleskab").innerHTML = `
      <h1>${esc(tx.title)}</h1>
      <p class="lead">${esc(tx.intro)}</p>
      <input type="search" inputmode="numeric" class="search" id="fridge-search" placeholder="${esc(tx.search)}" aria-label="${esc(tx.search)}">
      <p id="fridge-result" class="fridge-result" aria-live="polite"></p>
      <div class="fridges" style="--cols:${F.fridges.length + 1}">
        <div class="fridge extra-freezer">
          <div class="fridge-name">❄️ ${esc(tx.extraFreezer)}</div>
          <div class="fridge-body">
            ${F.extraFreezer.map((s, si) => cell(s, `${tx.extraFreezer}, ${tx.drawer.toLowerCase()} ${si + 1}`, `x.${si}`)).join("")}
          </div>
        </div>
        ${F.fridges.map((f, fi) => `
          <div class="fridge">
            <div class="fridge-name">${esc(tx.fridge)} ${fi + 1}</div>
            <div class="fridge-body">
              ${f.shelves.map((s, si) => cell(s, `${tx.fridge} ${fi + 1}, ${tx.shelf.toLowerCase()} ${si + 1}`, `f${fi}.shelves.${si}`)).join("")}
            </div>
            <div class="freezer-body">
              <div class="freezer-name">❄️ ${esc(tx.freezer)}</div>
              ${f.freezer.map((s, si) => cell(s, `${tx.freezer} ${fi + 1}, ${tx.drawer.toLowerCase()} ${si + 1}`, `f${fi}.freezer.${si}`)).join("")}
            </div>
          </div>`).join("")}
      </div>
      <p class="muted small-note">✎ ${esc(tx.editHelp)}</p>`;

    section("koeleskab").querySelectorAll(".slot").forEach((b) => b.addEventListener("click", () => openSlotEditor(b.dataset.where, b.dataset.label)));

    $("#fridge-search").addEventListener("input", (e) => {
      const q = e.target.value.trim();
      const slots = section("koeleskab").querySelectorAll(".slot");
      const hits = [];
      slots.forEach((s) => {
        const room = s.dataset.room || "";
        const hit = q.length >= 2 && !!room && (room === q || (q.length === 2 && room.endsWith(q)));
        s.classList.toggle("hit", hit);
        s.classList.toggle("dim", !!q && !hit);
        if (hit) hits.push(s.dataset.label);
      });
      $("#fridge-result").textContent = !q || q.length < 2 ? "" : hits.length ? `${tx.yourFridge}: ${hits.join(" · ")}` : tx.notFound;
    });
  }

  function slotRef(data, where) {
    const [a, b, c] = where.split(".");
    if (a === "x") return { arr: data.extraFreezer, i: Number(b) };
    return { arr: data.fridges[Number(a.slice(1))][b], i: Number(c) };
  }

  function openSlotEditor(where, label) {
    const tx = C.koeleskab[lang];
    const data = JSON.parse(JSON.stringify(fridgeData()));
    const { arr, i } = slotRef(data, where);
    const cur = arr[i];
    const opt = (val, text) => `<option value="${val}" ${String(cur) === String(val) ? "selected" : ""}>${esc(text)}</option>`;
    openEditor({
      title: `${tx.edit}: ${label}`,
      body: `<label>${esc(tx.who)}
          <select name="who">
            ${C.rooms.map((r) => opt(r, String(r))).join("")}
            ${opt("shared", tx.shared)}
            ${opt("null", tx.empty)}
          </select>
        </label>`,
      async save(form, code) {
        const v = String(form.get("who"));
        arr[i] = v === "shared" ? "shared" : v === "null" ? null : Number(v);
        const res = await api("PUT", "/api/settings/fridges", data, code);
        if (res.status === 200) settings.fridges = res.data;
        return res.status;
      },
    });
  }

  function renderAffald() {
    const a = C.affald;
    const tx = a[lang];
    section("affald").innerHTML = `
      <h1>${esc(tx.title)}</h1>
      <p class="lead">${esc(tx.intro)}</p>
      <p class="tip">💡 ${esc(tx.tip)}</p>
      <div class="waste-grid">
        ${a.fractions.map((f) => `
          <div class="waste waste-${f.key}">
            <div class="waste-head"><span class="waste-icon" aria-hidden="true">${f.icon}</span><h2>${esc(pick(f.name))}</h2></div>
            <div class="waste-cols">
              <div><h3>✓ ${esc(tx.yes)}</h3><ul>${f.yes[lang].map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
              <div><h3>✗ ${esc(tx.no)}</h3><ul>${f.no[lang].map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>
            </div>
          </div>`).join("")}
      </div>
      <p class="muted small-note">${esc(tx.other)}</p>`;
  }

  function renderKasse() {
    const k = t("kasse");
    section("kasse").innerHTML = `
      <h1>${esc(k.title)}</h1>
      <p class="lead">${esc(k.intro)}</p>
      <div class="card pay">
        <div class="pay-amount">${esc(k.amount)}</div>
        <img class="qr" src="mobilepay-qr.svg" width="220" height="220" alt="MobilePay QR">
        <p class="muted">${esc(k.scan)}</p>
        <a class="btn btn-mp" href="${esc(C.mobilePayUrl)}" target="_blank" rel="noopener">${esc(k.open)} ↗</a>
        <p class="muted small-note">${esc(k.openHelp)}</p>
      </div>
      <div class="card">
        <h2>${esc(k.buys)}</h2>
        <ul class="rules">${k.items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        <p><strong>${esc(k.missing)}</strong></p>
      </div>`;
  }

  let flash = null;
  let editing = null; // mødet der rettes lige nu

  function renderKalender() {
    const k = t("kalender");
    const icsUrl = `${location.origin}/api/kalender.ics`;
    let list;
    if (meetings === null) list = `<p class="muted">${esc(k.loading)}</p>`;
    else if (meetings.length === 0) list = `<p class="muted">${esc(meetingsError ? k.error : k.none)}</p>`;
    else list = meetings.map((m) => meetingCard(m)).join("");

    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const hasCode = !!getCode();
    const ed = editing; // møde der rettes, eller null
    const open = ed || (flash && flash.type === "err");

    section("kalender").innerHTML = `
      <h1>${esc(k.title)}</h1>
      ${flash ? `<p class="flash flash-${flash.type}" role="status">${esc(flash.text)}</p>` : ""}
      <h2>${esc(k.upcoming)}</h2>
      <div class="meetings">${list}</div>
      ${pastMeetings.length ? `
      <details class="past-box">
        <summary>${esc(k.past)} (${pastMeetings.length})</summary>
        <div class="meetings">${pastMeetings.map((m) => meetingCard(m, { past: true })).join("")}</div>
      </details>` : ""}

      <details class="card" id="create-box" ${open ? "open" : ""}>
        <summary><strong>${ed ? "✎ " + esc(k.editTitle) : "+ " + esc(k.create)}</strong></summary>
        <form id="meeting-form" class="form">
          <div class="row">
            <label>${esc(k.date)}<input type="date" name="date" required ${ed ? "" : `min="${todayStr}"`} value="${ed ? esc(ed.date) : ""}"></label>
            <label>${esc(k.timeOptional)}<input type="time" name="time" value="${ed && ed.time ? esc(ed.time) : ""}"></label>
          </div>
          <label>${esc(k.mtitle)}<input type="text" name="title" required maxlength="120" value="${esc(ed ? ed.title : k.mtitleDefault)}"></label>
          <label>${esc(k.note)}<textarea name="note" rows="${ed ? 10 : 3}" maxlength="5000">${ed && ed.note ? esc(ed.note) : ""}</textarea></label>
          <label class="${hasCode ? "hidden" : ""}">${esc(k.code)}<input type="password" name="code" autocomplete="off" ${hasCode ? "" : "required"}></label>
          <div class="form-actions">
            <button class="btn" type="submit">${esc(ed ? k.update : k.save)}</button>
            ${ed ? `<button class="btn btn-ghost" type="button" id="cancel-edit">${esc(k.cancel)}</button>
              <button class="btn btn-ghost btn-del" type="button" id="delete-meeting">${esc(k.delete)}</button>` : ""}
          </div>
        </form>
      </details>

      <div class="card">
        <h2>📲 ${esc(k.subscribe)}</h2>
        <p class="muted">${esc(k.subscribeHelp)}</p>
        <div class="copy-row">
          <input type="text" readonly value="${esc(icsUrl)}" id="ics-url" aria-label="iCal URL">
          <button class="btn btn-ghost" type="button" id="copy-ics">${esc(k.copy)}</button>
        </div>
      </div>
      <p class="muted">📄 <a href="${esc(C.rulesDocUrl)}" target="_blank" rel="noopener">${esc(k.notesLink)} ↗</a></p>`;

    $("#meeting-form").addEventListener("submit", onCreate);
    $("#copy-ics").addEventListener("click", async (e) => {
      try { await navigator.clipboard.writeText(icsUrl); } catch { $("#ics-url").select(); }
      e.target.textContent = k.copied;
    });
    const del = $("#delete-meeting");
    if (del) del.addEventListener("click", onDelete);
    const cancel = $("#cancel-edit");
    if (cancel) cancel.addEventListener("click", () => { editing = null; renderKalender(); });
  }

  // ---------- Handlinger ----------
  async function api(method, url, body, code) {
    const res = await fetch(url, {
      method,
      headers: { "content-type": "application/json", "x-kitchen-code": code },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  }

  function handleError(status) {
    const k = t("kalender");
    if (status === 401) { clearCode(); flash = { type: "err", text: k.wrongCode }; }
    else if (status === 400) flash = { type: "err", text: k.invalid };
    else flash = { type: "err", text: k.error };
  }

  async function onCreate(e) {
    e.preventDefault();
    const f = new FormData(e.target);
    const code = (f.get("code") || "").toString() || getCode();
    const body = { date: f.get("date"), time: f.get("time"), title: f.get("title"), note: f.get("note") };
    e.target.querySelector("button[type=submit]").disabled = true;
    const k = t("kalender");
    try {
      const { status } = editing
        ? await api("PUT", `/api/meetings/${editing.id}`, body, code)
        : await api("POST", "/api/meetings", body, code);
      if (status === 200 || status === 201) {
        setCode(code);
        flash = { type: "ok", text: editing ? k.updated : k.saved };
        editing = null;
      } else handleError(status);
    } catch { flash = { type: "err", text: k.error }; }
    await loadMeetings();
  }

  async function onDelete(e) {
    const btn = e.currentTarget;
    const k = t("kalender");
    if (!btn.dataset.armed) {
      btn.dataset.armed = "1";
      btn.textContent = k.confirmDelete;
      btn.classList.add("btn-danger");
      return;
    }
    const input = $("#meeting-form").elements.code;
    const code = (input && input.value) || getCode();
    if (!code) { input.focus(); return; }
    try {
      const { status } = await api("DELETE", `/api/meetings/${editing.id}`, null, code);
      if (status === 200) { setCode(code); flash = { type: "ok", text: k.deleted }; editing = null; }
      else handleError(status);
    } catch { flash = { type: "err", text: k.error }; }
    await loadMeetings();
  }

  // ---------- Faner ----------
  function showTab() {
    let key = location.hash.replace("#", "");
    if (!TABS.includes(key)) key = "hjem";
    TABS.forEach((k) => { section(k).hidden = k !== key; });
    document.querySelectorAll("#tabs a").forEach((a) => {
      const active = a.dataset.tab === key;
      a.classList.toggle("active", active);
      if (active) a.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    if (key !== "kalender") { flash = null; editing = null; }
  }

  function renderAll() {
    renderNav();
    renderHjem();
    renderRengoering();
    renderRegler();
    renderKoeleskab();
    renderAffald();
    renderKasse();
    renderKalender();
    showTab();
  }

  document.body.insertAdjacentHTML("beforeend", '<div id="modal" class="modal" hidden></div>');
  $("#main").innerHTML = TABS.map((k) => `<section id="tab-${k}" class="tab" hidden></section>`).join("");
  $("#lang-toggle").addEventListener("click", () => {
    lang = lang === "da" ? "en" : "da";
    try { localStorage.setItem("lang", lang); } catch {}
    renderAll();
  });
  // Klik på et møde (i kalenderen eller på forsiden) åbner detaljerne
  document.addEventListener("click", (e) => {
    const card = e.target.closest(".meeting-click");
    if (card) openMeetingDetail(card.dataset.id);
  });
  window.addEventListener("hashchange", () => { showTab(); window.scrollTo(0, 0); });

  renderAll();
  loadMeetings();
  loadSettings();
})();
