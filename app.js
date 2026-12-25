const $ = (s) => document.querySelector(s);
const clubId = "kalev";
const canManage = !new URLSearchParams(location.search).has("club");
const defaultTeam = {
  slug: "bigbank-kalev",
  name: "Bigbank/Kalev",
  primary: "#044771",
  accent: "#044771",
  logo: "assets/bigbank-kalev.svg",
};
const key = "club-fan-calendar-events-v3-" + clubId,
  teamKey = "club-fan-calendar-team-v3-" + clubId;

const initial = [
  {
    id: "1",
    seriesId: "estlat",
    opponent: "Tartu Ülikool",
    date: "2026-11-14",
    time: "18:00",
    location: "Nord spordihoone, Tallinn",
    kind: "home",
    ticket: "",
  },
  {
    id: "2",
    seriesId: "estlat",
    opponent: "Pärnu Sadam",
    date: "2026-11-20",
    time: "19:00",
    location: "Pärnu spordihall",
    kind: "away",
    ticket: "",
  },
  {
    id: "3",
    seriesId: "cup",
    opponent: "Viimsi",
    date: "2026-11-28",
    time: "17:00",
    location: "Nord spordihoone, Tallinn",
    kind: "home",
    ticket: "",
  },
  {
    id: "4",
    seriesId: "estlat",
    opponent: "Rapla KK",
    date: "2026-12-05",
    time: "18:00",
    location: "Nord spordihoone, Tallinn",
    kind: "home",
    ticket: "",
  },
];
let team;
try {
  team = { ...defaultTeam, ...JSON.parse(localStorage.getItem(teamKey)) };
} catch {
  team = defaultTeam;
}
function applyTeam() {
  if (/^bigbank\s+kalev$/i.test(team.name.trim())) team.name = defaultTeam.name;
  document.querySelectorAll("[data-team]").forEach((el) => {
    el.textContent = team.name;
    if (el.tagName === "H1" && team.name === defaultTeam.name) {
      el.replaceChildren("Bigbank/", document.createElement("wbr"), "Kalev");
    }
  });
  document.querySelectorAll("[data-logo]").forEach((el) => {
    el.src = team.logo;
    el.alt = team.name + " logo";
  });
  document.documentElement.style.setProperty("--team-primary", team.primary);
  document.documentElement.style.setProperty("--team-accent", team.accent);
  document.title = team.name + " · mängukalender";
}
applyTeam();
let events;
try {
  events = JSON.parse(localStorage.getItem(key)) || initial;
} catch {
  events = initial;
}
const today = new Date();
let y = today.getFullYear(),
  m = today.getMonth(),
  admin = canManage,
  grid = false,
  period = "upcoming";
