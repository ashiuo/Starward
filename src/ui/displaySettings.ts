export type TextSizeSetting = 'compact' | 'normal' | 'large' | 'xlarge';

export const TEXT_SIZE_STORAGE_KEY = 'starward_text_size_v1';

export const TEXT_SIZE_OPTIONS: Array<{
  id: TextSizeSetting;
  label: string;
  desc: string;
}> = [
  { id: 'compact', label: 'Compact', desc: '13px · High information density' },
  { id: 'normal', label: 'Normal', desc: '14.5px · Default balanced scale' },
  { id: 'large', label: 'Large', desc: '16.5px · Comfortable reading' },
  { id: 'xlarge', label: 'Extra Large', desc: '18.5px · High legibility' },
];

export function isValidTextSize(value: unknown): value is TextSizeSetting {
  return value === 'compact' || value === 'normal' || value === 'large' || value === 'xlarge';
}

export function getStoredTextSize(): TextSizeSetting {
  try {
    if (typeof localStorage === 'undefined') return 'normal';
    const raw = localStorage.getItem(TEXT_SIZE_STORAGE_KEY);
    return isValidTextSize(raw) ? raw : 'normal';
  } catch {
    return 'normal';
  }
}

export function applyTextSizeToDocument(size: TextSizeSetting): void {
  if (typeof document !== 'undefined' && document.documentElement) {
    document.documentElement.dataset.textSize = size;
  }
}

export function setTextSizePreference(size: TextSizeSetting): TextSizeSetting {
  const next: TextSizeSetting = isValidTextSize(size) ? size : 'normal';
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(TEXT_SIZE_STORAGE_KEY, next);
    }
  } catch {
    // Ignore storage quota or private browsing errors
  }
  applyTextSizeToDocument(next);
  return next;
}

export function initTextSizePreference(): TextSizeSetting {
  const current = getStoredTextSize();
  applyTextSizeToDocument(current);
  return current;
}
