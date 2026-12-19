import { SERVICES } from '../../data/services';
import { SITE } from '../../data/site';
import { FEATURED, OTHERS } from '../../data/testimonials';
import type { Activity, Booking, Category, Client, ContentState, Gallery, Inquiry, Invoice, InvoiceStatus, Notification, PhotoItem, PhotoSelection, Settings } from './types';

/*
 * Demo content only. People, bookings and amounts are invented (example.com / 555 numbers)
 * and the photographs are Unsplash stand-ins, not HK Photo Lounge work.
 */


const photo = (seed: string, w = 1200, h = 900) =>
  `https://images.unsplash.com/${seed}?auto=format&fit=crop&w=${w}&h=${h}&q=80`;

export const mockClients: Client[] = [
  { id: 'c1', name: 'Priya & Sahil Sharma', email: 'priya.sharma@example.com', phone: '+1 (647) 555-0142', address: '42 Maple Grove Dr, Brampton, ON', avatar: '', status: 'Active', registered: '2025-11-12', notes: 'Prefers warm tones. Wants album print by June.', lastLogin: '2026-12-17T09:24:00', galleryIds: ['g1', 'g2'], bookingIds: ['b1','b6'], invoiceIds: ['inv1', 'inv2'] },
  { id: 'c2', name: 'Anita & Naveen Patel', email: 'anita.patel@example.com', phone: '+1 (416) 555-0198', address: '18 Lakeview Rd, Mississauga, ON', avatar: '', status: 'Active', registered: '2026-01-08', notes: 'Newborn session follow-up in 6 months.', lastLogin: '2026-12-15T14:10:00', galleryIds: ['g3'], bookingIds: ['b2'], invoiceIds: ['inv3'] },
  { id: 'c3', name: 'Rajesh Kumar', email: 'rajesh.kumar@example.com', phone: '+1 (905) 555-0133', address: '9 Birchmount Ave, Toronto, ON', avatar: '', status: 'Active', registered: '2025-08-22', notes: 'Wildlife print collector.', lastLogin: '2026-12-10T18:42:00', galleryIds: ['g4'], bookingIds: ['b3','b7'], invoiceIds: ['inv4'] },
  { id: 'c4', name: 'Maya Singh', email: 'maya.singh@example.com', phone: '+1 (647) 555-0175', address: '77 Queen St W, Brampton, ON', avatar: '', status: 'Pending', registered: '2026-12-02', notes: 'Interested in maternity + newborn package.', lastLogin: '2026-12-16T11:05:00', galleryIds: [], bookingIds: ['b4'], invoiceIds: [] },
  { id: 'c5', name: 'The Kapoor Family', email: 'kapoor.family@example.com', phone: '+1 (416) 555-0111', address: '201 Bovaird Dr E, Brampton, ON', avatar: '', status: 'Active', registered: '2026-03-14', notes: 'Annual family portrait every fall.', lastLogin: '2026-12-12T08:30:00', galleryIds: ['g5'], bookingIds: ['b5'], invoiceIds: ['inv5'] },
  { id: 'c6', name: 'Daniel & Grace Lee', email: 'grace.lee@example.com', phone: '+1 (647) 555-0160', address: '55 Harbour St, Toronto, ON', avatar: '', status: 'Inactive', registered: '2024-06-30', notes: 'Moved out of province.', lastLogin: '2025-05-02T10:00:00', galleryIds: ['g6'], bookingIds: [], invoiceIds: ['inv6'] },
  ...moreClients(),
];

