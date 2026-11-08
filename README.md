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

Backend: Node.js, Express, and PostgreSQL

External APIs:

- [Open-Meteo](https://open-meteo.com/) – real-time weather (free, no API key)
- [Spotify Web API](https://developer.spotify.com/documentation/web-api) – mood-based playlists and playback
- [DiceBear](https://www.dicebear.com/) – generated pixel-art avatars for pet owners
- [PokeAPI](https://pokeapi.co/) – sprites used for pet species and evolution stages

## Features

### ✅ Adopt and Manage a Pet

Users can adopt a pet by choosing a species and giving it a name and personality. They can view their pet, rename it or change its personality, and release (delete) it.

[gif goes here]

### ✅ Pet Status Dashboard

Each pet has a page with its own URL that shows its hunger, energy, happiness, level, coins, and current outfit. Stats slowly change over time, and the pet's mood and animation change based on how well it is being cared for.

[gif goes here]

### ✅ Starter Kit for New Pets

When a user adopts a new pet, the app automatically gives it a starter kit: 100 coins, a basic outfit, a few snacks, and a small farm plot.

[gif goes here]

### ✅ Go Out: Farm, Fish, and Work

Users can send their pet out to do activities, such as farming, fishing, or working a part-time job. Each activity costs energy and rewards coins, crops, or experience. A pet cannot go out if it does not have enough energy.

[gif goes here]

### ✅ Real Weather World

The app uses the Open-Meteo API to get the user's real local weather. Weather changes the world: rain makes crops grow faster, sunny days give a fishing bonus, and storms keep the pet at home.

[gif goes here]

### ✅ Café

Users can take their pet to the café and spend coins on drinks and snacks that restore energy, hunger, or happiness. The pet's stats and coin balance update immediately on the same page.

[gif goes here]

### ✅ Shop and Wardrobe

Users can browse the shop and buy outfits and accessories with their coins. Items the pet cannot afford are disabled. Bought items go into the wardrobe, where users can equip or unequip them to change their pet's look.

[gif goes here]

### ✅ Inventory

Users can see everything their pet owns, including food, crops, and outfits, with the quantity of each item. Users can use or sell items from the inventory.

[gif goes here]

### ✅ Filter and Sort the Shop

Users can filter shop items by category, such as food, drinks, hats, or clothes, and sort them by price or name.

[gif goes here]

### ✅ Mood Music with Spotify

The pet's home plays a Spotify playlist that matches its current mood, such as an upbeat playlist when the pet is happy or a calm playlist when it is sleepy. Users can play it right on the page, or click the radio in the bedroom. Listening together gives the pet +5 happiness (once every 30 minutes).

[gif goes here]

### ✅ Activity Journal

Every action the pet takes, such as working, eating, buying, or leveling up, is saved to a journal so users can look back at their pet's day and see how coins were earned and spent.

[gif goes here]

### ✅ Create Your Own Café Menu Items

Users can design their own café recipes, such as "Matcha Cake: +20 energy for 30 coins". New items are added to the shared café menu so every pet can buy them. Users can edit or delete the items they created.

[gif goes here]

### ✅ Gift Items to Other Pets

Users can send an item from their inventory to another pet by choosing the pet from a list. The item moves to the other pet's inventory, and both pets' journals record the gift.

[gif goes here]

### ✅ Cheer for Other Pets

In the Pet Gallery, users can browse other players' pets and click Cheer to give a pet a like. The cheer count updates right away without leaving the page, and the gallery can be sorted by most cheers.

[gif goes here]

### ✅ Release Pet Confirmation Modal

A confirmation modal appears before a user releases a pet or sells an item, to help prevent accidental deletion.

[gif goes here]

### ✅ Input Validation

The app validates data before saving it. For example, a pet name must be 1–20 characters, a pet cannot buy an item it cannot afford, a pet cannot start an activity without enough energy, and a custom café item must have a price between 5 and 200 coins.

[gif goes here]

### ✅ Reset Database

Users can reset the database to its default state with sample pets, shop items, and activities.

[gif goes here]

### ✅ Care for Your Pet Around the House

The pet lives in a pixel-art house with three rooms: a living room & kitchen, a bedroom, and a bathroom. Clicking a piece of furniture walks the pet over and changes its stats: the fridge and stove fill hunger, the TV and sofa fill happiness, the bed restores energy, and the sink, toilet, and shower fill the new **hygiene** stat. The front door leads to Go Out and the closet opens the Wardrobe. Every stat slowly drops over time, so users come back to care for their pet again.

[gif goes here]

### ✅ Log in with GitHub

Users log in with their GitHub account (OAuth with Passport). Logged-out visitors see a landing page, and logged-in users see their GitHub avatar and username in the navbar with a Logout button. Each account adopts one pet, and only the owner can take care of it, spend its coins, or release it. Anyone can still browse the Pet Gallery.

[gif goes here]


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

6. Open http://localhost:5173. The frontend always uses port 5173 (GitHub sends you back there after login), so stop any other app using that port first.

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
