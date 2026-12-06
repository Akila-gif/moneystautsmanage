import type { AccentColorId } from '../types/domain';

export interface AccentToken {
  id: AccentColorId;
  name: string;
  hex: string;
  hoverHex: string;
  subtleRgba: string;
}

export const APPLE_ACCENT_COLORS: AccentToken[] = [
  {
    id: 'blue',
    name: 'Apple Blue',
    hex: '#007AFF',
    hoverHex: '#0066D6',
    subtleRgba: 'rgba(0, 122, 255, 0.12)',
  },
  {
    id: 'indigo',
    name: 'Indigo',
    hex: '#5856D6',
    hoverHex: '#4644B8',
    subtleRgba: 'rgba(88, 86, 214, 0.13)',
  },
  {
    id: 'green',
    name: 'Emerald Green',
    hex: '#34C759',
    hoverHex: '#28A745',
    subtleRgba: 'rgba(52, 199, 89, 0.13)',
  },
  {
    id: 'orange',
    name: 'Amber Orange',
    hex: '#FF9500',
    hoverHex: '#DC7F00',
    subtleRgba: 'rgba(255, 149, 0, 0.14)',
  },
  {
    id: 'graphite',
    name: 'Graphite',
    hex: '#8E8E93',
    hoverHex: '#6E6E73',
    subtleRgba: 'rgba(142, 142, 147, 0.16)',
  },
];

export function getAccentToken(id: AccentColorId): AccentToken {
  return APPLE_ACCENT_COLORS.find((c) => c.id === id) ?? APPLE_ACCENT_COLORS[0];
}