export const mockGalleries: Gallery[] = [
  { id: 'g1', title: 'Sharma Wedding: Ceremony', clientId: 'c1', category: 'Indian & Punjabi Weddings', description: 'Ceremony highlights and family portraits.', shootDate: '2026-10-18', cover: photo('photo-1519741497674-611481863552'), status: 'Published', visibility: 'Private', downloadPermission: 'Web Size', selectionLimit: 60, expirationDate: '2027-01-18', createdAt: '2026-10-25', views: 324, downloads: 48,
    photos: [
      { id: 'p1', name: 'ceremony-001.jpg', src: photo('photo-1519741497674-611481863552'), size: 4200000, favourite: true, selected: true, uploadedAt: '2026-10-25' },
      { id: 'p2', name: 'ceremony-002.jpg', src: photo('photo-1606216794074-735e91aa2c92'), size: 3800000, favourite: true, selected: true, uploadedAt: '2026-10-25' },
      { id: 'p3', name: 'ceremony-003.jpg', src: photo('photo-1583939003579-730e3918a45a'), size: 5100000, favourite: false, selected: true, uploadedAt: '2026-10-25' },
      { id: 'p4', name: 'ceremony-004.jpg', src: photo('photo-1511285560929-80b456fea0bc'), size: 4600000, favourite: false, selected: false, uploadedAt: '2026-10-25' },
      { id: 'p5', name: 'ceremony-005.jpg', src: photo('photo-1465495976277-4387d4b0b4c6'), size: 3900000, favourite: true, selected: false, uploadedAt: '2026-10-25' },
      { id: 'p6', name: 'ceremony-006.jpg', src: photo('photo-1522673607200-164d1b6ce486'), size: 4400000, favourite: false, selected: false, uploadedAt: '2026-10-25' },
    ] },
  { id: 'g2', title: 'Sharma Pre-Wedding', clientId: 'c1', category: 'Indian & Punjabi Weddings', description: 'Outdoor pre-wedding portraits.', shootDate: '2026-09-02', cover: photo('photo-1529636798458-92182e662485'), status: 'Published', visibility: 'Private', downloadPermission: 'Full Resolution', selectionLimit: 30, expirationDate: '2027-03-02', createdAt: '2026-09-05', views: 188, downloads: 30,
    photos: [
      { id: 'p7', name: 'prewed-001.jpg', src: photo('photo-1529636798458-92182e662485'), size: 5200000, favourite: true, selected: true, uploadedAt: '2026-09-05' },
      { id: 'p8', name: 'prewed-002.jpg', src: photo('photo-1591604466107-ec97de577aff'), size: 4100000, favourite: false, selected: true, uploadedAt: '2026-09-05' },
      { id: 'p9', name: 'prewed-003.jpg', src: photo('photo-1474552226712-ac0f0961a954'), size: 4700000, favourite: false, selected: false, uploadedAt: '2026-09-05' },
      { id: 'p10', name: 'prewed-004.jpg', src: photo('photo-1460978812857-470ed1c77af0'), size: 3600000, favourite: false, selected: false, uploadedAt: '2026-09-05' },
    ] },
  { id: 'g3', title: 'Baby Aarav: Newborn Session', clientId: 'c2', category: 'Newborn & Baby Shower', description: 'Soft natural-light newborn portraits.', shootDate: '2026-11-20', cover: photo('photo-1519689680058-324335c77eba'), status: 'Published', visibility: 'Private', downloadPermission: 'Web Size', selectionLimit: 25, expirationDate: '2027-05-20', createdAt: '2026-11-24', views: 96, downloads: 12,
    photos: [
      { id: 'p11', name: 'newborn-001.jpg', src: photo('photo-1519689680058-324335c77eba'), size: 3900000, favourite: true, selected: true, uploadedAt: '2026-11-24' },
      { id: 'p12', name: 'newborn-002.jpg', src: photo('photo-1546015720-b8b30df5aa27'), size: 4100000, favourite: true, selected: true, uploadedAt: '2026-11-24' },
      { id: 'p13', name: 'newborn-003.jpg', src: photo('photo-1555252333-9f8e92e65df9'), size: 3500000, favourite: false, selected: false, uploadedAt: '2026-11-24' },
    ] },
  { id: 'g4', title: 'Birds of Ontario', clientId: 'c3', category: 'Wildlife & Birds', description: 'Raptors and songbirds along the Lake Ontario shoreline.', shootDate: '2026-07-14', cover: photo('photo-1611689342806-0863700ce1e4'), status: 'Published', visibility: 'Public', downloadPermission: 'None', selectionLimit: 0, expirationDate: '2027-07-14', createdAt: '2026-07-16', views: 842, downloads: 0,
    photos: [
      { id: 'p14', name: 'birds-001.jpg', src: photo('photo-1611689342806-0863700ce1e4'), size: 6200000, favourite: true, selected: false, uploadedAt: '2026-07-16' },
      { id: 'p15', name: 'birds-002.jpg', src: photo('photo-1480044965905-02098d419e96'), size: 5800000, favourite: false, selected: false, uploadedAt: '2026-07-16' },
      { id: 'p16', name: 'birds-003.jpg', src: photo('photo-1535083783855-76ae62b2914e'), size: 4900000, favourite: false, selected: false, uploadedAt: '2026-07-16' },
    ] },
  { id: 'g5', title: 'Kapoor Family Portraits', clientId: 'c5', category: 'Events & Birthdays', description: 'Autumn family session at Heart Lake.', shootDate: '2026-10-05', cover: photo('photo-1511895426328-dc8714191300'), status: 'Draft', visibility: 'Private', downloadPermission: 'Web Size', selectionLimit: 20, expirationDate: '2027-04-05', createdAt: '2026-10-06', views: 24, downloads: 0,
    photos: [
      { id: 'p17', name: 'family-001.jpg', src: photo('photo-1511895426328-dc8714191300'), size: 4500000, favourite: false, selected: false, uploadedAt: '2026-10-06' },
      { id: 'p18', name: 'family-002.jpg', src: photo('photo-1609220136736-443140cffec6'), size: 4300000, favourite: false, selected: false, uploadedAt: '2026-10-06' },
    ] },
  { id: 'g6', title: 'Macro Garden Details', clientId: 'c6', category: 'Macro Photography', description: 'Close-up botanical series.', shootDate: '2024-06-10', cover: photo('photo-1490750967868-88aa4486c946'), status: 'Expired', visibility: 'Private', downloadPermission: 'Web Size', selectionLimit: 15, expirationDate: '2025-06-10', createdAt: '2024-06-12', views: 55, downloads: 8,
    photos: [
      { id: 'p19', name: 'macro-001.jpg', src: photo('photo-1490750967868-88aa4486c946'), size: 3200000, favourite: true, selected: true, uploadedAt: '2024-06-12' },
      { id: 'p20', name: 'macro-002.jpg', src: photo('photo-1520763185298-1b434c919102'), size: 3400000, favourite: false, selected: false, uploadedAt: '2024-06-12' },
    ] },
  ...moreGalleries(),
];

