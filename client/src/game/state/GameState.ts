// ─────────────────────────────────────────────────────────────
// GAME STATE — the single source of truth for the pal inside the game.
// Every scene reads from here; only this file changes stats.
// It is also the event bus scenes use to talk to each other.
//
// The SERVER owns the pet: stats, coins, clothes, fridge food.
//   - Stats drop locally in real time (same numbers as the server) so the bars move smoothly.
//   - apply(effects, source) shows the change right away AND sends it to the server;
//     the server's answer replaces the local stats (src/game/net/server.ts).
//   - wear() equips the item on the server.
// Game-only data (garden, diary, aquarium, current room) is saved to the pet's
// game_state on the server with save().
// ─────────────────────────────────────────────────────────────
import Phaser from 'phaser';
import {
  AWAY_CAP_HOURS,
  CHARACTERS,
  DEFAULT_CHARACTER,
  AWAY_THRESHOLD_MS,
  DECAY_PER_HOUR,
  DIARY,
  FISH_HUNGER_PER_HOUR,
  FISH_HUNGRY_AT,
  HAPPY_AVERAGE,
  LOW_STAT,
  MoodKey,
  PAL_NAME,
  PLANT_NEED_MS,
  PLANT_NEEDS,
  PLOT_COUNT,
  SAVE_DELAY_MS,
  START_STAT,
  STAT_INFO,
  STAT_KEYS,
  StatKey,
} from '../config';
import type { Effects } from '../data/items';
import { OUTFITS, type Outfit, type OutfitSlot } from '../data/outfits';
import { ROOMS, type RoomId } from '../data/rooms';
import { isEmbedded, onWebsiteMessage, PET_ID, server, tellWebsite, type ServerItem, type ServerPet } from '../net/server';

const HOUR_MS = 60 * 60 * 1000;

export type Stats = Record<StatKey, number>;

export type PlantNeed = keyof typeof PLANT_NEEDS;
/** One garden plot. stage: 0 seed → 1 sprout → 2 young → 3 ready to harvest. Each step needs one care. */
export interface PlotState {
  stage: number;
  /** What the plant needs right now (shows a ! above it), or null. */
  need: PlantNeed | null;
  /** Garden-clock time when it will need care next. */
  nextAt: number;
}

/** One diary page (written at the bedroom desk). */
export interface DiaryEntry {
  /** When it was written (Date.now()). */
  at: number;
  /** One emoji from DIARY.moods. */
  mood: string;
  text: string;
}

/** What changed while the player was away (shown on the welcome-back card). */
export interface AwayReport {
  ms: number;
  deltas: Stats;
  fishHungry: boolean;
}

/** An outfit the pet owns (a clothes item on the server). */
export interface OwnedOutfit {
  itemId: number;
  name: string;
  slot: OutfitSlot;
  /** Outfit id in src/game/data/outfits.ts. */
  outfitId: string;
}

/** Game-only data, saved in the pet's game_state on the server. Stats here are only a snapshot for the welcome-back card. */
interface SaveData {
  version: 2;
  welcomed: boolean;
  lastSeen: number;
  stats: Stats;
  fishHunger: number;
  room: RoomId;
  plots: Array<PlotState | null>;
  gardenMs: number;
  fishCaught: number;
  diary: DiaryEntry[];
}

/** Event names (use these instead of raw strings). */
export const EV = {
  STATS: 'stats', // stats changed by an action
  AWAY: 'away', // AwayReport — player came back
  HOVER: 'hover', // string | null — hint text for the bottom bar
  FLOAT: 'float', // { x, y, text, color } — floating "+20 Hunger" on screen
  MESSAGE: 'message', // string — short message in the bottom bar
  MINIGAME_DONE: 'minigame-done', // MiniGameResult
  OUTFIT: 'outfit', // the pal's clothes changed
  CLOSET: 'closet', // open the outfit picker
  GARDEN: 'garden', // a garden plot changed (planted, needs care, cared for, harvested)
} as const;

const NO_OUTFIT: Outfit = { head: null, top: null, bottom: null };
const SLOTS: OutfitSlot[] = ['head', 'top', 'bottom'];

const clamp = (v: number) => Phaser.Math.Clamp(v, 0, 100);

