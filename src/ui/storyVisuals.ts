import { escapeHtml } from './html';

export const PAINTED_ASSETS = {
  portraitElenar: '/art/portrait-elenar.jpg',
  portraitKael: '/art/portrait-kael.jpg',
  portraitPilot: '/art/portrait-pilot.jpg',
  bgSpaceHorizon: '/art/bg-space-horizon.jpg',
  sceneWorkshop: '/art/scene-workshop.jpg',
  sceneLaunchpad: '/art/scene-launchpad.jpg',
} as const;

export function getSpeakerPortraitUrl(speaker: string): string | null {
  const key = speaker.trim().toLowerCase();
  if (key.includes('elenar')) return PAINTED_ASSETS.portraitElenar;
  if (key.includes('kael')) return PAINTED_ASSETS.portraitKael;
  if (key.includes('pilot') || key.includes('captain') || key === 'you') return PAINTED_ASSETS.portraitPilot;
  return null;
}

export function getSceneBannerUrl(sceneOrLocation: string): string {
  const key = sceneOrLocation.trim().toLowerCase();
  if (
    key.includes('launch') ||
    key.includes('pad') ||
    key.includes('cockpit') ||
    key.includes('south') ||
    key.includes('cargo') ||
    key.includes('station') ||
    key.includes('space') ||
    key.includes('orbit')
  ) {
    return PAINTED_ASSETS.sceneLaunchpad;
  }
  return PAINTED_ASSETS.sceneWorkshop;
}

function fallbackMonogramSvg(speaker: string): string {
  const letter = (speaker.trim()[0] || '?').toUpperCase();
  return `<svg viewBox="0 0 80 80" width="80" height="80" class="portrait-fallback" aria-hidden="true">
    <rect width="80" height="80" fill="#131d28"/>
    <circle cx="40" cy="30" r="14" fill="#253445"/>
    <path d="M16 74c3-16 14-24 24-24s21 8 24 24" fill="#1d2b3a"/>
    <text x="40" y="70" text-anchor="middle" font-family="Chakra Petch, sans-serif" font-size="14" fill="#c8a05e" font-weight="600">${escapeHtml(letter)}</text>
  </svg>`;
}

export function renderPortraitFrame(speaker: string, size: 'md' | 'sm' = 'md'): string {
  const url = getSpeakerPortraitUrl(speaker);
  const cls = size === 'sm' ? 'portrait-frame portrait-sm' : 'portrait-frame';
  if (!url) {
    return `<div class="${cls}" aria-hidden="true">${fallbackMonogramSvg(speaker)}</div>`;
  }
  return `<div class="${cls}"><img src="${url}" alt="${escapeHtml(speaker)}" loading="lazy"/></div>`;
}

export function renderSceneBanner(sceneOrLocation: string, kicker: string, title: string, subtitle?: string): string {
  const url = getSceneBannerUrl(sceneOrLocation);
  return `
    <div class="scene-banner" style="background-image:url('${url}')">
      <div class="scene-banner-scrim">
        <div class="scene-banner-kicker">${escapeHtml(kicker)}</div>
        <h2 class="scene-banner-title">${escapeHtml(title)}</h2>
        ${subtitle ? `<p class="scene-banner-sub">${escapeHtml(subtitle)}</p>` : ''}
      </div>
    </div>
  `;
}