events = events.map((e) => ({ reminder: "10:00", price: "", info: "", ...e }));
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const seriesKey = "club-fan-calendar-series-v1-" + clubId;
const defaults = [
  { id: "estlat", name: "Eesti-Läti liiga" },
  { id: "europe", name: "Eurosari" },
  { id: "preseason", name: "Hooajaeelne mäng" },
  { id: "cup", name: "Karikavõistlused" },
];
function loadSeries() {
  try {
    const saved = JSON.parse(localStorage.getItem(seriesKey));
    if (
      Array.isArray(saved) &&
      saved.every(
        (s) => s && typeof s.id === "string" && typeof s.name === "string",
      )
    )
      return saved;
  } catch {}
  return defaults;
}
let series = loadSeries();
const seriesName = (e) => series.find((s) => s.id === e.seriesId)?.name || "";
const seriesSuffix = (e) => (seriesName(e) ? " · " + esc(seriesName(e)) : "");
const seriesInput = $("#seriesName");
let editingSeries = null;
function fillSeries(value = "") {
  const current = events.find(
    (e) => e.id === $("#form").elements.id.value,
  )?.seriesId;
  const options = series.filter(
    (s) => !s.hidden || s.id === current || s.id === value,
  );
  $("#series").innerHTML =
    '<option value="">Vali võistlussari</option>' +
    options
      .map(
        (s) =>
          `<option value="${esc(s.id)}">${esc(s.name)}${s.hidden ? " (peidetud)" : ""}</option>`,
      )
      .join("");
  $("#series").value = value;
}
function renderSeries() {
  $("#seriesList").innerHTML = series
    .map(
      (s) => `<li><span>${esc(s.name)}${s.hidden ? " (peidetud)" : ""}</span>
 <button class="text-action" data-rename="${esc(s.id)}">Muuda</button>
 <button class="text-action" data-toggle="${esc(s.id)}">${s.hidden ? "Taasta" : "Peida"}</button></li>`,
    )
    .join("");
}
function setSeriesEditor(item) {
  editingSeries = item?.id || null;
  seriesInput.value = item?.name || "";
  seriesInput.setCustomValidity("");
  $("#seriesLabel").textContent = item ? "Sarja nimi" : "Uue sarja nimi";
  $("#saveSeries").textContent = item ? "Salvesta" : "Lisa";
  $("#cancelSeries").hidden = !item;
}
function openSeries() {
  if (!canManage) return;
  setSeriesEditor();
  renderSeries();
  $("#seriesModal").showModal();
}
function saveSeries(updated, addedId) {
  try {
    localStorage.setItem(seriesKey, JSON.stringify(updated));
  } catch {
    alert("Sarjade salvestamine ebaõnnestus.");
    return;
  }
  series = updated;
  if ($("#modal").open) {
    const value = addedId || $("#series").value;
    fillSeries(
      series.some((s) => s.id === value && !s.hidden)
        ? value
        : events.find((e) => e.id === $("#form").elements.id.value)?.seriesId,
    );
  }
  renderSeries();
  render();
  setSeriesEditor();
}
$("#manageSeries").onclick = $("#editSeries").onclick = openSeries;
$("#doneSeries").onclick = () => $("#seriesModal").close();
$("#cancelSeries").onclick = () => setSeriesEditor();
seriesInput.oninput = () => seriesInput.setCustomValidity("");
$("#seriesForm").onsubmit = (e) => {
  e.preventDefault();
  if (!canManage) return;
  const name = seriesInput.value.trim().replace(/\s+/g, " ");
  const duplicate = series.some(
    (s) =>
      s.id !== editingSeries &&
      s.name.toLocaleLowerCase("et") === name.toLocaleLowerCase("et"),
  );
  if (!name || duplicate) {
    seriesInput.setCustomValidity(
      duplicate ? "Selline sari on juba olemas." : "Sisesta sarja nimi.",
    );
    seriesInput.reportValidity();
    return;
  }
  if (editingSeries)
    saveSeries(
      series.map((s) => (s.id === editingSeries ? { ...s, name } : s)),
    );
  else {
    const id = crypto.randomUUID();
    saveSeries([...series, { id, name }], id);
  }
};
$("#seriesList").onclick = (e) => {
  if (!canManage) return;
  const { rename, toggle } = e.target.dataset;
  if (rename) {
    setSeriesEditor(series.find((s) => s.id === rename));
    seriesInput.focus();
  } else if (toggle)
    saveSeries(
      series.map((s) => (s.id === toggle ? { ...s, hidden: !s.hidden } : s)),
    );
};

const nowKey = () =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Tallinn",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(new Date())
    .replace(" ", "T");
