// API til køkkenmøder. Alt andet serveres som statiske filer fra /public.

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

function checkCode(request, env) {
  const given = request.headers.get("x-kitchen-code") || "";
  const expected = env.KITCHEN_CODE || "";
  if (!expected || given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < given.length; i++) diff |= given.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

// Læser og validerer et møde fra request-body. Tidspunkt er valgfrit (null = følger).
async function readMeeting(request) {
  const body = await request.json().catch(() => ({}));
  const date = String(body.date || "");
  const time = String(body.time || "").trim() || null;
  const title = String(body.title || "").trim().slice(0, 120);
  const note = String(body.note || "").trim().slice(0, 1000) || null;
  if (!DATE_RE.test(date) || (time && !TIME_RE.test(time)) || !title) return null;
  return { date, time, title, note };
}

function icsEscape(s) {
  return String(s ?? "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

function toIcs(meetings, host) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Kokken3A//Koekkenmoeder//DA",
    "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:Køkken 3A",
    "X-WR-TIMEZONE:Europe/Copenhagen",
  ];
  for (const m of meetings) {
    const day = m.date.replace(/-/g, "");
    let when;
    if (m.time) {
      const [h, min] = m.time.split(":").map(Number);
      const endH = String(Math.min(h + 1, 23)).padStart(2, "0");
      when = [
        `DTSTART;TZID=Europe/Copenhagen:${day}T${m.time.replace(":", "")}00`,
        `DTEND;TZID=Europe/Copenhagen:${day}T${endH}${String(min).padStart(2, "0")}00`,
      ];
    } else {
      // Tidspunkt ikke fastlagt endnu: heldagsbegivenhed
      const [y, mo, d] = m.date.split("-").map(Number);
      const next = new Date(Date.UTC(y, mo - 1, d + 1)).toISOString().slice(0, 10).replace(/-/g, "");
      when = [`DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${next}`];
    }
    lines.push(
      "BEGIN:VEVENT",
      `UID:meeting-${m.id}@${host}`,
      `DTSTAMP:${stamp}`,
      ...when,
      `SUMMARY:${icsEscape(m.title)}`,
      ...(m.note ? [`DESCRIPTION:${icsEscape(m.note)}`] : []),
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    try {
      // Liste over møder (kommende som standard, ?all=1 for alle)
      if (path === "/api/meetings" && request.method === "GET") {
        const all = url.searchParams.get("all") === "1";
        const sql = all
          ? "SELECT id, date, time, title, note FROM meetings ORDER BY date, time"
          : "SELECT id, date, time, title, note FROM meetings WHERE date >= date('now', '-1 day') ORDER BY date, time";
        const { results } = await env.DB.prepare(sql).all();
        return json(results);
      }

      // Opret møde
      if (path === "/api/meetings" && request.method === "POST") {
        if (!checkCode(request, env)) return json({ error: "wrong_code" }, 401);
        const m = await readMeeting(request);
        if (!m) return json({ error: "invalid_input" }, 400);
        const row = await env.DB.prepare(
          "INSERT INTO meetings (date, time, title, note) VALUES (?, ?, ?, ?) RETURNING id, date, time, title, note"
        ).bind(m.date, m.time, m.title, m.note).first();
        return json(row, 201);
      }

      const one = path.match(/^\/api\/meetings\/(\d+)$/);

      // Ret møde (fx indsæt tidspunkt senere)
      if (one && request.method === "PUT") {
        if (!checkCode(request, env)) return json({ error: "wrong_code" }, 401);
        const m = await readMeeting(request);
        if (!m) return json({ error: "invalid_input" }, 400);
        const row = await env.DB.prepare(
          "UPDATE meetings SET date = ?, time = ?, title = ?, note = ? WHERE id = ? RETURNING id, date, time, title, note"
        ).bind(m.date, m.time, m.title, m.note, Number(one[1])).first();
        return row ? json(row) : json({ error: "not_found" }, 404);
      }

      // Slet møde
      if (one && request.method === "DELETE") {
        if (!checkCode(request, env)) return json({ error: "wrong_code" }, 401);
        await env.DB.prepare("DELETE FROM meetings WHERE id = ?").bind(Number(one[1])).run();
        return json({ ok: true });
      }

      // Kalender-abonnement til telefonen
      if (path === "/api/kalender.ics" && request.method === "GET") {
        const { results } = await env.DB.prepare(
          "SELECT id, date, time, title, note FROM meetings ORDER BY date, time"
        ).all();
        return new Response(toIcs(results, url.hostname), {
          headers: {
            "content-type": "text/calendar; charset=utf-8",
            "cache-control": "max-age=300",
          },
        });
      }

      return json({ error: "not_found" }, 404);
    } catch (err) {
      return json({ error: "server_error", detail: String(err) }, 500);
    }
  },
};
