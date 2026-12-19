const $ = id => document.getElementById(id);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const MEALS = ["Breakfast", "Lunch", "Dinner"];
const ALL_MEALS = [...MEALS, "Snack"];
const ICON = { Breakfast: "🌅", Lunch: "☀️", Dinner: "🌙", Snack: "🍿" };

const ls = {
  get(k, f) { try { return JSON.parse(localStorage.getItem("cp_" + k)) ?? f; } catch { return f; } },
  set(k, v) { try { localStorage.setItem("cp_" + k, JSON.stringify(v)); } catch {} }
};
const S = { area: 0, budget: ls.get("budget", 200), diet: "any", meal: "All", sort: "match", q: "", plan: ls.get("plan", []) };
let areas = [], restaurants = [], dishes = [];
const recd = new Set(ls.get("recd", []));

const byId = id => dishes.find(d => d.id === id);
const img = d => (d.image && /^https?:/.test(d.image)) ? d.image : `/img/${d.image || "plate"}.svg`;
const imgTag = (d, alt = "") => `<img src="${esc(img(d))}" alt="${esc(alt)}" loading="lazy" onerror="this.onerror=null;this.src='/img/plate.svg'">`;
const score = d => d.rating * 20 + Math.min(d.seniors, 60) / 4 - d.price / 15;
const planDishes = () => S.plan.map(byId).filter(Boolean);
const spent = () => planDishes().reduce((t, d) => t + d.price, 0);
const left = () => S.budget - spent();
const save = () => { ls.set("plan", S.plan); ls.set("budget", S.budget); };