function updateSeriesFilter() {
  const filter = $("#seriesFilter");
  const previous = filter.value;
  const used = new Set(events.map((e) => e.seriesId));
  const options = series.filter((s) => !s.hidden || used.has(s.id));
  filter.innerHTML =
    '<option value="">Kõik võistlussarjad</option>' +
    options
      .map((s) => `<option value="${esc(s.id)}">${esc(s.name)}</option>`)
      .join("");
  filter.value = options.some((s) => s.id === previous) ? previous : "";
}
function matchesFilters(e) {
  const kind = $("#filter").value;
  const league = $("#seriesFilter").value;
  return (
    (kind === "all" || e.kind === kind) && (!league || e.seriesId === league)
  );
}
const selected = () =>
  events
    .filter(
      (e) =>
        (!grid ||
          e.date.startsWith(`${y}-${String(m + 1).padStart(2, "0")}`)) &&
        matchesFilters(e) &&
        (period === "all" ||
          (period === "upcoming"
            ? e.date + "T" + e.time >= nowKey()
            : e.date + "T" + e.time < nowKey())),
    )
    .sort(
      (a, b) =>
        (period === "past" ? -1 : 1) *
        (a.date + a.time).localeCompare(b.date + b.time),
    );
function render() {
  updateSeriesFilter();
  const next = events
    .filter((e) => matchesFilters(e) && e.date + "T" + e.time >= nowKey())
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  $("#nextGame").hidden = !next;
  if (next) {
    $("#nextGame").innerHTML =
      `<div><p class="eyebrow">Järgmine mäng</p><div class="next-date">${new Intl.DateTimeFormat("et", { day: "numeric", month: "short" }).format(new Date(next.date + "T12:00"))}</div></div><div><div class="next-title">${esc(next.kind === "home" ? team.name : next.opponent)} <span aria-hidden="true">/</span> ${esc(next.kind === "home" ? next.opponent : team.name)}</div><div class="next-meta">${esc(next.time)} · ${esc(next.location)}${seriesSuffix(next)}</div></div><button class="outline" id="nextCalendar">＋ Kalendrisse</button>`;
    $("#nextCalendar").onclick = () => download([next]);
  }
  let d = new Date(y, m, 1);
  $("#monthLabel").textContent = new Intl.DateTimeFormat("et", {
    month: "long",
    year: "numeric",
  }).format(d);
  $("#heading").textContent = admin ? "Klubi mängud" : "Mängukalender";
  $("#add").hidden = !admin;
  $("#settings").hidden = !admin;
  $("#manageSeries").hidden = !admin;
  $("#monthNav").hidden = !grid;
  $("#admin").classList.toggle("active", admin);
  $("#fan").classList.toggle("active", !admin);
  $("#list").classList.toggle("selected", !grid);
  $("#month").classList.toggle("selected", grid);
  let items = selected();
  let calendar = "";
  if (grid) {
    let start = (d.getDay() + 6) % 7,
      days = new Date(y, m + 1, 0).getDate();
    calendar =
      '<div class="grid">' +
      ["E", "T", "K", "N", "R", "L", "P"]
        .map((v) => `<div class="weekday">${v}</div>`)
        .join("") +
      Array.from(
        { length: start },
        () => '<div class="cell empty"></div>',
      ).join("") +
      Array.from(
        { length: days },
        (_, i) =>
          `<div class="cell">${i + 1}${items
            .filter((e) => +e.date.slice(-2) === i + 1)
            .map(
              (e) =>
                `<button data-detail="${esc(e.id)}" aria-label="${i + 1}. ${esc($("#monthLabel").textContent)}, ${esc(e.time)}, ${esc(e.opponent)}${seriesSuffix(e)}">${esc(e.time)}<span> · ${esc(e.opponent)}${seriesSuffix(e)}</span></button>`,
            )
            .join("")}</div>`,
      ).join("") +
      "</div>";
  }
  const list =
    items
      .map(
        (e) =>
          `<article class="event"><div class="date"><b>${+e.date.slice(-2)}</b><span>${new Intl.DateTimeFormat("et", { month: "short", year: "numeric" }).format(new Date(e.date + "T12:00"))}</span></div><div class="event-info"><span class="tag ${e.kind === "away" ? "away" : ""}">${e.kind === "home" ? "KODUMÄNG" : "VÕÕRSILMÄNG"}</span><h3><button class="game-title" data-detail="${esc(e.id)}">${e.kind === "home" ? esc(team.name) + " vs. " + esc(e.opponent) : esc(e.opponent) + " vs. " + esc(team.name)} <span aria-hidden="true">↗</span></button></h3><div class="meta">⌖ ${esc(e.location)}</div><div class="game-facts">${seriesName(e) ? `<span>${esc(seriesName(e))}</span>` : ""}<span>Teavitus ${esc(e.reminder || "10:00")}</span>${e.price ? `<span>Pilet: ${esc(e.price)}</span>` : ""}</div>${e.info ? `<p class="game-notes">${esc(e.info)}</p>` : ""}${e.ticket && /^https?:\/\//i.test(e.ticket) ? `<a class="ticket-link" href="${esc(e.ticket)}" target="_blank" rel="noopener">Osta pilet ↗</a>` : ""}</div><div class="time">${esc(e.time)}<small>Eesti aeg</small></div>${admin ? `<button class="outline" data-edit="${esc(e.id)}">Muuda</button><button class="delete" data-delete="${esc(e.id)}">Kustuta</button>` : `<button class="outline" data-one="${esc(e.id)}">＋ Kalendrisse</button>`}</article>`,
      )
      .join("") ||
    '<div class="empty-state">Valitud vaates mänge ei ole.</div>';
  $("#events").innerHTML = grid
    ? calendar + '<div class="month-list">' + list + "</div>"
    : list;
}
function persist() {
  localStorage.setItem(key, JSON.stringify(events));
  render();
}
function edit(id) {
  if (!canManage) return;
  $("#form").reset();
  let e = events.find((e) => e.id === id);
  $("#form").elements.id.value = e?.id || "";
  fillSeries(e?.seriesId);
  if (e)
    Object.keys(e).forEach((k) => {
      if ($("#form").elements[k]) $("#form").elements[k].value = e[k];
    });
  else
    $("#form").elements.date.value =
      `${y}-${String(m + 1).padStart(2, "0")}-01`;
  $("#formTitle").textContent = e ? "Muuda mängu" : "Lisa mäng";
  $("#modal").showModal();
}
$("#form").onsubmit = (e) => {
  e.preventDefault();
  if (!canManage) return;
  let data = Object.fromEntries(new FormData(e.target));
  if (data.ticket && !/^https?:\/\//i.test(data.ticket)) {
    e.target.elements.ticket.setCustomValidity(
      "Kasuta https:// või http:// linki.",
    );
    e.target.elements.ticket.reportValidity();
    return;
  }
  data.id = data.id || crypto.randomUUID();
  events = events.filter((x) => x.id !== data.id);
  events.push(data);
  persist();
  $("#modal").close();
};
$("#form").elements.ticket.oninput = (e) => e.target.setCustomValidity("");
$("#admin").onclick = () => {
  if (!canManage) return;
  admin = true;
  render();
};
$("#fan").onclick = () => {
  admin = false;
  render();
};
$("#add").onclick = () => edit();
$("#list").onclick = () => {
  grid = false;
  render();
};
$("#month").onclick = () => {
  grid = true;
  render();
};
$("#prev").onclick = () => {
  if (--m < 0) {
    m = 11;
    y--;
  }
  render();
};
$("#next").onclick = () => {
  if (++m > 11) {
    m = 0;
    y++;
  }
  render();
};
$("#filter").onchange = $("#seriesFilter").onchange = render;
document
  .querySelectorAll(".close")
  .forEach((b) => (b.onclick = () => b.closest("dialog").close()));