export const mockBookings: Booking[] = [
  { id: 'b1', clientId: 'c1', clientName: 'Priya & Sahil Sharma', service: 'Indian & Punjabi Weddings', date: '2026-12-28', time: '10:00 AM', location: 'Pearson Convention Centre, Brampton', price: 2400, deposit: 800, status: 'Confirmed', notes: 'Reception coverage with second shooter.' },
  { id: 'b2', clientId: 'c2', clientName: 'Anita & Naveen Patel', service: 'Newborn & Baby Shower', date: '2026-12-22', time: '11:30 AM', location: 'Client home, Mississauga', price: 650, deposit: 200, status: 'Confirmed', notes: 'Bring soft wraps and neutral props.' },
  { id: 'b3', clientId: 'c3', clientName: 'Rajesh Kumar', service: 'Wildlife & Birds', date: '2027-01-10', time: '06:00 AM', location: 'Colonel Samuel Smith Park, Toronto', price: 500, deposit: 100, status: 'Pending', notes: 'Sunrise session.' },
  { id: 'b4', clientId: 'c4', clientName: 'Maya Singh', service: 'Newborn & Baby Shower', date: '2027-01-18', time: '02:00 PM', location: 'HK Photo Lounge Studio, Brampton', price: 750, deposit: 250, status: 'Pending', notes: 'Maternity consult first.' },
  { id: 'b5', clientId: 'c5', clientName: 'The Kapoor Family', service: 'Events & Birthdays', date: '2026-10-05', time: '04:00 PM', location: 'Heart Lake Conservation Area', price: 900, deposit: 900, status: 'Completed', notes: 'Gallery in draft.' },
  { id: 'b6', clientId: 'c1', clientName: 'Priya & Sahil Sharma', service: 'Indian & Punjabi Weddings', date: '2026-10-18', time: '09:00 AM', location: 'Gurdwara Sahib, Brampton', price: 4500, deposit: 4500, status: 'Completed', notes: 'Wedding day.' },
  { id: 'b7', clientId: 'c3', clientName: 'Rajesh Kumar', service: 'Landscape & Nature', date: '2026-09-30', time: '05:30 AM', location: 'Rattlesnake Point', price: 400, deposit: 100, status: 'Cancelled', notes: 'Client rescheduled due to weather.' },
  ...moreBookings(),
];

