export type ClientStatus = 'Active' | 'Pending' | 'Inactive';
export type GalleryStatus = 'Published' | 'Draft' | 'Private' | 'Expired';
export type BookingStatus = 'Confirmed' | 'Pending' | 'Completed' | 'Cancelled';
export type SelectionStatus = 'Awaiting Selection' | 'Submitted' | 'Approved' | 'Changes Requested' | 'Delivered';
export type InvoiceStatus = 'Paid' | 'Pending' | 'Overdue' | 'Draft';
export type InquiryStatus = 'New' | 'Contacted' | 'Follow-up' | 'Converted' | 'Closed';
export type Category = 'Wildlife & Birds' | 'Macro Photography' | 'Indian & Punjabi Weddings' | 'Events & Birthdays' | 'Newborn & Baby Shower' | 'Landscape & Nature';

export interface Client {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  avatar: string;
  status: ClientStatus;
  registered: string;
  notes: string;
  lastLogin: string;
  galleryIds: string[];
  bookingIds: string[];
  invoiceIds: string[];
}

export interface PhotoItem {
  id: string;
  name: string;
  src: string;
  size: number;
  favourite: boolean;
  selected: boolean;
  uploadedAt: string;
}

export interface Gallery {
  id: string;
  title: string;
  clientId: string;
  category: Category;
  description: string;
  shootDate: string;
  cover: string;
  status: GalleryStatus;
  visibility: 'Private' | 'Password Protected' | 'Public';
  downloadPermission: 'None' | 'Web Size' | 'Full Resolution';
  selectionLimit: number;
  expirationDate: string;
  photos: PhotoItem[];
  createdAt: string;
  views: number;
  downloads: number;
}

export interface Booking {
  id: string;
  clientId: string;
  clientName: string;
  service: Category;
  date: string;
  time: string;
  location: string;
  price: number;
  deposit: number;
  status: BookingStatus;
  notes: string;
}

export interface PhotoSelection {
  id: string;
  galleryId: string;
  clientId: string;
  submittedDate: string | null;
  status: SelectionStatus;
  editorNote: string;
}

export interface Invoice {
  id: string;
  orderId: string;
  clientId: string;
  description: string;
  amount: number;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  items: { label: string; qty: number; price: number }[];
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  service: Category | 'Other';
  message: string;
  date: string;
  status: InquiryStatus;
  notes: string;
}

export interface Activity {
  id: string;
  type: 'client' | 'gallery' | 'booking' | 'selection' | 'download' | 'inquiry' | 'payment';
  text: string;
  meta: string;
  date: string;
}

export interface ContentState {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImage: string;
  aboutTitle: string;
  aboutText: string;
  services: { name: string; description: string }[];
  testimonials: { quote: string; name: string; context: string }[];
  contactEmail: string;
  contactPhone: string;
  contactLocation: string;
  socials: { label: string; url: string }[];
}

export interface Notification {
  id: string;
  title: string;
  text: string;
  time: string;
  read: boolean;
  /** Admin path opened when the notification is clicked. */
  path: string;
}

export interface Settings {
  studioName: string;
  ownerName: string;
  email: string;
  phone: string;
  location: string;
  tagline: string;
  notify: { inquiries: boolean; bookings: boolean; selections: boolean; payments: boolean; weeklySummary: boolean };
  galleryDownload: Gallery['downloadPermission'];
  gallerySelectionLimit: number;
  galleryExpiryDays: number;
  depositPercent: number;
  paymentTermsDays: number;
}

export interface DB {
  clients: Client[];
  galleries: Gallery[];
  bookings: Booking[];
  selections: PhotoSelection[];
  invoices: Invoice[];
  inquiries: Inquiry[];
  activities: Activity[];
  notifications: Notification[];
  /** What the site would show, and the edits not yet published. */
  content: ContentState;
  contentDraft: ContentState;
  settings: Settings;
}
