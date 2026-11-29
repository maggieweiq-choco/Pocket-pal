# PocketPal 🐾

A full-stack virtual pet web app. Adopt a pixel-art pal, take care of it in a little 2.5D house, send it out to earn coins, and spend those coins at the café and the shop. The world follows real life: your local weather changes what your pet can do, and Spotify plays music that fits its mood.

[![Tests](https://github.com/maggieweiq-choco/Pocket-pal/actions/workflows/test.yml/badge.svg)](https://github.com/maggieweiq-choco/Pocket-pal/actions/workflows/test.yml)

**Stack:** React · Vite · Phaser 4 · TypeScript · Node.js · Express · PostgreSQL (Neon) · GitHub OAuth · Render

### 🔗 [Play it live → pocket-pal-iyhx.onrender.com](https://pocket-pal-iyhx.onrender.com)

Click **🎮 Try the demo** to jump straight in, no sign-up needed. The site runs on free hosting, so the first visit after a quiet spell can take up to a minute to wake up.

![Your pet's house](<pet's house.gif>)

---

## How it works

Think Tamagotchi, but in your browser.

Your pet has four needs: **hunger, energy, happiness, and hygiene**. They slowly drop over real time, even when the tab is closed. Come back after a few hours and your pal will be hungry, sleepy, or in need of a shower.

To take care of it, you spend **energy** to earn **coins**, then spend coins on what your pet needs:

```
 go out (farm / fish / work)  →  earn coins, crops, XP
          ↓
 café → food & drinks         →  fill hunger and energy
 shop → hats, tops, bottoms   →  dress your pet up
          ↓
 back home: eat, nap, shower, play mini games
```

Every choice moves the numbers, and there's never quite enough energy for everything. Real weather and mood music make each visit feel a little different.

---

## Features

### Adopt and manage a pet
Pick one of four characters (axolotl, bunny, cat, or dog, all drawn by our team), then give it a name and a personality. Every new pet gets a starter kit: 100 coins, a Yellow Tee, and some snacks in the fridge. You can rename your pet or release it later; a confirmation step comes first.

![Adopt and manage](Adopt&manage.gif)

### A house you can walk around in
Home is a 2.5D pixel-art house made in Phaser, with four rooms connected by real doors. Walk by clicking or with WASD, and click any piece of furniture to use it.

- **Living room & kitchen:** relax on the sofa, browse the bookshelf, or play the burger-cooking and dish-washing mini games. Food from the café waits in the fridge.
- **Bedroom:** sleep to recharge, change outfits at the closet, and keep a diary at the desk.
- **Bathroom:** a shower that fully refills hygiene, running water, curtain, and all.
- **Garden:** grow tomatoes from seed. Each plant asks for a bit of care before its next growth stage. There's also a fishing pond and an apple tree to nap under, where the sky shifts with the actual time of day.

Your pet doesn't just stand still. If you stop clicking, it finds small chores around the house on its own, and when one of its stats runs low, an icon appears over its head so you know what it needs.

### Go out, with real weather
Send your pet to farm, fish, or work a part-time job. Each trip costs energy and earns coins, crops, or XP. With your permission, the browser shares your location (rounded to about 1 km) and the app reads the local weather from Open-Meteo, shown right in the top bar: rain makes crops grow faster, sunny days give a fishing bonus, and storms keep everyone home.

![Go out with real weather](<go out with real weather.gif>)

### Café with custom menu items
Spend coins on food and drinks that restore your pet's stats. Users can add their own menu items, such as "Matcha Cake: +20 energy for 30 coins", with a photo stored on Cloudinary.

![Café and custom menu](<cafe&costom menu.gif>)

### Shop and wardrobe
Buy hats, tops, and bottoms, and see them on your pet right away. You can filter by slot and sort by price or name. The wardrobe tracks how many of each item you own, and from there you can equip outfits, eat food, or sell things back.

![Shop and wardrobe](shop&wardrobe.gif)

### Mood music with Spotify
The pet's home plays a Spotify playlist that matches its current mood: upbeat when it's happy, calm when it's tired. Listening together gives +5 happiness, at most once every 30 minutes.

![Mood music](<Mood Music.gif>)

### Log in with email or GitHub
Create an account with an email and password, or sign in with GitHub (OAuth through Passport). "Forgot password?" emails a reset link. The two kinds of accounts are separate: an email can be used once for email login, even if a GitHub account has the same address. Each account adopts one pet, and only its owner can take care of it. Anyone can browse the public Pet Gallery.

![GitHub login](<Git Login .gif>)

---

## Engineering highlights

The game runs in the browser, but the server and the database decide what's true. Here is how that works:

- **Rules live in the database.** The schema uses `CHECK` constraints to keep stats between 0 and 100, coins at zero or above, name lengths within limits, and categories to a fixed list. Foreign keys use `CASCADE` or `SET NULL` on purpose. Even a buggy request can't save an impossible pet.
- **Passwords are never stored.** Email accounts store a salted `scrypt` hash (Node's built-in crypto, no extra packages), compared in constant time. A wrong email and a wrong password get the same error message.
- **Password reset links** are random, single-use, expire after an hour, and only their SHA-256 hash is stored. The reply to "Forgot password?" is the same whether or not the email has an account.
- **Log out everywhere.** Each session stores a per-user counter. A password reset bumps the counter, which instantly ends every other session for that user, even with in-memory sessions.
- **Transactions with row locks.** Every action that changes a pet (buying, selling, using an item, an activity, a game action) runs in one transaction that starts with `SELECT … FOR UPDATE`. Two clicks at the same moment can't spend the same coins twice.
- **Stats drop based on time, without a cron job.** The server doesn't run a timer. Each time it loads a pet, it works out how much each stat should have dropped since the pet was last cared for, applies that, and caps time away at 12 hours. Stats are stored as `REAL` so they fall smoothly, and the API returns them rounded.
- **The server never trusts the game.** The Phaser client sends something like "the player used the sofa", along with the effects it wants. The server checks the source against an allowlist and clamps each effect to its allowed range, so typing `+1000 hunger` into the console does nothing.
- **Every action is logged.** Each change is recorded in a journal table with the coins and stats it changed. That gives a full history of the economy that's easy to analyze later; old habits from my data work.
- **External APIs are handled defensively.** Weather results are cached for 10 minutes per location, requests time out after 5 seconds, and if the weather service fails the app falls back to sunny instead of breaking the page.
- **Demo accounts.** "Try the demo" creates a guest with a ready-made pet. Guest pets stay out of the public gallery, a guest who signs up keeps their pet, and guests older than a day are cleaned up every hour.
- **Rate limits.** Logins, sign-ups, demo accounts and reset emails are limited per IP, so passwords can't be guessed in bulk.
- **Tested in CI.** API tests (Node's built-in test runner) start the real server against a fresh Postgres and check sign-up rules, coin spending, ownership checks, game-input clamping, the demo flow and rate limiting on every push.
- **Clear errors.** One central Express error handler turns Postgres errors into readable HTTP responses: a unique-constraint violation returns `409`, a failed check constraint returns `400`.
- **One service to deploy.** In production, Express serves the built React app and the API from a single Render web service.

---

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 18, React Router, Vite, CSS |
| Game | Phaser 4, TypeScript |
| Backend | Node.js, Express 5, Passport (GitHub OAuth), express-session |
| Database | PostgreSQL (`pg`) |
| External APIs | [Open-Meteo](https://open-meteo.com/) (weather), [Spotify Web API](https://developer.spotify.com/documentation/web-api), [Cloudinary](https://cloudinary.com/) (image uploads), [DiceBear](https://www.dicebear.com/) (avatars) |
| Hosting | Render |

---

## Project structure

```
client/              React site + the Phaser game (one Vite project, two pages)
  src/pages/         Welcome, Gallery, PetHome, GoOut, Cafe, Shop, Wardrobe
  src/components/    shared UI (stat bars, modals, toasts, sprites)
  src/game/          the Phaser game in TypeScript (scenes, mini games, state)
  public/assets/     sprite sheets, shared by the site and the game
server/              Express API
  config/            schema + seed data (reset.js, data.js), game rules (gameActions.js)
  controllers/       route handlers
  routes/            pets, items, auth, spotify
  test/              API tests (npm test)
  utils/             stat decay and mood, weather, Spotify, Cloudinary helpers
planning/            user stories, wireframes, ER diagram
.github/workflows/   CI: API tests + client build on every push
docs/game/           pixel-art guides and palette
```

---

## Run it locally

You'll need Node.js 20+ and a PostgreSQL database.

```bash
git clone https://github.com/maggieweiq-choco/Pocket-pal.git
cd Pocket-pal
npm run install:all
cp server/.env.example server/.env   # then fill in the database settings
npm run reset                        # create the tables and load sample data
npm run dev                          # API on :3001, frontend on :5173
```

Run the API tests against a **throwaway** database (it gets wiped):

```bash
TEST_DATABASE_URL=postgres://user:pass@localhost:5432/pocketpal_test npm test --prefix server
```

Open http://localhost:5173.

**Optional integrations** (put the keys in `server/.env`; the comments in `.env.example` explain each one):

- **GitHub login:** create an OAuth App with callback URL `http://localhost:5173/auth/github/callback`.
- **Spotify:** create an app with redirect URI `http://127.0.0.1:3001/auth/spotify/callback`.
- **Cloudinary:** a free account enables photo uploads for café items.
- **Email (password reset):** set `BREVO_API_KEY` or `RESEND_API_KEY`, plus `EMAIL_FROM`. Without them, emails are printed to the server console, which is handy for local testing.

<details>
<summary><b>Deploy (Render + Neon)</b></summary>

The live site runs as one free **Render** Web Service (Express serves the API and the built React app), with the database on **Neon** (free Postgres that doesn't expire; Render's free Postgres is deleted after 30 days).

1. **Database:** create a Neon project and copy its *pooled* connection string.
2. **Load the tables once, from your computer:** put that string in `server/.env` as `DATABASE_URL`, then run `npm run reset`. (Render's free plan has no shell, so this step happens locally.) After that, the server adds any new columns and tables itself when it starts, so updates never need a reset.
3. **Web Service** on Render, connected to this repo:
   - **Build command:** `npm run build`
   - **Start command:** `npm start`
   - **Environment variables:** `DATABASE_URL` (the Neon string), `NODE_ENV=production`, `SESSION_SECRET` (any long random string), and `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` / `GITHUB_CALLBACK_URL` from a GitHub OAuth App whose callback is `https://<your-app>.onrender.com/auth/github/callback`. Optional: `BREVO_API_KEY` + `EMAIL_FROM` for password-reset emails, `CLOUDINARY_*` for photo uploads.

Every push to `main` redeploys automatically.

</details>

---

## License

[MIT](LICENSE) © 2026 Ziqi Wei and Borys Solorzano
