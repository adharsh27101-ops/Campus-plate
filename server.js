require("dotenv").config();
const path = require("path");
const express = require("express");
const seed = require("./data/seed");

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
const demo = !(SUPABASE_URL && SUPABASE_SECRET_KEY);
const MEALS = ["Breakfast", "Lunch", "Dinner", "Snack"];

// ---- Data layer: Supabase when keys are set, in-memory sample data otherwise ----
let store;
if (demo) {
  const db = JSON.parse(JSON.stringify(seed));
  let nextId = Math.max(...db.dishes.map(d => d.id)) + 1;
  const view = d => {
    const r = db.restaurants.find(x => x.id === d.restaurant_id);
    return { id: d.id, name: d.name, is_veg: d.is_veg, price: d.price, meal: d.meal, tip: d.tip,
             image: d.image || "plate", restaurant: r.name, walk_min: r.walk_min, area_id: r.area_id,
             rating: d.rating, seniors: d.seniors };
  };
  store = {
    areas: async () => db.areas,
    restaurants: async () => db.restaurants,
    dishes: async () => db.dishes.map(view),
    addDish: async row => { db.dishes.push({ id: nextId++, rating: 0, seniors: 0, ...row }); },
    recommend: async id => {
      const d = db.dishes.find(x => x.id === id);
      if (!d) throw new Error("Dish not found");
      d.rating = Math.round(((d.rating * d.seniors + 5) / (d.seniors + 1)) * 10) / 10;
      d.seniors += 1;
    }
  };
} else {
  const sb = require("@supabase/supabase-js").createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  const ok = r => { if (r.error) throw r.error; return r.data; };
  store = {
    areas: async () => ok(await sb.from("areas").select("*").order("id")),
    restaurants: async () => ok(await sb.from("restaurants").select("id,name,area_id,walk_min").order("name")),
    dishes: async () => ok(await sb.from("dish_stats").select("*")),
    addDish: async row => ok(await sb.from("dishes").insert(row)),
    recommend: async id => ok(await sb.from("reviews").insert({ dish_id: id, rating: 5 }))
  };
}

// ---- Web server ----
const app = express();
app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));

// Simple rate limit for writes: 20 per minute per IP
const hits = new Map();
function limit(req, res, next) {
  const now = Date.now(), ip = req.ip;
  const recent = (hits.get(ip) || []).filter(t => now - t < 60000);
  if (recent.length >= 20) return res.status(429).json({ error: "Too many requests. Try again in a minute." });
  recent.push(now); hits.set(ip, recent);
  next();
}
const wrap = fn => (req, res) => fn(req, res).catch(e => { console.error(e); res.status(500).json({ error: "Server error" }); });

app.get("/api/config", (_req, res) => res.json({ mode: demo ? "demo" : "supabase" }));
app.get("/api/areas", wrap(async (_req, res) => res.json(await store.areas())));
app.get("/api/restaurants", wrap(async (_req, res) => res.json(await store.restaurants())));
app.get("/api/dishes", wrap(async (_req, res) => res.json(await store.dishes())));

// Add a dish (validated here, because the server key skips database permission rules)
app.post("/api/dishes", limit, wrap(async (req, res) => {
  const b = req.body || {};
  const name = String(b.name || "").trim();
  const tip = String(b.tip || "").trim();
  const image = /^https:\/\/\S{4,300}$/.test(String(b.image || "").trim()) ? String(b.image).trim() : null;
  const row = {
    restaurant_id: Number.parseInt(b.restaurant_id, 10),
    name, tip: tip || null, image,
    price: Number.parseInt(b.price, 10),
    meal: b.meal,
    is_veg: b.is_veg === true
  };
  if (!Number.isInteger(row.restaurant_id)) return res.status(400).json({ error: "Choose a restaurant." });
  if (name.length < 2 || name.length > 60) return res.status(400).json({ error: "Dish name must be 2 to 60 characters." });
  if (!Number.isInteger(row.price) || row.price < 1 || row.price > 2000) return res.status(400).json({ error: "Price must be between 1 and 2000." });
  if (!MEALS.includes(row.meal)) return res.status(400).json({ error: "Choose a meal." });
  if (tip.length > 120) return res.status(400).json({ error: "Tip is too long (max 120 characters)." });
  const rs = await store.restaurants();
  if (!rs.some(r => r.id === row.restaurant_id)) return res.status(400).json({ error: "That restaurant does not exist." });
  await store.addDish(row);
  res.status(201).json({ ok: true });
}));

// A senior recommends a dish (adds a 5-star review)
app.post("/api/dishes/:id/recommend", limit, wrap(async (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) return res.status(400).json({ error: "Bad dish id." });
  await store.recommend(id);
  res.status(201).json({ ok: true });
}));

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`Campus Plate running at http://localhost:${port}`);
  console.log(demo ? "Mode: DEMO (built-in sample data). Add Supabase keys to .env for a real database." : "Mode: Supabase database");
});
