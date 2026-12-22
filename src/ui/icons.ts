export type IconName =
  | 'crosshair'
  | 'orbit'
  | 'coin'
  | 'cards'
  | 'star'
  | 'flame'
  | 'headphones'
  | 'chart'
  | 'layers'
  | 'pause'
  | 'play'
  | 'volume'
  | 'volumeOff'
  | 'gamepad'
  | 'rocket'
  | 'book'
  | 'radar'
  | 'gauge'
  | 'shield'
  | 'trophy'
  | 'download'
  | 'refresh'
  | 'close'
  | 'chevronRight'
  | 'chevronLeft'
  | 'check'
  | 'lock'
  | 'upload'
  | 'trash'
  | 'package'
  | 'mic'
  | 'micOff';

const PATHS: Record<IconName, string> = {
  crosshair:
    '<circle cx="12" cy="12" r="8"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="2" y1="12" x2="6" y2="12"/><line x1="18" y1="12" x2="22" y2="12"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
  orbit:
    '<circle cx="12" cy="12" r="4" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="10" ry="3.8" transform="rotate(-24 12 12)"/><path d="M5.5 7.5a8 8 0 0 1 13 0" opacity="0.65"/>',
  coin:
    '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4"/>',
  cards:
    '<rect x="4" y="6" width="11" height="14" rx="1.5"/><path d="M9 6V4.5A1.5 1.5 0 0 1 10.5 3h8A1.5 1.5 0 0 1 20 4.5v11a1.5 1.5 0 0 1-1.5 1.5H15"/>',
  star:
    '<polygon points="12 3 14.8 8.7 21 9.6 16.5 14 17.6 20.2 12 17.3 6.4 20.2 7.5 14 3 9.6 9.2 8.7 12 3"/>',
  flame:
    '<path d="M12 2.5c2.2 3.2 5.5 5.4 5.5 10a5.5 5.5 0 1 1-11 0c0-2.6 1.2-4.7 2.8-6.4.4 1.6 1.3 2.5 2.4 2.7-.2-2.2.1-4.3.3-6.3z"/>',
  headphones:
    '<path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3" y="13" width="4" height="7" rx="1.5"/><rect x="17" y="13" width="4" height="7" rx="1.5"/>',
  chart:
    '<line x1="4" y1="20" x2="20" y2="20"/><rect x="6" y="11" width="3" height="6"/><rect x="10.5" y="7" width="3" height="10"/><rect x="15" y="4" width="3" height="13"/>',
  layers:
    '<polygon points="12 3 21 8 12 13 3 8 12 3"/><polyline points="3 12.5 12 17.5 21 12.5"/><polyline points="3 17 12 22 21 17"/>',
  pause:
    '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  play:
    '<polygon points="6 4 20 12 6 20 6 4"/>',
  volume:
    '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.8 5.5a9.5 9.5 0 0 1 0 13"/>',
  volumeOff:
    '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="16" y1="9" x2="22" y2="15"/><line x1="22" y1="9" x2="16" y2="15"/>',
  gamepad:
    '<rect x="2.5" y="6.5" width="19" height="11" rx="3.5"/><line x1="8" y1="10" x2="8" y2="14"/><line x1="6" y1="12" x2="10" y2="12"/><circle cx="15.5" cy="10.5" r="1" fill="currentColor" stroke="none"/><circle cx="17.5" cy="13" r="1" fill="currentColor" stroke="none"/>',
  rocket:
    '<path d="M12 2.5c3.5 3 5 6.8 5 11.5H7c0-4.7 1.5-8.5 5-11.5z"/><path d="M7 12l-3 3v3l3-1.5M17 12l3 3v3l-3-1.5"/><circle cx="12" cy="9.5" r="1.5"/><path d="M10 17.5l2 4 2-4"/>',
  book:
    '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M4 5.5v16"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="14" y2="12"/>',
  radar:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5" opacity="0.6"/><line x1="12" y1="12" x2="18.2" y2="5.8"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
  gauge:
    '<path d="M4.5 16.5a8.5 8.5 0 1 1 15 0"/><line x1="12" y1="13" x2="16.5" y2="8.5"/><circle cx="12" cy="13" r="1.5" fill="currentColor" stroke="none"/>',
  shield:
    '<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.4-7.5 9.5-4.3-1.1-7.5-4.9-7.5-9.5V6L12 3z"/>',
  trophy:
    '<path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4v2.5A3.5 3.5 0 0 0 7.5 12M17 6h3v2.5A3.5 3.5 0 0 1 16.5 12"/><line x1="12" y1="14" x2="12" y2="19"/><line x1="8" y1="19" x2="16" y2="19"/>',
  download:
    '<path d="M12 3v12"/><polyline points="7 10 12 15 17 10"/><path d="M4 19h16"/>',
  refresh:
    '<polyline points="20 4 20 10 14 10"/><path d="M19.5 14a8 8 0 1 1-1.8-7.6L20 10"/>',
  close:
    '<line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/>',
  chevronRight:
    '<polyline points="9 6 15 12 9 18"/>',
  chevronLeft:
    '<polyline points="15 6 9 12 15 18"/>',
  check:
    '<polyline points="5 12.5 10 17.5 19 7.5"/>',
  lock:
    '<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
  upload:
    '<path d="M12 16V4"/><polyline points="7 9 12 4 17 9"/><path d="M4 19h16"/>',
  trash:
    '<polyline points="4 7 20 7"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>',
  package:
    '<polygon points="12 2.5 20.5 7 20.5 17 12 21.5 3.5 17 3.5 7 12 2.5"/><polyline points="3.5 7 12 12 20.5 7"/><line x1="12" y1="12" x2="12" y2="21.5"/>',
  mic:
    '<rect x="9" y="3" width="6" height="10" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><line x1="12" y1="18" x2="12" y2="22"/><line x1="8" y1="22" x2="16" y2="22"/>',
  micOff:
    '<rect x="9" y="3" width="6" height="10" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><line x1="4" y1="4" x2="20" y2="20"/>',
};

export function icon(name: IconName, size = 16, className = ''): string {
  const body = PATHS[name] || PATHS.crosshair;
  const cls = className ? ` class="ui-icon ${className}"` : ' class="ui-icon"';
  return `<svg${cls} viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
