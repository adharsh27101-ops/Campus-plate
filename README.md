# Campus Plate

Student meal planner. Pick your area, set today's budget, and get a breakfast, lunch and dinner plan built from the dishes seniors recommend.

**Features:** budget ring and auto-planner, veg/non-veg filter, search and sort, senior recommendations, "Near me" (uses live location to pick the closest campus area), add-a-dish form, mobile-friendly layout.

## Run it (2 minutes, no database needed)
1. Install Node.js (LTS) from https://nodejs.org
2. Open a terminal in this folder and run:
   ```
   npm install
   npm start
   ```
3. Open http://localhost:3000

It starts in **demo mode** with built-in sample data. Dishes you add in demo mode reset when the server restarts.

## Use a real database (Supabase, optional)
1. Create a free project at https://supabase.com
2. SQL Editor -> New query -> paste all of `setup.sql` -> Run
3. Project Settings -> API: copy the Project URL and the secret key
4. Copy `.env.example` to `.env` and fill in `SUPABASE_URL` and `SUPABASE_SECRET_KEY`
5. `npm start` (the page badge changes from "Demo data" to "Live database")

Keep the secret key only in `.env`. Never upload `.env` to GitHub.

## Make it yours
- **Real restaurants:** edit `data/seed.js` (demo mode) or the inserts in `setup.sql` / Supabase Table Editor.
- **Near me:** set the real `lat` / `lng` of each area (right-click a place in Google Maps to copy coordinates).
- **Photos:** each dish has an `image` field. Use a name from `public/img` (dosa, biryani, meals, idli, curdrice, kothu, egg, pongal, parotta, shawarma) or a full `https://` photo link.

## Files
- `server.js`: Express API + database switch (demo or Supabase)
- `public/`: the website (`index.html`, `style.css`, `app.js`, `img/`)
- `data/seed.js`: sample data for demo mode
- `setup.sql`: database tables and sample data