async function api(path, options) {
  const res = await fetch(path, options);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || "Something went wrong. Try again.");
  return body;
}
function toast(msg) {
  const t = $("toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 2800);
}

// price of the dish a new pick would replace (one dish per main meal)
function replacing(d) {
  if (!MEALS.includes(d.meal)) return 0;
  const x = planDishes().find(p => p.meal === d.meal);
  return x ? x.price : 0;
}
function addToPlan(id) {
  const d = byId(id); if (!d) return;
  if (S.plan.includes(id)) { S.plan = S.plan.filter(i => i !== id); toast(`Removed ${d.name}`); }
  else {
    if (MEALS.includes(d.meal)) S.plan = S.plan.filter(i => byId(i)?.meal !== d.meal);
    S.plan.push(id); toast(`Added ${d.name} to your ${d.meal.toLowerCase()}`);
  }
  save(); render();
}

// Try every breakfast/lunch/dinner combination in the area, keep the best one that fits the budget
function autoPlan() {
  const pool = m => dishes.filter(d => d.meal === m && (!S.area || d.area_id === S.area) && (S.diet === "any" || d.is_veg === (S.diet === "veg")));
  const o = MEALS.map(m => [null, ...pool(m)]);
  let best = [], bs = -1;
  for (const x of o[0]) for (const y of o[1]) for (const z of o[2]) {
    const c = [x, y, z].filter(Boolean);
    if (c.reduce((t, d) => t + d.price, 0) > S.budget) continue;
    const s = c.reduce((t, d) => t + score(d), 0) + c.length * 30;
    if (s > bs) { bs = s; best = c; }
  }
  return best.map(d => d.id);
}
function runAuto() {
  const p = autoPlan();
  if (!p.length) return toast("Nothing fits this budget here. Try raising it or changing area.");
  S.plan = p; save(); render();
  toast(`Planned ${p.length} meal${p.length > 1 ? "s" : ""} for ₹${spent()}`);
  if (matchMedia("(max-width:960px)").matches) setPlanner(true);
}

function visible() {
  const q = S.q.trim().toLowerCase();
  const l = dishes.filter(d =>
    (!S.area || d.area_id === S.area) &&
    (S.diet === "any" || d.is_veg === (S.diet === "veg")) &&
    (S.meal === "All" || d.meal === S.meal) &&
    (!q || `${d.name} ${d.restaurant}`.toLowerCase().includes(q)));
  const by = { match: (a, b) => score(b) - score(a), rating: (a, b) => b.rating - a.rating || b.seniors - a.seniors, price: (a, b) => a.price - b.price, walk: (a, b) => a.walk_min - b.walk_min };
  return l.sort(by[S.sort]);
}

/* ---------- render ---------- */
function renderAreas() {
  $("areas").innerHTML = [{ id: 0, name: "All areas" }, ...areas].map(a => `<button class="chip ${a.id === S.area ? "on" : ""}" data-act="area" data-id="${a.id}">${a.id ? "📍 " : ""}${esc(a.name)}</button>`).join("");
  $("navArea").textContent = S.area ? areas.find(a => a.id === S.area)?.name : "All areas";
}
function renderMeals() {
  $("meals").innerHTML = ["All", ...ALL_MEALS].map(m => `<button class="chip ${m === S.meal ? "on" : ""}" data-act="meal" data-v="${m}">${m === "All" ? "All meals" : m}</button>`).join("");
}
function card(d, top) {
  const inPlan = S.plan.includes(d.id);
  const over = !inPlan && d.price - replacing(d) > left();
  return `<article class="dish ${inPlan ? "in" : ""}">
    <div class="pic">${imgTag(d, d.name)}
      ${top ? `<span class="ribbon">Seniors' pick</span>` : ""}
      <span class="meal-tag">${ICON[d.meal] || ""} ${esc(d.meal)}</span>
      <span class="price-tag">₹${d.price}</span>
    </div>
    <div class="body">
      <div class="title"><i class="vm ${d.is_veg ? "v" : "n"}" title="${d.is_veg ? "Veg" : "Non-veg"}"></i><h3>${esc(d.name)}</h3></div>
      <div class="meta"><span class="rate">★ ${d.rating ? d.rating.toFixed(1) : "New"}</span><span>${d.seniors} senior${d.seniors === 1 ? "" : "s"} recommend</span><span>${d.walk_min} min walk</span></div>
      <p class="rest">${esc(d.restaurant)}</p>
      <p class="tip">${d.tip ? "💡 " + esc(d.tip) : "No tip yet. Be the first senior to add one."}</p>
      <div class="acts">
        ${over ? `<span class="over-note">₹${d.price - replacing(d) - left()} over budget</span>` : `<span class="sp"></span>`}
        <button class="rec ${recd.has(d.id) ? "done" : ""}" data-act="rec" data-id="${d.id}" title="${recd.has(d.id) ? "You recommended this" : "I recommend this"}" aria-label="Recommend ${esc(d.name)}">👍</button>
        <button class="add ${inPlan ? "on" : ""}" data-act="add" data-id="${d.id}">${inPlan ? "Added ✓" : "Add"}</button>
      </div>
    </div>
  </article>`;
}
function renderGrid() {
  const l = visible();
  $("count").textContent = l.length ? `${l.length} dish${l.length === 1 ? "" : "es"} to try` : "No dishes found";
  $("grid").innerHTML = l.length
    ? l.map((d, i) => card(d, i === 0 && S.sort === "match" && l.length > 3 && d.seniors >= 10)).join("")
    : `<div class="empty"><b>Nothing matches yet</b>Try another area, meal or diet, or add this dish yourself.</div>`;
}
function renderPlanner() {
  const sp = spent(), lf = left(), pct = Math.max(0, Math.min(1, S.budget ? sp / S.budget : 0));
  const arc = $("arc");
  arc.style.strokeDashoffset = 326.7 * (1 - pct);
  arc.classList.toggle("over", lf < 0); arc.classList.toggle("warn", lf >= 0 && pct > .8);
  $("left").textContent = `₹${lf}`; $("left").classList.toggle("neg", lf < 0);
  $("bTotal").textContent = `₹${S.budget}`; $("bval").textContent = `₹${S.budget}`;
  $("barLeft").textContent = `₹${lf}`;
  const plan = planDishes();
  $("barCount").textContent = plan.length;
  $("total").textContent = `₹${sp}`;
  $("avg").textContent = plan.length ? "★ " + (plan.reduce((t, d) => t + d.rating, 0) / plan.length).toFixed(1) : "–";
  const row = d => `<div class="slot">${imgTag(d)}<div><small>${ICON[d.meal]} ${esc(d.meal)}</small><b>${esc(d.name)}</b><span>${esc(d.restaurant)}</span></div><em>₹${d.price}</em><button data-act="rm" data-id="${d.id}" aria-label="Remove ${esc(d.name)}">✕</button></div>`;
  $("slots").innerHTML = MEALS.map(m => { const d = plan.find(p => p.meal === m); return d ? row(d) : `<div class="slot empty"><span>${ICON[m]} ${m}</span><span>pick a dish</span></div>`; }).join("")
    + plan.filter(p => !MEALS.includes(p.meal)).map(row).join("");
}
function renderPresets() {
  document.querySelectorAll("#presets .chip").forEach(c => c.classList.toggle("on", +c.dataset.b === S.budget));
  $("budget").value = S.budget;
}
function render() { renderAreas(); renderMeals(); renderGrid(); renderPlanner(); renderPresets(); }

/* ---------- actions ---------- */
function setPlanner(open) {
  $("planner").classList.toggle("open", open);
  $("planner").querySelector(".p-bar").setAttribute("aria-expanded", open);
}
const hav = (la1, lo1, la2, lo2) => {
  const R = 6371000, r = x => x * Math.PI / 180, dLa = r(la2 - la1), dLo = r(lo2 - lo1);
  const a = Math.sin(dLa / 2) ** 2 + Math.cos(r(la1)) * Math.cos(r(la2)) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};
function nearMe() {
  if (!navigator.geolocation) return toast("This browser can't share your location.");
  const geo = areas.filter(a => a.lat != null && a.lng != null);
  if (!geo.length) return toast("No coordinates set for the areas yet.");
  toast("Finding the closest area…");
  navigator.geolocation.getCurrentPosition(p => {
    let best = null, bd = Infinity;
    for (const a of geo) { const d = hav(p.coords.latitude, p.coords.longitude, a.lat, a.lng); if (d < bd) { bd = d; best = a; } }
    S.area = best.id; render();
    toast(bd > 3000 ? `Closest area is ${best.name}, ${(bd / 1000).toFixed(1)} km away` : `You're near ${best.name}`);
  }, () => toast("Location permission was blocked. Pick your area manually."), { timeout: 8000 });
}
async function recommend(id) {
  if (recd.has(id)) return toast("You already recommended this dish.");
  try {
    await api(`/api/dishes/${id}/recommend`, { method: "POST" });
    recd.add(id); ls.set("recd", [...recd]);
    const d = byId(id); d.rating = Math.round((d.rating * d.seniors + 5) / (d.seniors + 1) * 10) / 10; d.seniors += 1;
    toast("Thanks! Juniors will see your recommendation."); render();
  } catch (e) { toast(e.message); }
}
async function copyPlan() {
  const p = planDishes();
  if (!p.length) return toast("Add a dish to your day first.");
  const lines = ALL_MEALS.flatMap(m => p.filter(d => d.meal === m).map(d => `${m}: ${d.name} at ${d.restaurant} (₹${d.price})`));
  const text = `My Campus Plate day\n${lines.join("\n")}\nTotal: ₹${spent()} of ₹${S.budget}`;
  try { await navigator.clipboard.writeText(text); toast("Plan copied. Paste it in your group chat."); } catch { toast("Couldn't copy. Select the plan and copy it manually."); }
}
function openAdd() {
  $("fRest").innerHTML = areas.map(a => `<optgroup label="${esc(a.name)}">${restaurants.filter(r => r.area_id === a.id).map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join("")}</optgroup>`).join("");
  $("fErr").textContent = ""; $("addDlg").showModal();
}