class GameStateStore extends Phaser.Events.EventEmitter {
  stats: Stats = this.freshStats();
  /** The pet's name from the website. */
  palName = PAL_NAME;
  /** The pet's character (picked when adopting): which walk sheet to draw. */
  character = DEFAULT_CHARACTER;
  fishHunger = 0;
  outfit: Outfit = { ...NO_OUTFIT };
  /** Server item id of what's worn in each slot (to take it off). */
  private wornItemIds: Record<OutfitSlot, number | null> = { head: null, top: null, bottom: null };
  room: RoomId = 'living';
  /** True until the player closes the first welcome card. */
  isNewGame = true;
  /** Welcome-back report waiting for the HUD to show it. */
  pendingAway: AwayReport | null = null;
  /** True while a pop-up card, mini game or website screen (fridge) is open — the room ignores clicks. */
  modalOpen = false;
  /** Garden plots (null = empty). */
  plots: Array<PlotState | null> = Array(PLOT_COUNT).fill(null);
  /** Garden clock in ms (real time). Plant timers use it. */
  gardenMs = 0;
  fishCaught = 0;
  /** Diary entries, oldest first. */
  diary: DiaryEntry[] = [];

  private lastTick = Date.now();
  private loaded = false;
  /** Server requests still on their way; their answers only replace the local stats when none are left. */
  private pending = 0;
  private syncing: Promise<void> | null = null;
  private saveTimer: number | null = null;

  private freshStats(): Stats {
    return { hunger: START_STAT, happiness: START_STAT, energy: START_STAT, hygiene: START_STAT };
  }

  // ── Server ────────────────────────────────────────────────

  /** Load the pet from the server. Call once at boot (throws if the game wasn't opened from the website). */
  async load(): Promise<void> {
    if (!PET_ID) throw new Error('Open Pocket Pal from your pet page on the website.');
    const { pet, save } = await server.loadGame();
    this.applyServerPet(pet);
    this.readSave(save as Partial<SaveData>);
    this.lastTick = Date.now();
    this.loaded = true;

    onWebsiteMessage((message) => {
      if (message.type === 'pet') this.applyServerPet(message.pet);
      if (message.type === 'closed') this.modalOpen = false;
    });
    window.addEventListener('pagehide', () => this.flush(true));
  }

  /** Take the stats, name and clothes from the server's copy of the pet. */
  applyServerPet(pet: ServerPet): void {
    for (const k of STAT_KEYS) this.stats[k] = clamp(Number(pet[k] ?? this.stats[k]));
    this.palName = pet.name || PAL_NAME;
    this.character = CHARACTERS[pet.character_key] ? pet.character_key : DEFAULT_CHARACTER;

    const outfit: Outfit = { ...NO_OUTFIT };
    this.wornItemIds = { head: null, top: null, bottom: null };
    for (const item of pet.equipped ?? []) {
      const slot = item.category as OutfitSlot;
      if (!SLOTS.includes(slot)) continue;
      this.wornItemIds[slot] = item.id;
      if (item.sprite_key && OUTFITS[item.sprite_key]) outfit[slot] = item.sprite_key;
    }
    if (JSON.stringify(outfit) !== JSON.stringify(this.outfit)) {
      this.outfit = outfit;
      this.emit(EV.OUTFIT, this.outfit);
    }
    this.emit(EV.STATS, {});
  }

  /** Ask the server for the pet now (stats after real-time decay) and tell the website. */
  sync(): Promise<void> {
    if (!this.loaded) return Promise.resolve();
    this.syncing ??= server
      .getPet()
      .then((pet) => {
        if (this.pending === 0) this.applyServerPet(pet);
        tellWebsite({ type: 'pet', pet });
      })
      .catch(() => {
        /* offline for a moment — keep the local numbers */
      })
      .finally(() => (this.syncing = null));
    return this.syncing;
  }

  /** Run one server request that returns the pet; show its answer when it's the last one in flight. */
  private send(request: () => Promise<{ pet: ServerPet }>, failText: string): void {
    if (!this.loaded) return;
    this.pending++;
    request()
      .then(({ pet }) => {
        this.pending--;
        if (this.pending === 0) this.applyServerPet(pet);
        tellWebsite({ type: 'pet', pet });
      })
      .catch((error: Error) => {
        this.pending--;
        this.emit(EV.MESSAGE, `${failText} ${error.message}`);
        this.sync();
      });
  }

  /** Texture key of this pet's walk sheet. */
  get palSheet(): string {
    return CHARACTERS[this.character].sheet;
  }

  // ── Time ──────────────────────────────────────────────────

  /**
   * Call every frame. Uses the real clock, so it also catches up
   * after the tab was hidden or the computer slept.
   */
  tick(now = Date.now()): void {
    const dt = now - this.lastTick;
    this.lastTick = now;
    if (dt <= 0) return;

    if (dt > AWAY_THRESHOLD_MS) {
      this.cameBack(dt);
      return;
    }
    this.decay(dt / HOUR_MS);
    this.advanceGarden(dt);
  }

