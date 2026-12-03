import type { Choice, VersionId } from './types';
import { num, tr } from './lang';

export const VERSION_COLOR: Record<VersionId, string> = { A: '#1E3A8A', B: '#F59E0B', C: '#BE185D' };
export const VERSION_LIGHT: Record<VersionId, string> = { A: '#93A5D9', B: '#FBD38D', C: '#F0A5C8' };
export const VERSION_SOFT: Record<VersionId, string> = { A: '#E8EDF7', B: '#FDF0D9', C: '#FBE4EF' };
/** Warna teks yang cukup kontras di atas latar putih. */
export const VERSION_INK: Record<VersionId, string> = { A: '#1E3A8A', B: '#92400E', C: '#9D174D' };
export const SKIP_COLOR = '#D6D3D1';
export const PENDING_COLOR = '#EFE8DE';

export function choiceColor(c: Choice | undefined): string {
  if (!c) return PENDING_COLOR;
  return c === 'skip' ? SKIP_COLOR : VERSION_COLOR[c];
}

export function choiceLabel(c: Choice): string {
  return c === 'skip' ? tr('skip', 'lewati') : tr(`picks ${c}`, `pilih ${c}`);
}

export function pct(x: number, digits = 1): string {
  return `${num(x * 100, digits)}%`;
}
