import { STAT_INFO, STAT_KEYS } from '../config';
import type { Effects } from '../data/items';

/** 0xf07a4f → '#f07a4f' */
export const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

/** Text like "+20 Hunger, −5 Energy". */
export function describeEffects(effects: Effects): string {
  return STAT_KEYS.filter((k) => effects[k])
    .map((k) => `${effects[k]! > 0 ? '+' : '−'}${Math.abs(effects[k]!)} ${STAT_INFO[k].label}`)
    .join(', ');
}

/** 29_400_000 ms → "8h 10m"; 300_000 → "5m". */
export function formatDuration(ms: number): string {
  const totalMin = Math.round(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h >= 48) return `${Math.floor(h / 24)} days`;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}
