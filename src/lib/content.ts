export const instagram = 'https://www.instagram.com/fortyevents__/';
export const whatsapp = 'https://wa.me/message/KQDFWXS3NE4YM1';
export const categories = ['Weddings', 'Corporate', 'Social', 'Proposals'] as const;
export type Category = typeof categories[number];
export type Project = { id: string; title: string; category: Category; image: string; description: string; credit: string; source: string; featured: boolean; deleted?: boolean };
export const projects: Project[] = [
  { id: 'tolu-gbenga', title: 'Tolu & Gbenga', category: 'Weddings', image: '/media/event-10.jpg', description: 'A celebration filled with love, laughter and unforgettable moments. Planning and coordination by Forty Events.', credit: 'Décor: @eventsbyadunb · Content: @thekunmiii_films', source: 'https://www.instagram.com/fortyevents__/reel/DfEpVGER_De/', featured: true },
  { id: 'unilag-alumni', title: 'An evening of legacy', category: 'Corporate', image: '/media/event-1.jpg', description: 'The Unilag Alumni 55th Anniversary Awards & Recognition Dinner. An evening of connection, recognition and celebration.', credit: 'Content: @breaktrough.pg · Décor: @marpetdecoration', source: 'https://www.instagram.com/fortyevents__/reel/DQW4bNUDdnD/', featured: true },
  { id: 'beautiful-yes', title: 'A beautiful yes', category: 'Proposals', image: '/media/event-0.jpg', description: 'An intimate proposal setting, thoughtfully brought together for a moment to remember.', credit: 'From the Forty Events Instagram portfolio', source: 'https://www.instagram.com/fortyevents__/reel/Dd4zyHrtwDj/', featured: true },
  { id: 'reception', title: 'The art of celebration', category: 'Weddings', image: '/media/event-9.jpg', description: 'A closer look at Tolu and Gbenga’s reception, where considered details met a joyful atmosphere.', credit: 'Décor: @eventsbyadunb · MC: @lexie_armani', source: 'https://www.instagram.com/fortyevents__/reel/DfElBMiRw5s/', featured: false },
  { id: 'decor-details', title: 'Every little detail', category: 'Weddings', image: '/media/event-8.jpg', description: 'The finishing touches from Tolu and Gbenga’s celebration, planned by Forty Events with décor by Events by Adunb.', credit: 'Event décor: @eventsbyadunb', source: 'https://www.instagram.com/fortyevents__/reel/DfEovlFxRXR/', featured: false },
];
export const services = [
  { number: '01', title: 'Weddings', text: 'A celebration that feels like you. From the first conversation to the final dance, we bring your love story to life.', detail: 'Full planning · Vendor coordination · Wedding day management' },
  { number: '02', title: 'Corporate events', text: 'Purposeful gatherings with a lasting impression. Award dinners, anniversaries and moments that bring people together.', detail: 'Event strategy · Guest experience · Production coordination' },
  { number: '03', title: 'Social celebrations', text: 'Life gives us so many reasons to celebrate. Birthdays, showers, housewarmings and all the milestones in between.', detail: 'Concept development · Décor coordination · Guest management' },
  { number: '04', title: 'Planning & coordination', text: 'The details, the timing, the people. We hold it all together so you can be fully present for your own occasion.', detail: 'End-to-end planning · On-the-day coordination · Ushering' },
];
