import { mediaUrl } from './media';

export type MoodColor = { id: string; hex: string; label: string };
export type MoodImage = { id: string; path: string; caption: string };
export type MoodBoard = {
  id: string;
  enquiryId: string;
  title: string;
  clientName: string;
  eventType: string;
  eventDate: string;
  location: string;
  direction: string;
  keywords: string[];
  colors: MoodColor[];
  images: MoodImage[];
  createdAt: string;
  updatedAt: string;
};

const hexColor = /^#[0-9A-Fa-f]{6}$/;

export function blankMoodBoard(overrides: Partial<MoodBoard> = {}): MoodBoard {
  return {
    id: '',
    enquiryId: '',
    title: '',
    clientName: '',
    eventType: 'Weddings',
    eventDate: '',
    location: '',
    direction: '',
    keywords: [],
    colors: [],
    images: [],
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

export function moodBoardFromEnquiry(enquiry: { id: string; name: string; type: string; date: string; location: string }): MoodBoard {
  return blankMoodBoard({
    enquiryId: enquiry.id,
    title: enquiry.name + ' mood board',
    clientName: enquiry.name,
    eventType: enquiry.type,
    eventDate: enquiry.date,
    location: enquiry.location,
  });
}

export function normalizeMoodBoard(row: Record<string, unknown>): MoodBoard {
  const colors = Array.isArray(row.colors) ? row.colors as MoodColor[] : [];
  const images = Array.isArray(row.images) ? row.images as MoodImage[] : [];
  const keywords = Array.isArray(row.keywords) ? row.keywords.map(value => String(value || '').trim()).filter(Boolean) : [];
  return {
    id: String(row.id || ''),
    enquiryId: String(row.enquiryId || ''),
    title: String(row.title || ''),
    clientName: String(row.clientName || ''),
    eventType: String(row.eventType || ''),
    eventDate: String(row.eventDate || ''),
    location: String(row.location || ''),
    direction: String(row.direction || ''),
    keywords: keywords.slice(0, 12),
    colors: colors.slice(0, 8).map((color, index) => ({
      id: String(color.id || `color-${index + 1}`),
      hex: hexColor.test(String(color.hex || '')) ? String(color.hex).toUpperCase() : '#1B382F',
      label: String(color.label || ''),
    })),
    images: images.slice(0, 12).map((image, index) => ({
      id: String(image.id || `image-${index + 1}`),
      path: String(image.path || ''),
      caption: String(image.caption || ''),
    })).filter(image => image.path),
    createdAt: String(row.createdAt || ''),
    updatedAt: String(row.updatedAt || ''),
  };
}

export function presentMoodBoard(board: MoodBoard): MoodBoard {
  return {
    ...board,
    images: board.images.map(image => ({ ...image, path: mediaUrl(image.path) })),
  };
}