export const mockSelections: PhotoSelection[] = [
  { id: 's1', galleryId: 'g1', clientId: 'c1', submittedDate: '2026-11-05', status: 'Submitted', editorNote: '' },
  { id: 's2', galleryId: 'g2', clientId: 'c1', submittedDate: '2026-09-12', status: 'Delivered', editorNote: 'Retouching complete. Delivered via gallery.' },
  { id: 's3', galleryId: 'g3', clientId: 'c2', submittedDate: '2026-12-10', status: 'Approved', editorNote: 'Skin tones approved by client.' },
  { id: 's4', galleryId: 'g5', clientId: 'c5', submittedDate: null, status: 'Awaiting Selection', editorNote: 'Reminder sent Dec 12.' },
  { id: 's5', galleryId: 'g4', clientId: 'c3', submittedDate: null, status: 'Awaiting Selection', editorNote: 'No selection limit (portfolio gallery).' },
  { id: 's6', galleryId: 'g7', clientId: 'c7', submittedDate: '2026-12-13', status: 'Submitted', editorNote: '' },
  { id: 's7', galleryId: 'g8', clientId: 'c8', submittedDate: '2026-12-08', status: 'Changes Requested', editorNote: 'Asked to swap one low-light frame for a sharper take.' },
  { id: 's8', galleryId: 'g10', clientId: 'c12', submittedDate: '2026-08-30', status: 'Delivered', editorNote: 'Final files delivered Sep 4.' },
];

export const mockInvoices: Invoice[] = [
  { id: 'inv1', orderId: 'ORD-1041', clientId: 'c1', description: 'Sharma Wedding - Full Day Coverage', amount: 4500, issueDate: '2026-09-01', dueDate: '2026-10-01', status: 'Paid', items: [{ label: 'Wedding coverage (full day)', qty: 1, price: 3800 }, { label: 'Second shooter', qty: 1, price: 700 }] },
  { id: 'inv2', orderId: 'ORD-1048', clientId: 'c1', description: 'Sharma Album & Prints', amount: 850, issueDate: '2026-11-20', dueDate: '2026-12-20', status: 'Pending', items: [{ label: 'Premium wedding album', qty: 1, price: 650 }, { label: 'Fine art prints (10x)', qty: 10, price: 20 }] },
  { id: 'inv3', orderId: 'ORD-1052', clientId: 'c2', description: 'Newborn Session', amount: 650, issueDate: '2026-11-21', dueDate: '2026-12-05', status: 'Paid', items: [{ label: 'Newborn session', qty: 1, price: 650 }] },
  { id: 'inv4', orderId: 'ORD-1033', clientId: 'c3', description: 'Wildlife Fine Art Print', amount: 320, issueDate: '2026-07-20', dueDate: '2026-08-03', status: 'Paid', items: [{ label: 'Fine art print (24x36)', qty: 1, price: 320 }] },
  { id: 'inv5', orderId: 'ORD-1045', clientId: 'c5', description: 'Family Portrait Session', amount: 900, issueDate: '2026-10-06', dueDate: '2026-10-20', status: 'Overdue', items: [{ label: 'Family session', qty: 1, price: 700 }, { label: 'Extra retouched images', qty: 10, price: 20 }] },
  { id: 'inv6', orderId: 'ORD-0991', clientId: 'c6', description: 'Macro Print Order', amount: 180, issueDate: '2024-06-20', dueDate: '2024-07-04', status: 'Paid', items: [{ label: 'Macro prints', qty: 2, price: 90 }] },
  ...moreInvoices(),
];

export const mockInquiries: Inquiry[] = [
  { id: 'q1', name: 'Simran Kaur', email: 'simran.kaur@example.com', phone: '+1 (647) 555-0188', service: 'Indian & Punjabi Weddings', message: 'We are getting married next August in Mississauga and would love to know your availability and packages.', date: '2026-12-17', status: 'New', notes: '' },
  { id: 'q2', name: 'Michael Brown', email: 'michael.brown@example.com', phone: '+1 (416) 555-0144', service: 'Events & Birthdays', message: 'Looking for a photographer for a 50th birthday party in Brampton.', date: '2026-12-16', status: 'Contacted', notes: 'Sent package PDF.' },
  { id: 'q3', name: 'Aisha Rahman', email: 'aisha.rahman@example.com', phone: '+1 (905) 555-0122', service: 'Newborn & Baby Shower', message: 'Do you offer at-home newborn sessions? Baby is due in February.', date: '2026-12-14', status: 'Follow-up', notes: 'Waiting for due date confirmation.' },
  { id: 'q4', name: 'Jason Park', email: 'jason.park@example.com', phone: '+1 (647) 555-0191', service: 'Landscape & Nature', message: 'Interested in purchasing a landscape print for our office.', date: '2026-12-10', status: 'Converted', notes: 'Sold 1 print.' },
  { id: 'q5', name: 'Neha Verma', email: 'neha.verma@example.com', phone: '+1 (416) 555-0177', service: 'Macro Photography', message: 'Do you run macro photography workshops?', date: '2026-12-05', status: 'Closed', notes: 'Not a service offered currently.' },
  ...moreInquiries(),
];

