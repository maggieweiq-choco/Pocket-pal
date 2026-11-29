# The Pocket Pal house: how the game works

This is the game part of PocketPal: the pixel-art house on each pet's home page, where the pet lives and you look after it. This page explains what players can do, how the game and the website fit together, and what the team can change without much effort. For setup and the tech stack, see the [main README](../../README.md).

![Pip walking around the house](art/pip_walk_room.gif)

---

## In one minute

- **One pet per account.** Players choose an axolotl, bunny, cat, or dog when they adopt.
- **Four needs:** Hunger, Energy, Happiness, and Hygiene, each from 0 to 100. A new pet starts at 80 in each.
- **Needs drop in real time**, even when the tab is closed. Come back after a few hours and the pet will want something.
- **The player helps by using things in the house.** Click the floor to walk, click furniture to use it. Some furniture opens a short mini game.
- **The pet never dies.** At 0 it just looks sad and shows what it needs. Time away counts for at most 12 hours, so a week away isn't punished more than an overnight absence.

## The daily loop

```
   come back  →  needs have dropped, a thought bubble shows what the pet wants
       ↓
   look after it in the house  (bed, shower, sofa, mini games, fridge)
       ↓
   go out (website, "Go Out")  →  costs energy, earns coins and XP
       ↓
   spend coins (Café → food in the fridge, Shop → clothes in the closet)
```

The house is where needs get filled. The website pages (Go Out, Café, Shop) are where coins are earned and spent.

## What's in the house

Four rooms connected by doors: **living room & kitchen**, **bedroom**, **bathroom**, and **garden**. Hovering over anything shows what it does.

| Room | Thing | What the player does | Effect (most it can give) |
|---|---|---|---|
| Living room & kitchen | Stove | 🍔 Burger mini game | Hunger up to +40, depending on how well you cook |
| | Kitchen sink | 🍽️ Dish-washing mini game | Happiness +25 |
| | Fridge | Eat food bought at the Café | Depends on the food |
| | Sofa / armchair + TV | Relax | Happiness +20, Energy +10 |
| | Bookshelf | Read | Happiness +15, Energy +5 |
| | Aquarium | Feed the fish ("pets of your pet"; they get hungry too) | Happiness +15 |
| Bedroom | Bed | Nap | Energy +45 |
| | Closet | Change outfit (clothes bought in the Shop) | Happiness +5 |
| | Desk | 📔 Write a diary entry with mood stickers | Happiness +5 |
| | Toy box | *Coming soon* | none |
| Bathroom | Shower | Wash (the pet steps behind the curtain) | Hygiene +45 |
| | Sink | 🧼 Hand-washing mini game | Hygiene +34 |
| | Toilet | Use it | Hygiene +10 |
| Garden | Garden plots (6) | Plant tomatoes, then water, trim, or sing to them when they show **!**, and pick them | Hunger +15 when picked |
| | Pond | 🎣 Fishing mini game | Happiness +25 (uses a little energy) |
| | Apple tree | Lie down and watch the sky (clouds, sunset, or stars, matching the real time of day) | Energy +15, Happiness +10 |
| | Swing | Swing | Happiness +15 (uses a little energy) |

## How it feels alive

- **Thought bubbles.** When a need drops below 35, the pet's face changes and a bubble shows what it wants.
- **Idle chores.** Leave the pet alone for about 25 seconds and it starts small chores on its own, like dusting the books or making the bed.
- **Welcome back.** After time away, a card shows what changed while you were gone.
- **Real-world touches** on the website around the game: the local weather (from the player's location, with their permission) changes what the pet can do when it goes out, and the music player matches the pet's mood.

## How fast needs drop

| Need | Points lost per hour | From full (100) to "low" (35) |
|---|---|---|
| Hunger | 6 | about 11 hours |
| Happiness | 5 | about 13 hours |
| Energy | 4 | about 16 hours |
| Hygiene | 3 | about 22 hours |

In practice, a player who checks in once or twice a day keeps the pet in good shape, which is the habit the game is designed around.

## How the game and the website share data

The game runs inside the pet's home page. It **does not keep its own copy of the important data**. The pet's needs, coins, clothes, and fridge contents live on the PocketPal server, the same data the website pages use. That gives three things:

1. **Everything stays in sync.** Food bought at the Café shows up in the fridge right away, and clothes from the Shop show up in the closet.
2. **Progress follows the account**, not the browser. Log in on another computer and the pet is the same.
3. **It can't be cheated from the browser.** The game asks the server "the player used the shower". The server checks that this is a real action and caps the effect (the shower can give at most +45 hygiene, and nothing in the house can hand out coins). Coins only change through the website's Go Out, Café, and Shop pages.

Things that only matter inside the game (garden plants, diary entries, fish hunger) are saved with the pet as well, automatically every 30 seconds and when the player leaves.

## What the team can change easily

| Change | Effort | Who |
|---|---|---|
| How much an action gives (e.g. bed gives +30 instead of +45) | Change one number in the game and the matching limit on the server | Developer, minutes |
| How fast needs drop | One number per need | Developer, minutes |
| Redraw a piece of furniture or a room | Replace the image file with the same size | Artist, no code |
| New outfit in the Shop | New sprite sheet plus a short list entry | Artist + developer, about an hour |
| New piece of furniture | Image, plus where it goes and what it does | Artist + developer, an hour or two |
| New mini game | Copy an existing one and change it | Developer, half a day or more |
| New pet character | A full walk animation sheet plus a list entry | Artist (most of the work) + developer |

## Known gaps and ideas

- **Toy box** is in the bedroom but not playable yet.
- **Levelling up doesn't unlock anything** yet (it raises happiness once). Unlockable clothes, furniture, or rooms would give XP a purpose.
- **Phones:** the house was designed for a mouse and keyboard and hasn't been tested on phones yet.
- **No sound effects or music inside the game** itself (the website's Spotify player covers music).

---

## For developers and artists

- **Code:** `client/src/game/` (Phaser 4 + TypeScript). Built together with the website by `npm run dev` / `npm run build` at the repo root, and served at `/game.html?pet=<id>`. `client/src/game/CLAUDE.md` has the architecture notes and conventions.
- **Talking to the server:** only `state/GameState.ts` calls the server, through `net/server.ts`. The allowed actions and their limits are in `server/config/gameActions.js`; keep them in step with `client/src/game/data/items.ts` and `client/src/game/config.ts`.
- **Furniture and rooms:** `client/src/game/data/items.ts` (what each thing does) and `data/rooms.ts` (what goes where, doors, floors).
- **Balance:** `client/src/game/config.ts` (decay, timings, mood thresholds). The server uses the same decay numbers.
- **Art:** sprites are PNGs in `client/public/assets/sprites/`. Guides in [`art/`](art/): [editing sprites](art/HOW-TO-EDIT-SPRITES.md), [2x room sprites](art/ROOM-SPRITES-2X.md), [walk animation](art/WALK-ANIMATION.md), and the palette (`pocket-pal-palette.gpl` for Aseprite, Piskel, or Pixelorama).