$("#subscribe").onclick = () => $("#sync").showModal();
$("#export").onclick = () => download(selected());
$("#download").onclick = () => download(selected());
$("#events").onclick = (e) => {
  let b = e.target.closest("button");
  if (!b) return;
  let id =
    b.dataset.edit || b.dataset.delete || b.dataset.one || b.dataset.detail;
  if (b.dataset.delete && canManage) {
    if (confirm("Kas kustutada see mäng?")) {
      events = events.filter((x) => x.id !== id);
      persist();
    }
  } else if (b.dataset.edit) edit(id);
  else if (b.dataset.detail) showDetail(id);
  else download(events.filter((x) => x.id === id));
};
const ie = (s) =>
  String(s)
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
function download(items) {
  if (!items.length) {
    alert("Valitud kuus pole eksporditavaid mänge.");
    return;
  }
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Mangupaev//Klubi kalender//ET",
    "CALSCALE:GREGORIAN",
    "BEGIN:VTIMEZONE",
    "TZID:Europe/Tallinn",
    "BEGIN:STANDARD",
    "DTSTART:19701025T040000",
    "TZOFFSETFROM:+0300",
    "TZOFFSETTO:+0200",
    "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU",
    "END:STANDARD",
    "BEGIN:DAYLIGHT",
    "DTSTART:19700329T030000",
    "TZOFFSETFROM:+0200",
    "TZOFFSETTO:+0300",
    "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU",
    "END:DAYLIGHT",
    "END:VTIMEZONE",
  ];
  items.forEach((e) => {
    let day = e.date.replaceAll("-", ""),
      start = day + "T" + e.time.replace(":", "") + "00",
      endDate = new Date(e.date + "T" + e.time + ":00Z");
    endDate.setUTCHours(endDate.getUTCHours() + 2);
    let end = endDate.toISOString().replace(/[-:]/g, "").slice(0, 15);
    let [h, min] = e.time.split(":").map(Number),
      delta =
        h * 60 +
        min -
        (+(e.reminder || "10:00").slice(0, 2) * 60 +
          +(e.reminder || "10:00").slice(3));
    lines.push(
      "BEGIN:VEVENT",
      "UID:" + ie(clubId + "-" + e.id) + "@mangupaev-demo",
      "DTSTAMP:" +
        new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) +
        "Z",
      "DTSTART;TZID=Europe/Tallinn:" + start,
      "DTEND;TZID=Europe/Tallinn:" + end,
      "SUMMARY:" +
        ie(
          e.kind === "home"
            ? team.name + " vs. " + e.opponent
            : e.opponent + " vs. " + team.name,
        ),
      "LOCATION:" + ie(e.location),
      "DESCRIPTION:" +
        ie(
          [
            seriesName(e) ? "Võistlussari: " + seriesName(e) : "",
            e.info,
            e.price ? "Pilet: " + e.price : "",
            e.ticket ? "Piletid: " + e.ticket : "",
          ]
            .filter(Boolean)
            .join("\n"),
        ),
      ...(e.ticket ? ["URL:" + ie(e.ticket)] : []),
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      "DESCRIPTION:Mängupäev! " + ie(e.time + " · " + e.location),
      "TRIGGER:" + (delta >= 0 ? "-" : "") + "PT" + Math.abs(delta) + "M",
      "END:VALARM",
      "END:VEVENT",
    );
  });
  lines.push("END:VCALENDAR");
  let text =
    lines
      .map((line) => {
        let out = "",
          size = 0;
        for (const c of line) {
          let n = new TextEncoder().encode(c).length;
          if (size + n > 73) {
            out += "\r\n ";
            size = 1;
          }
          out += c;
          size += n;
        }
        return out;
      })
      .join("\r\n") + "\r\n";
  let url = URL.createObjectURL(
      new Blob([text], { type: "text/calendar;charset=utf-8" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = "mangukalender.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
render();

document.querySelectorAll("[data-period]").forEach(
  (b) =>
    (b.onclick = () => {
      period = b.dataset.period;
      document
        .querySelectorAll("[data-period]")
        .forEach((x) => x.classList.toggle("selected", x === b));
      render();
    }),
);
$("#settings").onclick = () => {
  let f = $("#teamForm");
  f.reset();
  ["name", "primary", "accent"].forEach((k) => (f.elements[k].value = team[k]));
  $("#teamModal").showModal();
};
$("#teamForm").onsubmit = async (e) => {
  e.preventDefault();
  if (!canManage) return;
  let f = e.target;
  let logo = team.logo,
    file = f.elements.logo.files[0];
  if (file) {
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 1500000
    ) {
      alert("Vali PNG-, JPG- või WebP-logo kuni 1,5 MB.");
      return;
    }
    logo = await new Promise((resolve, reject) => {
      let r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }
  let updated = {
    name: f.elements.name.value,
    primary: f.elements.primary.value,
    accent: f.elements.accent.value,
    logo,
  };
  try {
    localStorage.setItem(teamKey, JSON.stringify(updated));
  } catch {
    alert("Seadete salvestamine ei õnnestunud. Proovi väiksemat logo.");
    return;
  }
  team = updated;
  applyTeam();
  render();
  $("#teamModal").close();
};

$("#admin").hidden = !canManage;
$("#logout").onclick = async () => {
  try {
    const result = await fetch("/api/demo-auth", { method: "DELETE" });
    if (!result.ok) throw Error();
    location.replace("/login");
  } catch {
    alert("Väljalogimine ebaõnnestus. Proovi uuesti.");
  }
};
$("#publicLink").hidden = !canManage;
$("#publicLink").href = defaultTeam.slug + "/";

function showDetail(id) {
  const e = events.find((x) => x.id === id);
  if (!e) return;
  const title =
    e.kind === "home"
      ? team.name + " vs. " + e.opponent
      : e.opponent + " vs. " + team.name;
  $("#detailTitle").textContent = title;
  $("#detailContent").innerHTML =
    `<p class="eyebrow">${e.kind === "home" ? "Kodumäng" : "Võõrsilmäng"}</p><div class="detail-date">${new Intl.DateTimeFormat("et", { day: "numeric", month: "long", year: "numeric" }).format(new Date(e.date + "T12:00"))} · ${esc(e.time)}</div><dl class="detail-facts">${seriesName(e) ? `<dt>Võistlussari</dt><dd>${esc(seriesName(e))}</dd>` : ""}<dt>Asukoht</dt><dd>${esc(e.location)}<br><a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.location)}" target="_blank" rel="noopener">Ava kaardil ↗</a></dd><dt>Teavitus mängupäeval</dt><dd>${esc(e.reminder || "10:00")} · Eesti aeg</dd>${e.price ? `<dt>Piletihind</dt><dd>${esc(e.price)}</dd>` : ""}</dl>${e.info ? `<div class="detail-info"><h3>Lisainfo</h3><p>${esc(e.info)}</p></div>` : ""}${e.ticket && /^https?:\/\//i.test(e.ticket) ? `<a class="primary detail-ticket" href="${esc(e.ticket)}" target="_blank" rel="noopener">Osta pilet ↗</a>` : ""}`;
  $("#detailCalendar").onclick = () => download([e]);
  $("#detail").showModal();
}
$("#shareUrl").value = new URL(
  defaultTeam.slug + "/",
  new URL(".", location.href),
).href;
$("#copyLink").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("#shareUrl").value);
    $("#copyStatus").textContent = "Link kopeeritud.";
  } catch {
    $("#shareUrl").select();
    $("#copyStatus").textContent = "Kopeeri valitud aadress.";
  }
};

function setMenu(open) {
  $("#menu").setAttribute("aria-expanded", String(open));
  $("#menu span").textContent = open ? "×" : "☰";
}
$("#menu").onclick = () =>
  setMenu($("#menu").getAttribute("aria-expanded") !== "true");
$("#navigation").onclick = () => setMenu(false);
$("#menu").onkeydown = $("#navigation").onkeydown = (e) => {
  if (e.key === "Escape") {
    setMenu(false);
    $("#menu").focus();
  }
};
