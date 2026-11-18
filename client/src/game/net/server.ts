// ─────────────────────────────────────────────────────────────
// SERVER + WEBSITE LINK — the only file that talks outside the game.
//
// The website shows the game in an <iframe src="/game.html?pet=<id>">
// (client/src/components/GameFrame.jsx). Same origin, so the login cookie
// goes with every request and the Express API (server/) is the source of
// truth for stats, coins, clothes and the fridge. GameState is the only
// file that calls this.
// ─────────────────────────────────────────────────────────────
import type { StatKey } from '../config';
import type { Effects } from '../data/items';

/** The pet as the API returns it (server/utils/pets.js getPetView). */
export interface ServerPet extends Record<StatKey, number> {
  id: number;
  name: string;
  /** Character key (axolotl, bunny, cat, dog) — see CHARACTERS in config.ts. */
  character_key: string;
  coins: number;
  mood: string;
  equipped: Array<{ id: number; name: string; category: string; sprite_key: string | null }>;
}

/** One row of GET /api/pets/:id/inventory. */
export interface ServerItem {
  id: number;
  name: string;
  category: string;
  sprite_key: string | null;
  quantity: number;
  is_equipped: boolean;
}

/** The pet this game is for (from ?pet=<id>), or null when the page was opened by hand. */
export const PET_ID: number | null = Number(new URLSearchParams(window.location.search).get('pet')) || null;

async function request<T>(path: string, init: { method?: string; body?: unknown; keepalive?: boolean } = {}): Promise<T> {
  const response = await fetch(`/api/pets/${PET_ID}${path}`, {
    method: init.method ?? 'GET',
    headers: init.body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    keepalive: init.keepalive,
  });
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status})`);
  return data as T;
}

export const server = {
  /** The pet + the game's own save data (garden, diary, …). */
  loadGame: () => request<{ pet: ServerPet; save: Record<string, unknown> }>('/game'),
  /** The pet now (stats after real-time decay). */
  getPet: () => request<ServerPet>(''),
  /** The pal used something / finished a mini game. The server clamps the effects (server/config/gameActions.js). */
  action: (source: string, effects: Effects) => request<{ pet: ServerPet }>('/game/actions', { method: 'POST', body: { source, effects } }),
  /** Game-only data. keepalive lets it finish while the page is closing. */
  save: (save: object, keepalive = false) => request<void>('/game/save', { method: 'PUT', body: { save }, keepalive }),
  inventory: () => request<ServerItem[]>('/inventory'),
  equip: (itemId: number, on: boolean) => request<{ pet: ServerPet }>(`/items/${itemId}`, { method: 'PATCH', body: { is_equipped: on } }),
};

// ── Messages between the game and the website around it ──────

const FROM_GAME = 'pocketpal-game';
const FROM_SITE = 'pocketpal-site';

export type ToWebsite =
  | { type: 'pet'; pet: ServerPet } // the pet changed (the page updates its coins / stat bars)
  | { type: 'open'; page: 'fridge' }; // open a website screen on top of the game

export type FromWebsite =
  | { type: 'pet'; pet: ServerPet } // the website changed the pet (e.g. ate from the fridge)
  | { type: 'closed' }; // the website screen closed: the game takes clicks again

export const isEmbedded = window.parent !== window;

export function tellWebsite(message: ToWebsite): void {
  if (isEmbedded) window.parent.postMessage({ source: FROM_GAME, ...message }, window.location.origin);
}

export function onWebsiteMessage(handler: (message: FromWebsite) => void): void {
  window.addEventListener('message', (event) => {
    if (event.origin !== window.location.origin || event.data?.source !== FROM_SITE) return;
    handler(event.data as FromWebsite);
  });
}
