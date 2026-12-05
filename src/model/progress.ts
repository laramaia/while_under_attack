import { getLevel } from './level';

export interface SavedProgress {
  faseId: string;
  updatedAt: string;
}

const KEY_PREFIX = 'wua.jogo.progresso';
let currentUserKey = 'anon';

export function setProgressUser(userKey: string | number | null | undefined): void {
  currentUserKey = userKey ? String(userKey) : 'anon';
}

function storageKey(): string {
  return `${KEY_PREFIX}.${currentUserKey}`;
}

export function getSavedProgress(): SavedProgress | null {
  try {
    const raw = localStorage.getItem(storageKey());
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    if (!parsed.faseId || !getLevel(parsed.faseId)) return null;
    return {
      faseId: parsed.faseId,
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveProgress(faseId: string): void {
  if (!getLevel(faseId)) return;
  try {
    const payload: SavedProgress = {
      faseId,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(storageKey(), JSON.stringify(payload));
  } catch {
    /* localStorage indisponível */
  }
}

export function clearProgress(): void {
  try {
    localStorage.removeItem(storageKey());
  } catch {
    /* ignore */
  }
}