document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]"); if (!el) return;
  const id = +el.dataset.id, v = el.dataset.v;
  switch (el.dataset.act) {
    case "area": S.area = id; render(); break;
    case "diet": S.diet = v; document.querySelectorAll("#diet button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === v)); render(); break;
    case "meal": S.meal = v; render(); break;
    case "preset": S.budget = +el.dataset.b; save(); render(); break;
    case "add": addToPlan(id); break;
    case "rm": addToPlan(id); break;
    case "rec": recommend(id); break;
    case "auto": runAuto(); break;
    case "clear": S.plan = []; save(); render(); toast("Plan cleared"); break;
    case "copy": copyPlan(); break;
    case "near": nearMe(); break;
    case "to-filters": $("filters").scrollIntoView({ behavior: "smooth", block: "center" }); break;
    case "toggle-plan": setPlanner(!$("planner").classList.contains("open")); break;
    case "open-add": openAdd(); break;
    case "close-add": $("addDlg").close(); break;
  }
});
$("budget").addEventListener("input", e => { S.budget = +e.target.value; save(); render(); });
$("q").addEventListener("input", e => { S.q = e.target.value; renderGrid(); });
$("sort").addEventListener("change", e => { S.sort = e.target.value; renderGrid(); });
$("addDlg").addEventListener("click", e => { if (e.target === $("addDlg")) $("addDlg").close(); });

$("addForm").addEventListener("submit", async e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const body = { restaurant_id: +f.get("restaurant"), name: f.get("name"), price: +f.get("price"), meal: f.get("meal"), is_veg: f.get("diet") === "veg", tip: f.get("tip"), image: f.get("image") };
  try {
    await api("/api/dishes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    await loadDishes(); e.target.reset(); $("addDlg").close(); render(); toast("Dish added. Seniors can now recommend it.");
  } catch (err) { $("fErr").textContent = err.message; }
});

/* ---------- load ---------- */
const norm = d => ({ ...d, price: +d.price, rating: +d.rating || 0, seniors: +d.seniors || 0, walk_min: +d.walk_min || 0 });
async function loadDishes() {
  dishes = (await api("/api/dishes")).map(norm);
  S.plan = S.plan.filter(id => byId(id));
}
(async function init() {
  $("grid").innerHTML = '<div class="sk"></div>'.repeat(6);
  renderPlanner(); renderPresets();
  try {
    const [cfg, a, r] = await Promise.all([api("/api/config"), api("/api/areas"), api("/api/restaurants")]);
    areas = a; restaurants = r;
    $("mode").textContent = cfg.mode === "demo" ? "Demo data" : "Live database";
    await loadDishes();
    render();
  } catch (e) {
    $("grid").innerHTML = `<div class="empty"><b>Couldn't load dishes</b>${esc(e.message)}. Check that the server is running and your .env is correct.</div>`;
  }
})();