  private decay(hours: number): void {
    for (const k of STAT_KEYS) this.stats[k] = clamp(this.stats[k] - DECAY_PER_HOUR[k] * hours);
    this.fishHunger = clamp(this.fishHunger + FISH_HUNGER_PER_HOUR * hours);
  }

  /** The aquarium and garden keep going while you're away (fish hunger capped like the stats). */
  private awayInGame(ms: number): void {
    this.fishHunger = clamp(this.fishHunger + FISH_HUNGER_PER_HOUR * Math.min(ms / HOUR_MS, AWAY_CAP_HOURS));
    this.advanceGarden(ms);
  }

  /** The tab was hidden / the computer slept: get the real stats from the server and show what changed. */
  private cameBack(ms: number): void {
    this.awayInGame(ms);
    const before = { ...this.stats };
    this.sync().then(() => {
      const deltas = {} as Stats;
      for (const k of STAT_KEYS) deltas[k] = Math.round(this.stats[k] - before[k]);
      this.reportAway({ ms, deltas, fishHungry: this.fishHungry() });
    });
  }

  private reportAway(report: AwayReport): void {
    this.pendingAway = report;
    this.emit(EV.AWAY, report);
  }

  // ── Stats ─────────────────────────────────────────────────

  /**
   * Add effects to the stats. Returns what actually changed (after 0..100 clamping).
   * `source` = the item id or mini game key; the server only accepts sources listed in
   * server/config/gameActions.js and clamps the numbers.
   */
  apply(effects: Effects, source: string): Effects {
    const changed: Effects = {};
    for (const k of STAT_KEYS) {
      const add = effects[k];
      if (!add) continue;
      const before = this.stats[k];
      this.stats[k] = clamp(before + add);
      const real = Math.round(this.stats[k] - before);
      if (real !== 0) changed[k] = real;
    }
    this.emit(EV.STATS, changed);
    if (Object.keys(changed).length > 0) this.send(() => server.action(source, effects), "Couldn't save that:");
    return changed;
  }

  lowestStat(): StatKey {
    return STAT_KEYS.reduce((low, k) => (this.stats[k] < this.stats[low] ? k : low), STAT_KEYS[0]);
  }

  /** Which face the pal should show right now. */
  mood(): MoodKey {
    const low = this.lowestStat();
    if (this.stats[low] < LOW_STAT) return STAT_INFO[low].lowMood;
    const avg = STAT_KEYS.reduce((sum, k) => sum + this.stats[k], 0) / STAT_KEYS.length;
    return avg >= HAPPY_AVERAGE ? 'happy' : 'ok';
  }

  /** The stat the pal is asking for (shown in its thought bubble), or null if all is fine. */
  currentNeed(): StatKey | null {
    const low = this.lowestStat();
    return this.stats[low] < LOW_STAT ? low : null;
  }

  // ── Fridge (food lives on the server; the website shows the fridge screen) ──

  /** Open the fridge. Returns false when the game runs outside the website (no fridge screen). */
  openFridge(): boolean {
    if (!isEmbedded) return false;
    this.modalOpen = true;
    this.emit(EV.HOVER, null);
    tellWebsite({ type: 'open', page: 'fridge' });
    return true;
  }

  // ── Aquarium (pets of your pet) ───────────────────────────

  fishHungry(): boolean {
    return this.fishHunger >= FISH_HUNGRY_AT;
  }

  feedFish(): void {
    this.fishHunger = 0;
    this.save();
  }

  // ── Garden ────────────────────────────────────────────────

  /** Move the garden clock on; plants whose timer ran out start needing care. */
  private advanceGarden(ms: number): void {
    this.gardenMs += ms;
    let changed = false;
    this.plots.forEach((p) => {
      if (p && p.need === null && p.stage < 3 && this.gardenMs >= p.nextAt) {
        p.need = this.pickNeed(p.stage);
        changed = true;
      }
    });
    if (changed) {
      this.emit(EV.GARDEN);
      this.save();
    }
  }

  private pickNeed(stage: number): PlantNeed {
    // A seed has no leaves to trim yet.
    const entries = (Object.entries(PLANT_NEEDS) as Array<[PlantNeed, number]>).filter(([n]) => stage > 0 || n !== 'trim');
    let roll = Math.random() * entries.reduce((sum, [, w]) => sum + w, 0);
    for (const [need, w] of entries) {
      roll -= w;
      if (roll < 0) return need;
    }
    return entries[0][0];
  }

  plantSeed(i: number): void {
    this.plots[i] = { stage: 0, need: null, nextAt: this.gardenMs + PLANT_NEED_MS };
    this.emit(EV.GARDEN);
    this.save();
  }

