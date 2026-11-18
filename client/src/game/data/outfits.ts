// ─────────────────────────────────────────────────────────────
// OUTFITS — clothes the pal can wear (picked in the bedroom closet).
// Each outfit is a walk sheet with the same layout as pal_walk.png,
// so every frame lines up with the pal. Texture key: outfit_<id>_walk.
// To add one: draw outfit_<id>_walk.png, add it to src/art/manifest.ts,
// then add it here.
// ─────────────────────────────────────────────────────────────

export type OutfitSlot = 'head' | 'top' | 'bottom';

export interface OutfitDef {
  name: string;
  slot: OutfitSlot;
  /** Draw order on top of the pal: 1 = first (lowest). Pants → shirt → skirt → hat/bow. */
  layer: number;
}

export const OUTFITS: Record<string, OutfitDef> = {
  pants_denim: { name: 'Denim pants', slot: 'bottom', layer: 1 },
  skirt_mint: { name: 'Mint skirt', slot: 'bottom', layer: 3 },
  shirt_stripes: { name: 'Striped tee', slot: 'top', layer: 2 },
  shirt_yellow: { name: 'Yellow tee', slot: 'top', layer: 2 },
  bow_red: { name: 'Red bow', slot: 'head', layer: 4 },
  hat_sun: { name: 'Sun hat', slot: 'head', layer: 4 },
};

export const OUTFIT_SLOTS: Array<{ slot: OutfitSlot; label: string }> = [
  { slot: 'head', label: 'Head' },
  { slot: 'top', label: 'Top' },
  { slot: 'bottom', label: 'Bottom' },
];

export type Outfit = Record<OutfitSlot, string | null>;

/** Texture key of an outfit's walk sheet. */
export const outfitTexture = (id: string) => `outfit_${id}_walk`;

/** The worn outfit ids, in the order they must be drawn. */
export function outfitLayers(outfit: Outfit): string[] {
  return Object.values(outfit)
    .filter((id): id is string => !!id && !!OUTFITS[id])
    .sort((a, b) => OUTFITS[a].layer - OUTFITS[b].layer);
}