export const mockActivities: Activity[] = [
  { id: 'a1', type: 'inquiry', text: 'New inquiry from Simran Kaur', meta: 'Indian & Punjabi Weddings', date: '2026-12-17T10:15:00' },
  { id: 'a2', type: 'selection', text: 'Anita & Naveen Patel approved selections', meta: 'Baby Aarav: Newborn Session', date: '2026-12-16T16:40:00' },
  { id: 'a3', type: 'booking', text: 'Booking requested by Maya Singh', meta: 'Newborn & Baby Shower, Jan 18', date: '2026-12-16T09:00:00' },
  { id: 'a4', type: 'gallery', text: 'Gallery updated: Kapoor Family Portraits', meta: 'Still in draft', date: '2026-12-15T13:20:00' },
  { id: 'a5', type: 'payment', text: 'Payment received from Harpreet & Jaspreet Gill', meta: 'INV-1058, $1,600', date: '2026-12-14T11:30:00' },
  { id: 'a8', type: 'selection', text: 'Harpreet & Jaspreet Gill submitted selections', meta: 'Gill Wedding: Sangeet & Ceremony', date: '2026-12-13T20:05:00' },
  { id: 'a7', type: 'download', text: '12 photos downloaded', meta: 'Sharma Wedding: Ceremony', date: '2026-12-12T19:10:00' },
  { id: 'a6', type: 'client', text: 'New client registered: Maya Singh', meta: 'Pending profile', date: '2026-12-02T15:05:00' },
];

export const mockNotifications: Notification[] = [
  { id: 'n1', title: 'New inquiry', text: 'Simran Kaur asked about wedding availability.', time: 'Yesterday', read: false, path: 'inquiries' },
  { id: 'n2', title: 'Selections submitted', text: 'The Gill wedding selections are ready to review.', time: '5 days ago', read: false, path: 'selections' },
  { id: 'n3', title: 'Payment overdue', text: 'The Kapoor Family invoice INV-1045 is overdue.', time: '1 week ago', read: true, path: 'orders/inv5' },
  { id: 'n4', title: 'Upcoming booking', text: 'Newborn session with Anita & Naveen Patel on Dec 22 at 11:30 AM.', time: '1 week ago', read: true, path: 'bookings' },
];

export const initialContent: ContentState = {
  heroEyebrow: 'Photography by Harikishan Thakar',
  heroTitle: 'Every Frame. A Story Untold.',
  heroSubtitle: "Photography that captures the extraordinary in life's most meaningful moments.",
  heroImage: photo('photo-1519741497674-611481863552', 1600, 1000),
  aboutTitle: 'Beyond the Frame. Into the Moment.',
  aboutText:
    'Harikishan Thakar is a photographer based in Brampton, Ontario, working with families and communities across the Greater Toronto Area.',
  services: Object.values(SERVICES).map((x) => ({ name: x.title, description: x.blurb })),
  testimonials: [FEATURED, ...OTHERS].map((t) => ({ ...t })),
  contactEmail: SITE.email,
  contactPhone: SITE.phone,
  contactLocation: SITE.locationLong,
  socials: SITE.socials.map((x) => ({ label: x.label, url: x.href })),
};

export const initialSettings: Settings = {
  studioName: SITE.name,
  ownerName: SITE.photographer,
  email: SITE.email,
  phone: SITE.phone,
  location: SITE.locationLong,
  tagline: SITE.tagline,
  notify: { inquiries: true, bookings: true, selections: true, payments: true, weeklySummary: false },
  galleryDownload: 'Web Size',
  gallerySelectionLimit: 30,
  galleryExpiryDays: 90,
  depositPercent: 30,
  paymentTermsDays: 14,
};

/** Monthly website visits, oldest first, ending with December 2026. */
export const mockVisits = [612, 655, 702, 760, 845, 921, 978, 1040, 1126, 1248, 1190, 874];

/* ---- Additional records (function declarations hoist above the arrays that spread them) ---- */

