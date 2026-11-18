# PocketPal

CodePath WEB103 Final Project

Designed and developed by: Ziqi Wei, Borys Solorzano, Rashidun Rithy

🔗 Link to deployed app:

## About

### Description and Purpose

PocketPal is a full-stack virtual pet web app inspired by the classic
Tamagotchi. Each user adopts a pet and keeps it healthy and happy by managing
its hunger, energy, happiness, and coins.

PocketPal turns pet care into a small life simulation. Pets can go out to
farm, fish, or work part-time to earn coins, but every trip costs energy.
With the coins they earn, users can visit the café to buy snacks and drinks
that restore their pet's stats, or visit the shop to buy outfits and dress
their pet up in the wardrobe. The world reacts to real life: the app uses the
user's real local weather to change which activities are available and how
rewarding they are, and it plays music on Spotify that matches the pet's mood.

The purpose of PocketPal is to give users a light, cozy daily habit: check in
on a pet, make small decisions about how to spend energy and money, and watch
the pet grow over time.


### Inspiration

Our inspiration comes from the Tamagotchi toys many of us grew up with, and
from cozy life-sim games like Animal Crossing and Stardew Valley. We loved the
feeling of taking care of something small every day and the simple loop of
working, earning, and spending.

We wanted to bring that loop to the web and connect it to the real world. Using
real weather makes every day in PocketPal feel different, and matching music to
the pet's mood makes the pet feel more alive. Building a game economy, where
coins go up and down based on user choices, was also a fun way for us to practice
database relationships and data validation.


## Tech Stack

Frontend: React, Vite, React Router, HTML, and CSS

Game: Phaser 4 and TypeScript (the Pocket Pal house, shown inside the pet page)

Backend: Node.js, Express, and PostgreSQL

External APIs:

- [Open-Meteo](https://open-meteo.com/) – real-time weather (free, no API key)
- [Spotify Web API](https://developer.spotify.com/documentation/web-api) – mood-based playlists and playback
- [DiceBear](https://www.dicebear.com/) – generated pixel-art avatars for pet owners
- [Cloudinary](https://cloudinary.com/) – cloud storage for photos users upload for café items

## Features

### ✅ Adopt and Manage a Pet

Users adopt a pet by choosing a character (an axolotl, bunny, cat, or dog, all drawn by our team) and giving it a name and personality. The pet looks like its character everywhere: in the game, the gallery, the shop, and the wardrobe.

- **Starter kit:** every new pet automatically gets 100 coins, a Yellow Tee, and a few snacks in the fridge.
- Users can rename their pet or change its personality.
- Users can release (delete) their pet. A confirmation modal appears first to prevent accidents.

![alt text](Adopt&manage.gif)

### ✅ Your Pet's House

The pet lives in the Pocket Pal game, a 2.5D pixel-art house (living room & kitchen, bedroom, bathroom, and garden) built with Phaser and shown right on the pet page. The page above it shows the pet's level, coins, mood, and its hunger, energy, happiness, and **hygiene**.

- Click to walk (or use WASD). Clicking furniture walks the pet over and changes its stats: the sofa, TV and bookshelf fill happiness, the bed restores energy, and the toilet and shower fill hygiene.
- Mini games: cook a burger at the stove, wash the dishes, wash your hands, go fishing, care for garden plants, and watch the sky.
- The fridge holds the food bought at the café. The closet holds the clothes bought at the shop.
- Everything is saved on the server: every stat change goes through the API, which checks it, and stats drop in real time, even while the user is away.

![alt text](<pet's house.gif>)

### ✅ Go Out with Real Weather

Users send their pet out to farm, fish, or work a part-time job. Each activity costs energy and rewards coins, crops, or experience. A pet cannot go out without enough energy.

- The app uses the Open-Meteo API to get the user's real local weather.
- Weather changes the world: rain makes crops grow faster, sunny days give a fishing bonus, and storms keep the pet at home.

![alt text](<go out with real weather.gif>)

### ✅ Café and Custom Menu Items

Users spend coins at the café on drinks and snacks that restore energy, hunger, or happiness. Food goes into the fridge in the pet's house, where the pet can eat it later.

- Users can create their own menu items, such as "Matcha Cake: +20 energy for 30 coins", and edit or delete the items they created.
- Users can upload a photo for their custom item. The photo is stored on Cloudinary and shown on the menu card.

![alt text](<cafe&costom menu.gif>)

### ✅ Shop and Wardrobe

Users buy clothes with their coins: hats and bows, tops, and bottoms. Every item is shown on the pet with the game's sprites. Items the pet cannot afford are disabled.

- Users can filter shop items by slot (head, top, bottom) and sort them by price or name.
- The wardrobe shows everything the pet owns with quantities. Users can equip or unequip outfits, eat food, and sell items (with a confirmation modal). Outfits can also be changed in the closet inside the game.

![alt text](shop&wardrobe.gif)

### ✅ Mood Music with Spotify

The pet's home plays a Spotify playlist that matches its current mood, such as an upbeat playlist when the pet is happy or a calm playlist when it is tired. Users can play it right on the page. Listening together gives the pet +5 happiness (once every 30 minutes).

![alt text](<Mood Music.gif>)

### ✅ Log in with GitHub

Users log in with their GitHub account (OAuth with Passport). Logged-out visitors see a landing page, and logged-in users see their GitHub avatar and username in the navbar with a Logout button. Each account adopts one pet, and only the owner can take care of it. Anyone can browse the Pet Gallery and filter or sort it.

![alt text](<Git Login .gif>)

### ✅ Input Validation

The app validates data before saving it. For example, a pet name must be 1–20 characters, a pet cannot buy an item it cannot afford, a pet cannot start an activity without enough energy, and a custom café item must have a price between 5 and 200 coins.

![alt text](<input Validation.gif>)

### ✅ Reset Database

Users can reset the database to its default state with sample pets, shop items, and activities.

![alt text](Reset.gif)


## Project Structure

```
client/              React website + the Pocket Pal game (one Vite project, two pages)
  index.html         the website
  game.html          the game page, shown in an iframe on the pet page
  src/               React pages and components
  src/game/          the Phaser game (TypeScript); src/game/CLAUDE.md explains it
  public/assets/     game sprites; the website draws the pets from the same walk sheets
server/              Express API + PostgreSQL
  config/            schema and sample data (reset.js, data.js), game rules (gameActions.js)
  controllers/       route handlers; the game uses /api/pets/:id/game*
docs/game/           game art guides, axolotl designs, mockups, art tools
```

## Installation Instructions

You need Node.js 20+ and a PostgreSQL database (local or on Render).

1. Clone the repository and install everything:

   ```bash
   git clone https://github.com/maggieweiq-choco/Capstone-Project_Web103.git
   cd Capstone-Project_Web103
   npm run install:all
   ```

2. Copy `server/.env.example` to `server/.env` and fill in either `DATABASE_URL`
   or the `PG*` variables for your database.
3. For GitHub login, create an OAuth App at https://github.com/settings/developers with
   - Homepage URL: `http://localhost:5173`
   - Authorization callback URL: `http://localhost:5173/auth/github/callback`

   and put its `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` in `server/.env`.
4. Create the tables and sample data:

   ```bash
   npm run reset
   ```

5. Start the backend (port 3001) and the frontend together:

   ```bash
   npm run dev
   ```

6. Open http://localhost:5173 and go to your pet: the game runs on the pet page. The frontend always uses port 5173 (GitHub sends you back there after login), so stop any other app using that port first.

### Deploying on Render

Create a PostgreSQL database and a Web Service on Render, then set the Web Service to:

- **Build command:** `npm run build`
- **Start command:** `npm start`
- **Environment variables:**
  - `DATABASE_URL` = the database's internal connection string
  - `NODE_ENV` = `production` (needed for secure login cookies)
  - `SESSION_SECRET` = any long random string
  - `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` from a second GitHub OAuth App whose callback URL is
    `https://<your-app>.onrender.com/auth/github/callback`
  - `GITHUB_CALLBACK_URL` = that same callback URL

Express serves the built React app, so the whole site is one service. Run
`npm run reset` once from the Render shell (or click **Reset Data** in the app)
to load the sample data.
