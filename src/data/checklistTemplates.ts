import type { ChecklistNode } from '@/types/trip';

export interface ChecklistTemplate {
  id: string;
  name: string;
  description: string;
  nodes: ChecklistNode[];
}

function node(
  id: string,
  text: string,
  children: ChecklistNode[] = [],
): ChecklistNode {
  return { id, text, done: false, children };
}

export const CHECKLIST_TEMPLATES: ChecklistTemplate[] = [
  {
    id: 'beach',
    name: 'Beach',
    description: 'Sun, sand, and swim essentials',
    nodes: [
      node('beach-docs', 'Documents', [
        node('beach-passport', 'Passport / ID'),
        node('beach-tickets', 'Tickets & reservations'),
      ]),
      node('beach-gear', 'Beach gear', [
        node('beach-sunscreen', 'Sunscreen SPF 50+'),
        node('beach-towel', 'Beach towel'),
        node('beach-swimsuit', 'Swimwear'),
        node('beach-hat', 'Hat & sunglasses'),
      ]),
      node('beach-care', 'Care', [
        node('beach-meds', 'Medications'),
        node('beach-aloe', 'Aloe / after-sun'),
      ]),
    ],
  },
  {
    id: 'city-break',
    name: 'City break',
    description: 'Urban exploring packing list',
    nodes: [
      node('city-docs', 'Documents', [
        node('city-id', 'ID / passport'),
        node('city-cards', 'Cards & cash'),
        node('city-maps', 'Offline maps downloaded'),
      ]),
      node('city-clothes', 'Clothes', [
        node('city-walking', 'Comfortable walking shoes'),
        node('city-layers', 'Layers for evenings'),
        node('city-outfit', 'Smart-casual outfit'),
      ]),
      node('city-tech', 'Tech', [
        node('city-charger', 'Phone charger'),
        node('city-powerbank', 'Power bank'),
        node('city-adapters', 'Plug adapters'),
      ]),
    ],
  },
  {
    id: 'hiking',
    name: 'Hiking',
    description: 'Trail day and overnight kit',
    nodes: [
      node('hike-nav', 'Navigation', [
        node('hike-map', 'Trail map / GPS'),
        node('hike-whistle', 'Whistle'),
      ]),
      node('hike-kit', 'Kit', [
        node('hike-boots', 'Hiking boots'),
        node('hike-water', 'Water bottles (2L+)'),
        node('hike-snacks', 'Trail snacks'),
        node('hike-rain', 'Rain jacket'),
        node('hike-firstaid', 'First-aid kit'),
      ]),
      node('hike-safety', 'Safety', [
        node('hike-headlamp', 'Headlamp'),
        node('hike-layers', 'Warm layers'),
      ]),
    ],
  },
  {
    id: 'business',
    name: 'Business',
    description: 'Work trip essentials',
    nodes: [
      node('biz-work', 'Work', [
        node('biz-laptop', 'Laptop + charger'),
        node('biz-slides', 'Presentation / notes'),
        node('biz-badge', 'Badge / confirmations'),
      ]),
      node('biz-attire', 'Attire', [
        node('biz-suit', 'Business attire'),
        node('biz-shoes', 'Dress shoes'),
        node('biz-iron', 'Travel steamer / wrinkle spray'),
      ]),
      node('biz-travel', 'Travel', [
        node('biz-docs', 'Travel documents'),
        node('biz-adapter', 'Adapters'),
        node('biz-receipts', 'Expense folder'),
      ]),
    ],
  },
];