function moreClients(): Client[] {
  const row = (id: string, name: string, email: string, last4: string, address: string, status: Client['status'], registered: string, lastLogin: string, notes = ''): Client =>
    ({ id, name, email: `${email}@example.com`, phone: `+1 (647) 555-${last4}`, address, avatar: '', status, registered, notes, lastLogin, galleryIds: [], bookingIds: [], invoiceIds: [] });
  return [
    row('c7', 'Harpreet & Jaspreet Gill', 'harpreet.gill', '0121', '310 Castlemore Rd, Brampton, ON', 'Active', '2026-04-09', '2026-12-13T20:01:00', 'Sangeet and ceremony. Parents want a separate album.'),
    row('c8', 'Olivia Martins', 'olivia.martins', '0137', '64 Dundas St W, Toronto, ON', 'Active', '2026-05-21', '2026-12-09T17:22:00', 'Planning a 40th birthday follow-up.'),
    row('c9', 'Farah & Imran Siddiqui', 'farah.siddiqui', '0149', '12 Thomas St, Mississauga, ON', 'Active', '2026-06-11', '2026-11-28T12:15:00', 'Expecting in January.'),
    row('c10', 'Credit Valley Conservation Club', 'bookings.cvcc', '0152', '1255 Old Derry Rd, Mississauga, ON', 'Active', '2026-02-17', '2026-12-01T09:45:00', 'Invoices go to the club treasurer.'),
    row('c11', 'Meera Iyer', 'meera.iyer', '0163', '88 Main St N, Brampton, ON', 'Pending', '2026-12-11', '2026-12-11T13:30:00', 'Asked for a baby shower quote.'),
    row('c12', 'Lucas & Emma Tremblay', 'emma.tremblay', '0170', '5 Lakeshore Rd E, Oakville, ON', 'Active', '2026-07-03', '2026-10-19T21:08:00', 'Landscape prints for a new home.'),
    row('c13', 'Gurdeep Dhaliwal', 'gurdeep.dhaliwal', '0184', '140 Airport Rd, Caledon, ON', 'Active', '2026-01-25', '2026-11-16T08:12:00', 'Large family events, two per year.'),
    row('c14', 'Nadia Hussain', 'nadia.hussain', '0195', '27 Wellington St, Guelph, ON', 'Inactive', '2025-03-18', '2025-12-04T16:40:00'),
  ];
}

function moreGalleries(): Gallery[] {
  let n = 20;
  const pics = (prefix: string, uploadedAt: string, seeds: string[], picked = 0): PhotoItem[] =>
    seeds.map((seed, i) => ({ id: `p${++n}`, name: `${prefix}-${String(i + 1).padStart(3, '0')}.jpg`, src: photo(`photo-${seed}`), size: 3400000 + ((i * 730000) % 2600000), favourite: i % 3 === 0, selected: i < picked, uploadedAt }));
  const make = (g: Omit<Gallery, 'cover'>): Gallery => ({ ...g, cover: g.photos[0].src });
  return [
    make({ id: 'g7', title: 'Gill Wedding: Sangeet & Ceremony', clientId: 'c7', category: 'Indian & Punjabi Weddings', description: 'Hall, decor and couple portraits across two days.', shootDate: '2026-11-28', status: 'Published', visibility: 'Password Protected', downloadPermission: 'Web Size', selectionLimit: 50, expirationDate: '2027-02-28', createdAt: '2026-12-04', views: 211, downloads: 9,
      photos: pics('gill', '2026-12-04', ['1587271407850-8d438ca9fdf2', '1583939003579-730e3918a45a', '1591604466107-ec97de577aff', '1465495976277-4387d4b0b4c6', '1519225421980-715cb0215aed'], 4) }),
    make({ id: 'g8', title: 'Martins 40th Birthday', clientId: 'c8', category: 'Events & Birthdays', description: 'Evening party with live music.', shootDate: '2026-11-21', status: 'Published', visibility: 'Private', downloadPermission: 'Web Size', selectionLimit: 20, expirationDate: '2027-02-21', createdAt: '2026-11-25', views: 73, downloads: 4,
      photos: pics('martins', '2026-11-25', ['1530103862676-de8c9debad1d', '1492684223066-81342ee5ff30', '1464366400600-7168b8af9bc3'], 2) }),
    make({ id: 'g9', title: 'Siddiqui Newborn', clientId: 'c9', category: 'Newborn & Baby Shower', description: 'Details and portraits at home.', shootDate: '2026-08-15', status: 'Private', visibility: 'Private', downloadPermission: 'None', selectionLimit: 25, expirationDate: '2027-02-15', createdAt: '2026-08-18', views: 41, downloads: 0,
      photos: pics('siddiqui', '2026-08-18', ['1555252333-9f8e92e65df9', '1510154221590-ff63e90a136f', '1537673156864-5d2c72de7824']) }),
    make({ id: 'g10', title: 'Misty Mornings Print Set', clientId: 'c12', category: 'Landscape & Nature', description: 'Landscape selects offered as fine art prints.', shootDate: '2026-08-09', status: 'Published', visibility: 'Public', downloadPermission: 'None', selectionLimit: 6, expirationDate: '2027-08-09', createdAt: '2026-08-12', views: 467, downloads: 0,
      photos: pics('mist', '2026-08-12', ['1470071459604-3b5ec3a7fe05', '1506744038136-46273834b3fb', '1441974231531-c6227db76b6e', '1433086966358-54859d0ed716', '1417436026361-a033044d901f'], 3) }),
    make({ id: 'g11', title: 'Club Wildlife Day', clientId: 'c10', category: 'Wildlife & Birds', description: 'Members field day, edited highlights.', shootDate: '2026-05-23', status: 'Published', visibility: 'Public', downloadPermission: 'Full Resolution', selectionLimit: 0, expirationDate: '2027-05-23', createdAt: '2026-05-27', views: 538, downloads: 61,
      photos: pics('club', '2026-05-27', ['1474511320723-9a56873867b5', '1444464666168-49d633b86797', '1456926631375-92c8ce872def', '1452570053594-1b985d6ea890', '1552728089-57bdde30beb3']) }),
  ];
}

