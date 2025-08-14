// ---------- Configurable data ----------
const SERVICES = [
    { id: "classic_cut", name: "Classic Cut", durationMin: 30, price: "150 MAD", popular: true },
    { id: "skin_fade", name: "Skin Fade", durationMin: 45, price: "180 MAD", popular: true },
    { id: "beard_trim", name: "Beard Trim", durationMin: 20, price: "80 MAD" },
    { id: "cut_beard", name: "Cut + Beard", durationMin: 60, price: "220 MAD" },
    { id: "color", name: "Color (Short)", durationMin: 75, price: "320 MAD" }
];

const STYLISTS = [
    {
        id: "amina",
        name: "Amina",
        specialty: "Skin fades, textured crops",
        avatar: "",
        workDays: [1, 2, 3, 4, 5, 6],    // Mon-Sat
        hours: { start: "09:00", end: "19:00" },
        breaks: [{ start: "13:00", end: "14:00" }]
    },
    {
        id: "youssef",
        name: "Youssef",
        specialty: "Classic cuts, beard design",
        avatar: "",
        workDays: [2, 3, 4, 5, 6],      // Tue-Sat
        hours: { start: "10:00", end: "18:00" },
        breaks: [{ start: "14:00", end: "14:30" }]
    },
    {
        id: "sara",
        name: "Sara",
        specialty: "Color, layered cuts",
        avatar: "",
        workDays: [1, 3, 5, 6],        // Mon, Wed, Fri, Sat
        hours: { start: "11:00", end: "19:00" },
        breaks: [{ start: "15:00", end: "15:30" }]
    }
];

const SLOT_INTERVAL_MIN = 15; // granularity of slots
const BOOKING_STORAGE_KEY = "cc_appointments_v1";

// ---------- Utilities ----------
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

function toMinutes(hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
}
function toHHMM(mins) {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
function formatTime(hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    const ampm = h >= 12 ? "PM" : "AM";
    const h12 = ((h + 11) % 12 + 1);
    return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
}
function todayISO() {
    const d = new Date();
    const tz = d.getTimezoneOffset();
    const local = new Date(d.getTime() - tz * 60000);
    return local.toISOString().split("T")[0];
}
function addDaysISO(iso, days) {
    const d = new Date(iso + "T00:00:00");
    d.setDate(d.getDate() + days);
    const tz = d.getTimezoneOffset();
    const local = new Date(d.getTime() - tz * 60000);
    return local.toISOString().split("T")[0];
}
function weekday(dateISO) {
    return new Date(dateISO + "T00:00:00").getDay(); // 0..6 (Sun..Sat)
}
function overlaps(aStart, aEnd, bStart, bEnd) {
    return aStart < bEnd && bStart < aEnd;
}
function readAppointments() {
    try {
        return JSON.parse(localStorage.getItem(BOOKING_STORAGE_KEY) || "[]");
    } catch { return []; }
}
function writeAppointments(list) {
    localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(list));
}

// ---------- Render services ----------
function renderServices() {
    const grid = $("#servicesGrid");
    grid.innerHTML = "";
    SERVICES.forEach(s => {
        const card = document.createElement("article");
        card.className = "card";
        card.innerHTML = `
      <div class="card-head">
        <h3>${s.name}</h3>
        <span class="price">${s.price}</span>
      </div>
      <div class="meta">${s.durationMin} min ${s.popular ? '<span class="badge">Popular</span>' : ""}</div>
    `;
        grid.appendChild(card);
    });

    const svcSel = $("#service");
    svcSel.innerHTML = `<option value="">Select a service</option>` +
        SERVICES.map(s => `<option value="${s.id}">${s.name} — ${s.durationMin} min (${s.price})</option>`).join("");
}

// ---------- Render stylists ----------
function renderStylists() {
    const grid = $("#stylistsGrid");
    grid.innerHTML = "";
    STYLISTS.forEach(st => {
        const li = document.createElement("article");
        li.className = "card";
        li.setAttribute("role", "listitem");
        li.innerHTML = `
      <div class="stylist">
        <img src="${st.avatar || `data:image/svg+xml;utf8,
          <svg xmlns='http://www.w3.org/2000/svg' width='56' height='56'>
            <rect width='100%' height='100%' fill='%23222a38'/>
            <text x='50%' y='54%' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='22' fill='%23a9b2c1'>${st.name[0]}</text>
          </svg>`}" alt="${st.name}">
        <div>
          <div class="name">${st.name}</div>
          <div class="specialty">${st.specialty}</div>
          <div class="meta">Works: ${st.workDays.map(d => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d]).join(", ")}</div>
        </div>
        <div class="select">
          <input type="radio" name="stylistChoice" id="sel_${st.id}" value="${st.id}">
          <label for="sel_${st.id}">Select</label>
        </div>
      </div>
    `;
        grid.appendChild(li);
    });

    // Sync stylist select dropdown
    const sel = $("#stylist");
    sel.innerHTML = `<option value="">Any available</option>` + STYLISTS.map(st => `<option value="${st.id}">${st.name}</option>`).join("");

    // Clicking cards selects radio and dropdown
    grid.addEventListener("change", e => {
        if (e.target.name === "stylistChoice") {
            $("#stylist").value = e.target.value;
            updateSlots();
        }
    });
}