  /** The plant got what it needed: it grows one stage. */
  carePlant(i: number): void {
    const p = this.plots[i];
    if (!p) return;
    p.need = null;
    p.stage = Math.min(3, p.stage + 1);
    p.nextAt = this.gardenMs + PLANT_NEED_MS;
    this.emit(EV.GARDEN);
    this.save();
  }

  harvest(i: number): void {
    this.plots[i] = null;
    this.emit(EV.GARDEN);
    this.save();
  }

  addFish(): void {
    this.fishCaught++;
    this.save();
  }

  // ── Diary ─────────────────────────────────────────────────

  addDiaryEntry(mood: string, text: string): DiaryEntry {
    const entry: DiaryEntry = { at: Date.now(), mood, text: text.slice(0, DIARY.maxChars) };
    this.diary.push(entry);
    if (this.diary.length > DIARY.maxEntries) this.diary.splice(0, this.diary.length - DIARY.maxEntries);
    this.save();
    return entry;
  }

  // ── Outfits (clothes are items on the server, bought in the website's Shop) ──

  /** The clothes the pet owns that the game can draw. */
  async ownedOutfits(): Promise<OwnedOutfit[]> {
    const items: ServerItem[] = await server.inventory();
    return items
      .filter((i) => i.sprite_key && OUTFITS[i.sprite_key] && OUTFITS[i.sprite_key].slot === i.category)
      .map((i) => ({ itemId: i.id, name: i.name, slot: i.category as OutfitSlot, outfitId: i.sprite_key! }));
  }

  /** Put on (or take off with null) the clothes for one slot. */
  wear(slot: OutfitSlot, item: OwnedOutfit | null): void {
    const worn = this.wornItemIds[slot];
    this.outfit = { ...this.outfit, [slot]: item?.outfitId ?? null };
    this.wornItemIds[slot] = item?.itemId ?? null;
    this.emit(EV.OUTFIT, this.outfit);
    if (item) this.send(() => server.equip(item.itemId, true), "Couldn't change clothes:");
    else if (worn) this.send(() => server.equip(worn, false), "Couldn't change clothes:");
  }

  // ── Save / load (game-only data, on the server) ───────────

  /** Save soon. Many changes in a row become one request. */
  save(): void {
    if (!this.loaded || this.saveTimer !== null) return;
    this.saveTimer = window.setTimeout(() => this.flush(), SAVE_DELAY_MS);
  }

  /** Save right now. keepalive = the page is closing. */
  flush(keepalive = false): void {
    if (this.saveTimer !== null) window.clearTimeout(this.saveTimer);
    this.saveTimer = null;
    if (!this.loaded) return;
    const data: SaveData = {
      version: 2,
      welcomed: !this.isNewGame,
      lastSeen: Date.now(),
      stats: { ...this.stats },
      fishHunger: this.fishHunger,
      room: this.room,
      plots: this.plots,
      gardenMs: this.gardenMs,
      fishCaught: this.fishCaught,
      diary: this.diary,
    };
    server.save(data, keepalive).catch(() => {
      /* try again with the next save */
    });
  }

  /** Read the game-only save and work out what happened while the player was away. */
  private readSave(data: Partial<SaveData>): void {
    this.isNewGame = !data.welcomed;
    this.fishHunger = clamp(Number(data.fishHunger ?? 0));
    this.room = data.room && ROOMS[data.room] ? data.room : 'living';
    this.gardenMs = Number(data.gardenMs ?? 0);
    this.fishCaught = Number(data.fishCaught ?? 0);
    this.diary = (Array.isArray(data.diary) ? data.diary : [])
      .filter((e) => e && typeof e.text === 'string')
      .map((e) => ({ at: Number(e.at) || 0, mood: String(e.mood ?? ''), text: e.text.slice(0, DIARY.maxChars) }))
      .slice(-DIARY.maxEntries);
    this.plots = Array.from({ length: PLOT_COUNT }, (_, i) => {
      const p = data.plots?.[i];
      return p ? { stage: Number(p.stage) || 0, need: p.need ?? null, nextAt: Number(p.nextAt) || 0 } : null;
    });

    const away = data.lastSeen ? Date.now() - Number(data.lastSeen) : 0;
    if (away > AWAY_THRESHOLD_MS) {
      this.awayInGame(away);
      // The server already took the stat loss; compare with what the game saw last time.
      const deltas = {} as Stats;
      for (const k of STAT_KEYS) deltas[k] = Math.round(this.stats[k] - Number(data.stats?.[k] ?? this.stats[k]));
      this.pendingAway = { ms: away, deltas, fishHungry: this.fishHungry() };
    }
  }
}

/** The one shared game state. Import this anywhere: `import { GameState } from '../state/GameState'`. */
export const GameState = new GameStateStore();