function moreBookings(): Booking[] {
  const row = (id: string, clientId: string, service: Category, date: string, time: string, location: string, price: number, deposit: number, status: Booking['status'], notes = ''): Booking =>
    ({ id, clientId, clientName: '', service, date, time, location, price, deposit, status, notes });
  return [
    row('b8', 'c7', 'Indian & Punjabi Weddings', '2026-11-28', '08:00 AM', 'Chandni Gateway, Brampton', 5200, 5200, 'Completed', 'Two-day coverage.'),
    row('b9', 'c8', 'Events & Birthdays', '2026-11-21', '06:30 PM', 'Liberty Village, Toronto', 850, 850, 'Completed'),
    row('b10', 'c9', 'Newborn & Baby Shower', '2027-01-24', '01:00 PM', 'Client home, Mississauga', 600, 150, 'Confirmed', 'Baby shower. Small living room, bring the 35mm.'),
    row('b11', 'c10', 'Wildlife & Birds', '2026-12-30', '07:30 AM', 'Rattray Marsh, Mississauga', 700, 350, 'Confirmed', 'Winter bird count walk with 12 members.'),
    row('b12', 'c13', 'Events & Birthdays', '2026-12-31', '07:00 PM', 'Caledon Community Complex', 1400, 500, 'Confirmed', 'New Year family gathering, about 90 guests.'),
    row('b13', 'c12', 'Landscape & Nature', '2026-08-09', '05:45 AM', 'Cheltenham Badlands, Caledon', 450, 450, 'Completed'),
    row('b14', 'c5', 'Newborn & Baby Shower', '2027-02-06', '11:00 AM', 'Professor’s Lake Hall, Brampton', 650, 200, 'Pending'),
    row('b15', 'c10', 'Wildlife & Birds', '2026-05-23', '06:00 AM', 'Terra Cotta Conservation Area', 700, 700, 'Completed'),
    row('b16', 'c13', 'Events & Birthdays', '2026-06-20', '05:00 PM', 'Family farm, Caledon', 1200, 1200, 'Completed'),
    row('b17', 'c9', 'Newborn & Baby Shower', '2026-08-15', '10:30 AM', 'Client home, Mississauga', 650, 650, 'Completed'),
    row('b18', 'c2', 'Newborn & Baby Shower', '2026-11-20', '10:00 AM', 'Client home, Mississauga', 650, 650, 'Completed'),
    row('b19', 'c11', 'Newborn & Baby Shower', '2026-12-27', '03:00 PM', 'Main St N, Brampton', 550, 0, 'Pending', 'Waiting on deposit.'),
  ];
}

