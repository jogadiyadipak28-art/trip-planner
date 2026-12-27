import L from 'leaflet';
import { CATEGORY_COLORS, type Category } from '@/types/trip';

const CATEGORY_PATH: Record<Category, string> = {
  sight:
    'M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z',
  food: 'M7 2v9a3 3 0 0 0 3 3v8h2V2H7zm8 0c-1.1 2-1.5 4-1.5 6.5S15 15 15 15v7h2V2h-2z',
  stay: 'M3 11v9h2v-5h14v5h2v-9l-9-7-9 7zm9 1.5A1.5 1.5 0 1 1 12 11a1.5 1.5 0 0 1 0 1.5z',
  transport:
    'M5 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm14 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM4 5h16l1 8H3l1-8zm2 2v4h4V7H6zm8 0v4h4V7h-4z',
  activity:
    'M12 2l2.4 7.2H22l-6 4.4 2.3 7.2L12 16.6 5.7 20.8 8 13.6 2 9.2h7.6L12 2z',
  shopping:
    'M7 7V6a5 5 0 0 1 10 0v1h3v14H4V7h3zm2 0h6V6a3 3 0 0 0-6 0v1z',
};

export function createCategoryDivIcon(
  category: Category,
  options?: { selected?: boolean; saved?: boolean },
): L.DivIcon {
  const color = CATEGORY_COLORS[category];
  const selected = options?.selected ?? false;
  const saved = options?.saved ?? false;
  const size = selected ? 36 : 30;
  const ring = selected ? `box-shadow:0 0 0 3px ${color}55;` : '';
  const badge = saved
    ? `<span style="position:absolute;right:-2px;top:-2px;width:10px;height:10px;border-radius:999px;background:#16a34a;border:2px solid white;"></span>`
    : '';

  const html = `
    <div style="position:relative;width:${size}px;height:${size}px;${ring}" role="img" aria-label="${category} pin">
      <svg width="${size}" height="${size}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <circle cx="12" cy="12" r="11" fill="white" stroke="${color}" stroke-width="2"/>
        <path d="${CATEGORY_PATH[category]}" fill="${color}" transform="translate(0 0) scale(0.72) translate(4.5 4.5)"/>
      </svg>
      ${badge}
    </div>
  `;

  return L.divIcon({
    className: 'trip-category-pin',
    html,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}
