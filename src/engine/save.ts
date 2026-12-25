import type { SaveState } from '../types';

const SAVE_KEY = 'newton2026_save_v1';

export function defaultSave(): SaveState {
  return { unlockedLevel: 1, anchorKeys: 0, muted: false, volume: 1, curiousCards: [], finished: false };
}

function bounded(value: unknown, min: number, max: number, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(max, Math.max(min, value))
    : fallback;
}

function normalize(value: unknown): SaveState {
  const state = defaultSave();
  if (!value || typeof value !== 'object' || Array.isArray(value)) return state;
  const data = value as Record<string, unknown>;
  state.unlockedLevel = Math.floor(bounded(data.unlockedLevel, 1, 6, state.unlockedLevel));
  state.anchorKeys = Math.floor(bounded(data.anchorKeys, 0, 5, state.anchorKeys));
  state.volume = bounded(data.volume, 0, 1, state.volume);
  state.muted = data.muted === true;
  state.finished = data.finished === true;
  if (Array.isArray(data.curiousCards)) {
    for (const card of data.curiousCards) {
      if (Number.isInteger(card) && card >= 1 && card <= 6 && !state.curiousCards.includes(card)) {
        state.curiousCards.push(card);
      }
    }
  }
  return state;
}

export function loadSave(): SaveState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return raw === null ? defaultSave() : normalize(JSON.parse(raw));
  } catch {
    return defaultSave();
  }
}

export function writeSave(state: SaveState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(normalize(state)));
  } catch {
    // The game can continue with its in-memory state when storage is unavailable.
  }
}
