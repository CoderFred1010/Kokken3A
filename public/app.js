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
  const pauses = CL.pauses.map(([a, b]) => [parseYMD(a), parseYMD(b)]);
  const isPaused = (monday) => pauses.some(([a, b]) => monday >= a && monday <= b);

  // Returnerer gruppe-index (0-baseret), -1 ved pause, null før start.
  function groupForWeek(monday) {
    if (monday < anchor) return null;
    if (isPaused(monday)) return -1;
    let count = 0;
    for (let w = new Date(anchor); w < monday; w = addDays(w, 7)) if (!isPaused(w)) count++;
    return count % CL.groups.length;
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

  // ---------- Møder (API) ----------
  let meetings = null;
  let meetingsError = false;

  async function loadMeetings() {
    try {
      const res = await fetch("/api/meetings");
      if (!res.ok) throw new Error(res.status);
      meetings = await res.json();
      meetingsError = false;
    } catch {
      meetings = [];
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

  function meetingCard(m, { actions = false } = {}) {
    const d = parseYMD(m.date);
    const k = t("kalender");
    const when = m.time
      ? `${esc(formatDate(m.date))} ${esc(k.at)} ${esc(m.time)}`
      : `${esc(formatDate(m.date))} · <span class="tbd">${esc(k.timeTbd)}</span>`;
    return `
      <article class="meeting">
        <div class="date-badge"><span class="day">${d.getDate()}</span><span class="mon">${esc(d.toLocaleDateString(locale(), { month: "short" }).replace(".", ""))}</span></div>
        <div class="meeting-body">
          <h3>${esc(m.title)}</h3>
          <p class="muted">${when}</p>
          ${m.note ? `<p class="note">${esc(m.note)}</p>` : ""}
        </div>
        ${actions ? `<div class="meeting-actions">
          <button class="btn btn-ghost btn-edit" data-id="${m.id}" type="button">${esc(k.edit)}</button>
          <button class="btn btn-ghost btn-del" data-id="${m.id}" type="button">${esc(k.delete)}</button>
        </div>` : ""}
      </article>`;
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
      <p class="muted">${esc(ui.room)}: ${esc(roomsLabel(CL.groups[gi]))} · ${esc(ui.week)} ${isoWeek(monday)}</p>`;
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
        <div class="card highlight">
          <h2>📅 ${esc(h.nextMeeting)}</h2>
          ${next}
          <a class="btn" href="#kalender">${esc(h.seeCalendar)} →</a>
        </div>
        <div class="card">
          <h2>🧽 ${esc(h.cleaningNow)}</h2>
          ${cleaningNowHtml()}
          <a class="btn btn-ghost" href="#rengoering">${esc(h.seeCleaning)} →</a>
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

  function renderRengoering() {
    const r = CL[lang];
    const ui = t("ui");
    const monday = mondayOf(new Date());

    // Kommende 8 uger
    const weeks = [];
    for (let i = 0; i < 8; i++) {
      const w = addDays(monday, 7 * i);
      weeks.push({ w, gi: groupForWeek(w) });
    }
    const done = new Set(store.get("checklist", []));
    let total = 0;
    CL.checklistSections.forEach((s) => (total += s.items.length));

    section("rengoering").innerHTML = `
      <h1>${esc(r.title)}</h1>
      <p class="lead">${esc(r.intro)}</p>

      <div class="card">
        <h2>${esc(r.schedule)}</h2>
        <ol class="weeks">
          ${weeks.map(({ w, gi }, i) => `
            <li class="${i === 0 ? "current" : ""} ${gi === -1 ? "paused" : ""}">
              <span class="wk">${esc(ui.week)} ${isoWeek(w)}</span>
              <span class="muted dates">${esc(fmtShort(w))} – ${esc(fmtShort(addDays(w, 6)))}</span>
              ${gi === -1 ? `<span class="muted">${esc(r.paused)}</span>`
                : gi === null ? "" : `<span class="group-badge g${gi + 1}">${esc(ui.group)} ${gi + 1}</span>`}
            </li>`).join("")}
        </ol>
      </div>

      <div class="card">
        <h2>${esc(r.groups)}</h2>
        <label class="find">${esc(r.findGroup)}
          <input type="search" inputmode="numeric" id="group-search" placeholder="${esc(r.roomPlaceholder)}">
        </label>
        <p id="group-result" class="muted" aria-live="polite"></p>
        <div class="groups">
          ${CL.groups.map((g, i) => `<div class="group" data-rooms="${g.rooms.join(" ")}"><span class="group-badge g${i + 1}">${esc(ui.group)} ${i + 1}</span><span>${esc(roomsLabel(g))}</span></div>`).join("")}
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
    $("#group-search").addEventListener("input", (e) => {
      const q = e.target.value.trim();
      const groups = section("rengoering").querySelectorAll(".group");
      let found = -1;
      groups.forEach((g, i) => {
        const hit = q.length >= 2 && g.dataset.rooms.split(" ").some((n) => n === q || (q.length === 2 && n.endsWith(q)));
        g.classList.toggle("hit", hit);
        if (hit && found === -1) found = i;
      });
      $("#group-result").textContent = !q ? "" : found >= 0 ? `${r.yourGroup} ${found + 1}.` : q.length >= 2 ? r.noGroup : "";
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
    const K = C.koeleskab;
    const tx = K[lang];
    const cell = (v, label) => {
      if (v === "shared") return `<div class="slot shared">${esc(tx.shared)}</div>`;
      if (v === null) return `<div class="slot empty" title="${esc(label)}">${esc(tx.unknown)}</div>`;
      return `<div class="slot" data-room="${v}" data-label="${esc(label)}">${v}</div>`;
    };
    const freezerUnknown = K.fridges.some((f) => f.freezer.includes(null)) || K.extraFreezer.includes(null);

    section("koeleskab").innerHTML = `
      <h1>${esc(tx.title)}</h1>
      <p class="lead">${esc(tx.intro)}</p>
      <input type="search" inputmode="numeric" class="search" id="fridge-search" placeholder="${esc(tx.search)}" aria-label="${esc(tx.search)}">
      <p id="fridge-result" class="fridge-result" aria-live="polite"></p>
      <div class="fridges">
        ${K.fridges.map((f, fi) => `
          <div class="fridge">
            <div class="fridge-name">${esc(tx.fridge)} ${fi + 1}</div>
            <div class="fridge-body">
              ${f.shelves.map((s, si) => cell(s, `${tx.fridge} ${fi + 1}, ${tx.shelf.toLowerCase()} ${si + 1}`)).join("")}
            </div>
            <div class="freezer-body">
              <div class="freezer-name">❄️ ${esc(tx.freezer)}</div>
              ${f.freezer.map((s, si) => cell(s, `${tx.freezer} ${fi + 1}, ${tx.drawer.toLowerCase()} ${si + 1}`)).join("")}
            </div>
          </div>`).join("")}
      </div>
      <div class="extra-freezer">
        <div class="fridge-name">❄️ ${esc(tx.extraFreezer)}</div>
        <div class="extra-slots">
          ${K.extraFreezer.map((s, si) => cell(s, `${tx.extraFreezer}, ${tx.drawer.toLowerCase()} ${si + 1}`)).join("")}
        </div>
      </div>
      ${freezerUnknown ? `<p class="muted small-note">${esc(tx.freezerTodo)}</p>` : ""}`;

    $("#fridge-search").addEventListener("input", (e) => {
      const q = e.target.value.trim();
      const slots = section("koeleskab").querySelectorAll(".slot[data-room]");
      const hits = [];
      slots.forEach((s) => {
        const hit = q.length >= 2 && (s.dataset.room === q || (q.length === 2 && s.dataset.room.endsWith(q)));
        s.classList.toggle("hit", hit);
        s.classList.toggle("dim", !!q && !hit);
        if (hit) hits.push(s.dataset.label);
      });
      $("#fridge-result").textContent = !q || q.length < 2 ? "" : hits.length ? `${tx.yourFridge}: ${hits.join(" · ")}` : tx.notFound;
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
    else list = meetings.map((m) => meetingCard(m, { actions: true })).join("");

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

      <details class="card" id="create-box" ${open ? "open" : ""}>
        <summary><strong>${ed ? "✎ " + esc(k.editTitle) : "+ " + esc(k.create)}</strong></summary>
        <form id="meeting-form" class="form">
          <div class="row">
            <label>${esc(k.date)}<input type="date" name="date" required ${ed ? "" : `min="${todayStr}"`} value="${ed ? esc(ed.date) : ""}"></label>
            <label>${esc(k.timeOptional)}<input type="time" name="time" value="${ed && ed.time ? esc(ed.time) : ""}"></label>
          </div>
          <label>${esc(k.mtitle)}<input type="text" name="title" required maxlength="120" value="${esc(ed ? ed.title : k.mtitleDefault)}"></label>
          <label>${esc(k.note)}<textarea name="note" rows="2" maxlength="1000">${ed && ed.note ? esc(ed.note) : ""}</textarea></label>
          <label class="${hasCode ? "hidden" : ""}">${esc(k.code)}<input type="password" name="code" autocomplete="off" ${hasCode ? "" : "required"}></label>
          <div class="form-actions">
            <button class="btn" type="submit">${esc(ed ? k.update : k.save)}</button>
            ${ed ? `<button class="btn btn-ghost" type="button" id="cancel-edit">${esc(k.cancel)}</button>` : ""}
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
    section("kalender").querySelectorAll(".btn-del").forEach((b) => b.addEventListener("click", onDelete));
    section("kalender").querySelectorAll(".btn-edit").forEach((b) => b.addEventListener("click", () => {
      editing = meetings.find((m) => String(m.id) === b.dataset.id) || null;
      flash = null;
      renderKalender();
      const box = $("#create-box");
      box.scrollIntoView({ behavior: "smooth", block: "start" });
      const timeInput = box.querySelector("input[name=time]");
      if (editing && !editing.time) timeInput.focus();
    }));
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
    const code = getCode();
    if (!code) {
      const box = $("#create-box");
      box.open = true;
      const input = box.querySelector("input[name=code]");
      input.focus();
      input.addEventListener("change", () => setCode(input.value), { once: true });
      flash = null;
      return;
    }
    try {
      const { status } = await api("DELETE", `/api/meetings/${btn.dataset.id}`, null, code);
      if (status === 200) flash = { type: "ok", text: k.deleted };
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

  $("#main").innerHTML = TABS.map((k) => `<section id="tab-${k}" class="tab" hidden></section>`).join("");
  $("#lang-toggle").addEventListener("click", () => {
    lang = lang === "da" ? "en" : "da";
    try { localStorage.setItem("lang", lang); } catch {}
    renderAll();
  });
  window.addEventListener("hashchange", () => { showTab(); window.scrollTo(0, 0); });

  renderAll();
  loadMeetings();
})();