// ---------- Slots generation ----------
function unavailableWindows(stylist, dateISO) {
    const breaks = stylist.breaks || [];
    return breaks.map(b => [toMinutes(b.start), toMinutes(b.end)]);
}

function bookedWindows(stylistId, dateISO) {
    const apps = readAppointments().filter(a => a.stylistId === stylistId && a.date === dateISO);
    return apps.map(a => [toMinutes(a.time), toMinutes(a.time) + a.durationMin]);
}

function generateSlots(stylist, service, dateISO) {
    if (!service || !dateISO) return [];
    const day = weekday(dateISO);
    const working = stylist ? stylist.workDays.includes(day) : true;

    // If stylist fixed and not working that day: no slots
    if (stylist && !working) return [];

    // Work window: if stylist chosen, use their hours; else use global salon hours as intersection
    const salonWindow = [toMinutes("09:00"), toMinutes("19:00")];
    const baseWindow = stylist ? [toMinutes(stylist.hours.start), toMinutes(stylist.hours.end)] : salonWindow;

    const blocks = [];
    if (stylist) {
        blocks.push(...unavailableWindows(stylist, dateISO));
        blocks.push(...bookedWindows(stylist.id, dateISO));
    } else {
        // When "Any", disallow booking if no stylist works that day
        const anyWorks = STYLISTS.some(s => s.workDays.includes(day));
        if (!anyWorks) return [];
    }

    const step = SLOT_INTERVAL_MIN;
    const duration = service.durationMin;

    const slots = [];
    for (let start = baseWindow[0]; start + duration <= baseWindow[1]; start += step) {
        const end = start + duration;

        // Exclude if overlaps breaks/bookings
        const conflict = blocks.some(([bStart, bEnd]) => overlaps(start, end, bStart, bEnd));
        if (conflict) continue;

        // If "Any", ensure at least one stylist is free at this window
        if (!stylist) {
            const someoneFree = STYLISTS.some(s => {
                if (!s.workDays.includes(day)) return false;
                const sWindow = [toMinutes(s.hours.start), toMinutes(s.hours.end)];
                if (start < sWindow[0] || end > sWindow[1]) return false;
                const sBlocks = [...unavailableWindows(s, dateISO), ...bookedWindows(s.id, dateISO)];
                return !sBlocks.some(([bStart, bEnd]) => overlaps(start, end, bStart, bEnd));
            });
            if (!someoneFree) continue;
        }

        slots.push({ value: toHHMM(start), label: `${formatTime(toHHMM(start))}` });
    }

    return slots;
}

// ---------- Form & state ----------
function updateSlots() {
    const serviceId = $("#service").value;
    const stylistId = $("#stylist").value || null;
    const dateISO = $("#date").value;

    const service = SERVICES.find(s => s.id === serviceId);
    const stylist = stylistId ? STYLISTS.find(s => s.id === stylistId) : null;

    const slots = generateSlots(stylist, service, dateISO);
    const select = $("#time");
    select.innerHTML = `<option value="">${slots.length ? "Select a time" : "No times available"}</option>` +
        slots.map(s => `<option value="${s.value}">${s.label}</option>`).join("");

    const meta = $("#slotsMeta");
    if (!service || !dateISO) {
        meta.textContent = "";
    } else {
        const who = stylist ? stylist.name : "any stylist";
        meta.textContent = slots.length
            ? `${slots.length} slots available for ${service.name} with ${who} on ${dateISO}.`
            : `No slots available for ${service?.name || "service"} on ${dateISO}. Try another time or stylist.`;
    }
}

function setDateBounds() {
    const input = $("#date");
    const min = todayISO();
    const max = addDaysISO(min, 30);
    input.min = min;
    input.max = max;
    input.value = min;
}

function validateForm() {
    let ok = true;
    const name = $("#name");
    const email = $("#email");
    const phone = $("#phone");
    const service = $("#service");
    const stylist = $("#stylist");
    const date = $("#date");
    const time = $("#time");

    const setErr = (id, msg = "") => { const el = $(id); el.textContent = msg; };

    setErr("#nameError"); setErr("#emailError"); setErr("#phoneError");
    setErr("#serviceError"); setErr("#stylistError"); setErr("#dateError"); setErr("#timeError");

    if (!name.value.trim()) { setErr("#nameError", "Please enter your name."); ok = false; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) { setErr("#emailError", "Enter a valid email."); ok = false; }
    if (!/^[\d+\-\s()]{6,}$/.test(phone.value)) { setErr("#phoneError", "Enter a valid phone number."); ok = false; }
    if (!service.value) { setErr("#serviceError", "Choose a service."); ok = false; }
    if (!date.value) { setErr("#dateError", "Choose a date."); ok = false; }
    if (!time.value) { setErr("#timeError", "Choose a time."); ok = false; }

    // Optional: stylist can be empty ("Any")
    return ok;
}

