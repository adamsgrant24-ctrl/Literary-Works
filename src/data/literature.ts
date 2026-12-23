export interface BookItem {
  id: string;
  bookNumber: string;
  title: string;
  subtitle: string;
  editionLabel: string;
  price: string;
  summary: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  url: string;
}

export const GUMROAD_URL = 'https://donazakhem.gumroad.com/';

export const TRILOGY_BUNDLE = {
  title: 'THE AURA TRILOGY',
  subtitle: 'Feel It. Rooms Feel It. Carry It.',
  price: '$24.99',
  summary:
    'All three books. Violet, gold, green. Presence, discipline, faith and legacy.',
  imageSrc: '/src/assets/images/aura-trilogy.jpg',
  imageAlt:
    'THE AURA TRILOGY by Don Aza-Khem — Feel the Aura, The Aura Effect, and Carry the Aura',
  url: 'https://donazakhem.gumroad.com/l/aura-trilogy',
};

export const BOOKS: BookItem[] = [
  {
    id: 'feel-the-aura',
    bookNumber: 'Book 1',
    title: 'FEEL THE AURA',
    subtitle: 'How Presence Turns Pain Into Power',
    editionLabel: 'Violet · 12 Chapters',
    price: '$9.99',
    summary:
      'How you carry pain without letting pain carry you. How a room feels you before you speak.',
    description:
      '12 chapters, each one closing a circle. Built in private, in discipline, in faith, in the small rooms nobody claps for.',
    imageSrc: '/src/assets/images/feel-the-aura.jpg',
    imageAlt: 'FEEL THE AURA: How Presence Turns Pain Into Power by Don Aza-Khem',
    url: 'https://donazakhem.gumroad.com/l/feel-the-aura',
  },
  {
    id: 'the-aura-effect',
    bookNumber: 'Book 2',
    title: 'THE AURA EFFECT',
    subtitle: 'How Rooms Feel Your Presence',
    editionLabel: 'Gold',
    price: '$9.99',
    summary:
      'You do not enter a room neutral. The room feels you first.',
    description:
      'How you walk, talk, dress, enter, and carry atmosphere before explanation—building the character behind the effect.',
    imageSrc: '/src/assets/images/the-aura-effect.jpg',
    imageAlt: 'THE AURA EFFECT: How Rooms Feel Your Presence by Don Aza-Khem',
    url: 'https://donazakhem.gumroad.com/l/the-aura-effect',
  },
  {
    id: 'carry-the-aura',
    bookNumber: 'Book 3',
    title: 'CARRY THE AURA',
    subtitle: 'How Presence Becomes Legacy',
    editionLabel: 'Green · 24 Chapters',
    price: '$9.99',
    summary:
      'Carry it into a new city, money, business, love, family, and legacy without losing yourself.',
    description:
      '24 chapters with Carry This practices after every chapter—made to return to when life grows bigger.',
    imageSrc: '/src/assets/images/carry-the-aura.jpg',
    imageAlt: 'CARRY THE AURA: How Presence Becomes Legacy by Don Aza-Khem',
    url: 'https://donazakhem.gumroad.com/l/carry-the-aura',
  },
];

export const SOCIAL_LINKS = [
  {
    platform: 'YouTube',
    handle: '@Donaza-khem',
    href: 'https://www.youtube.com/@Donaza-khem',
  },
  {
    platform: 'Instagram',
    handle: '@aza_khem2026',
    href: 'https://www.instagram.com/aza_khem2026',
  },
  {
    platform: 'Gumroad',
    handle: 'donazakhem.gumroad.com',
    href: GUMROAD_URL,
  },
];