function moreInvoices(): Invoice[] {
  const row = (n: number, clientId: string, label: string, amount: number, issueDate: string, dueDate: string, status: InvoiceStatus): Invoice =>
    ({ id: `inv${n}`, orderId: `ORD-${1000 + n}`, clientId, description: label, amount, issueDate, dueDate, status, items: [{ label, qty: 1, price: amount }] });
  return [
    row(12, 'c13', 'Family reunion coverage', 980, '2026-01-28', '2026-02-11', 'Paid'),
    row(14, 'c10', 'Field day retainer', 350, '2026-02-20', '2026-03-06', 'Paid'),
    row(17, 'c5', 'Spring portrait session', 700, '2026-03-18', '2026-04-01', 'Paid'),
    row(19, 'c7', 'Wedding deposit', 1500, '2026-04-12', '2026-04-26', 'Paid'),
    row(23, 'c10', 'Wildlife field day', 350, '2026-05-25', '2026-06-08', 'Paid'),
    row(24, 'c8', 'Portrait session', 620, '2026-05-29', '2026-06-12', 'Paid'),
    row(28, 'c13', 'Farm celebration coverage', 1200, '2026-06-22', '2026-07-06', 'Paid'),
    row(36, 'c9', 'Newborn session', 650, '2026-08-17', '2026-08-31', 'Paid'),
    row(38, 'c12', 'Landscape session and print set', 1130, '2026-08-20', '2026-09-03', 'Paid'),
    row(47, 'c7', 'Wedding coverage, second payment', 2100, '2026-11-10', '2026-11-24', 'Paid'),
    row(50, 'c8', 'Birthday coverage', 850, '2026-11-23', '2026-12-07', 'Paid'),
    row(58, 'c7', 'Wedding coverage, final balance', 1600, '2026-12-03', '2026-12-17', 'Paid'),
    row(59, 'c10', 'Winter bird walk deposit', 350, '2026-12-04', '2026-12-18', 'Pending'),
    row(60, 'c13', 'New Year event deposit', 500, '2026-12-08', '2026-12-22', 'Pending'),
    row(61, 'c9', 'Baby shower deposit', 150, '2026-12-09', '2026-12-23', 'Paid'),
    row(62, 'c11', 'Baby shower deposit', 165, '2026-12-16', '2026-12-30', 'Draft'),
  ];
}

function moreInquiries(): Inquiry[] {
  const row = (id: string, name: string, email: string, last4: string, service: Inquiry['service'], message: string, date: string, status: Inquiry['status'], notes = ''): Inquiry =>
    ({ id, name, email: `${email}@example.com`, phone: `+1 (905) 555-${last4}`, service, message, date, status, notes });
  return [
    row('q6', 'Tanveer Sandhu', 'tanveer.sandhu', '0126', 'Indian & Punjabi Weddings', 'My sister’s wedding is in May, three events over a weekend. Can you cover all of them, and do you bring a second photographer?', '2026-12-16', 'New'),
    row('q7', 'Grace Okafor', 'grace.okafor', '0131', 'Events & Birthdays', 'We are planning a baptism lunch for about 40 people in Vaughan on January 31.', '2026-12-15', 'New'),
    row('q8', 'Meera Iyer', 'meera.iyer', '0163', 'Newborn & Baby Shower', 'Looking for two hours of baby shower coverage at home in Brampton.', '2026-12-10', 'Converted', 'Client profile created.'),
    row('q9', 'Ben Carter', 'ben.carter', '0145', 'Wildlife & Birds', 'Would you guide a small group for an owl photography morning?', '2026-11-27', 'Contacted', 'Suggested a weekday in February.'),
    row('q10', 'Ritu Malhotra', 'ritu.malhotra', '0158', 'Indian & Punjabi Weddings', 'Do you offer engagement sessions on their own, without a wedding booking?', '2026-11-19', 'Follow-up', 'Call back after Diwali travel.'),
    row('q11', 'Northline Realty', 'office.northline', '0166', 'Other', 'We need headshots for a team of eight at our Brampton office.', '2026-11-12', 'Closed', 'Referred to a headshot studio.'),
    row('q12', 'Emma Tremblay', 'emma.tremblay', '0170', 'Landscape & Nature', 'We would love a set of large landscape prints for our new living room.', '2026-07-01', 'Converted', 'Booked a landscape session.'),
    row('q13', 'Olivia Martins', 'olivia.martins', '0137', 'Events & Birthdays', 'Can you photograph a 40th birthday in Liberty Village this fall?', '2026-09-08', 'Converted', 'Booked for Nov 21.'),
    row('q14', 'Sam Whitfield', 'sam.whitfield', '0179', 'Macro Photography', 'Could I license two of your garden macro images for a seed catalogue?', '2026-10-06', 'Closed', 'Budget did not match.'),
  ];
}