function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove("show"), 2200);
}

function renderAppointments() {
    const wrap = $("#appointmentsList");
    const list = readAppointments()
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

    if (list.length === 0) {
        wrap.innerHTML = `<div class="meta">No appointments yet. Book one above and it will appear here.</div>`;
        return;
    }

    wrap.innerHTML = "";
    list.forEach((a, idx) => {
        const service = SERVICES.find(s => s.id === a.serviceId);
        const stylist = STYLISTS.find(s => s.id === a.stylistId) || { name: "Assigned by salon" };
        const item = document.createElement("div");
        item.className = "appointment";
        const future = (new Date(`${a.date}T${a.time}:00`) > new Date());
        item.innerHTML = `
      <div>
        <div class="title">${service?.name || "Service"}</div>
        <div class="meta">${a.date} at ${formatTime(a.time)} — ${stylist.name} — ${service?.durationMin || "?"} min — ${service?.price || ""}</div>
        ${a.notes ? `<div class="meta">Notes: ${a.notes}</div>` : ""}
        ${!future ? `<div class="danger">Past appointment</div>` : ""}
      </div>
      <div>
        <button class="btn btn-ghost btn-sm" data-action="delete" data-idx="${idx}">Delete</button>
      </div>
    `;
        wrap.appendChild(item);
    });

    wrap.addEventListener("click", (e) => {
        const btn = e.target.closest("button[data-action=delete]");
        if (!btn) return;
        const i = Number(btn.dataset.idx);
        const list = readAppointments();
        const [removed] = list.splice(i, 1);
        writeAppointments(list);
        renderAppointments();
        toast(`Deleted appointment on ${removed.date} at ${formatTime(removed.time)}.`);
    }, { once: true });
}

function assignStylistIfAny(dateISO, timeHHMM, durationMin) {
    // If user chose "Any", pick first available stylist for the time window
    const day = weekday(dateISO);
    for (const s of STYLISTS) {
        if (!s.workDays.includes(day)) continue;
        const win = [toMinutes(s.hours.start), toMinutes(s.hours.end)];
        const start = toMinutes(timeHHMM), end = start + durationMin;
        if (start < win[0] || end > win[1]) continue;
        const blocks = [...unavailableWindows(s, dateISO), ...bookedWindows(s.id, dateISO)];
        if (!blocks.some(([bStart, bEnd]) => overlaps(start, end, bStart, bEnd))) {
            return s.id;
        }
    }
    return null;
}

// ---------- Event wiring ----------
document.addEventListener("DOMContentLoaded", () => {
    $("#year").textContent = new Date().getFullYear();

    renderServices();
    renderStylists();
    setDateBounds();

    // Preselect defaults
    $("#service").addEventListener("change", updateSlots);
    $("#stylist").addEventListener("change", updateSlots);
    $("#date").addEventListener("change", updateSlots);

    // Mobile nav (cosmetic)
    const toggle = document.querySelector(".nav-toggle");
    toggle?.addEventListener("click", () => {
        const nav = document.querySelector(".nav");
        const open = nav.style.display === "inline-flex";
        nav.style.display = open ? "none" : "inline-flex";
        toggle.setAttribute("aria-expanded", String(!open));
    });

    // Initialize slots for today
    updateSlots();

    $("#bookingForm").addEventListener("submit", (e) => {
        e.preventDefault();
        if (!validateForm()) return;

        const service = SERVICES.find(s => s.id === $("#service").value);
        let stylistId = $("#stylist").value || null;
        const date = $("#date").value;
        const time = $("#time").value;
        const notes = $("#notes").value.trim();

        if (!stylistId) {
            stylistId = assignStylistIfAny(date, time, service.durationMin);
            if (!stylistId) {
                toast("No stylist available at that time. Try another slot.");
                return;
            }
        }

        // Check conflict one more time
        const start = toMinutes(time), end = start + service.durationMin;
        const conflict = bookedWindows(stylistId, date).some(([bStart, bEnd]) => overlaps(start, end, bStart, bEnd));
        if (conflict) {
            toast("That time just got booked. Pick another slot.");
            updateSlots();
            return;
        }

        const app = {
            name: $("#name").value.trim(),
            email: $("#email").value.trim(),
            phone: $("#phone").value.trim(),
            serviceId: service.id,
            stylistId,
            date,
            time,
            durationMin: service.durationMin,
            notes
        };

        const list = readAppointments();
        list.push(app);
        writeAppointments(list);

        toast(`Booked ${service.name} on ${date} at ${formatTime(time)}.`);
        renderAppointments();
        e.target.reset();
        setDateBounds();
        updateSlots();
    });

    $("#resetForm").addEventListener("click", () => {
        setDateBounds();
        updateSlots();
    });

    renderAppointments();
});