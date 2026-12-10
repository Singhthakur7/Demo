export type PosterTheme = 'classic-ivory' | 'serene-floral' | 'dark-tribute';

export type PosterHeaderPreset =
  | 'In Loving Memory Of'
  | 'ആദരാഞ്ജലികൾ'
  | 'भावपूर्ण श्रद्धांजलि';

export interface CandleEntry {
  id: string;
  visitorName: string;
  visitorCity?: string;
  litAt: number;
}

export interface TributeEntry {
  id: string;
  memorialId: string;
  memorialName?: string;
  authorName: string;
  relationship?: string;
  location?: string;
  message: string;
  status: 'approved' | 'pending';
  createdAt: number;
}

export interface GalleryPhoto {
  id: string;
  url: string;
  caption: string;
  albumName: string;
  createdAt: number;
}

export interface Memorial {
  id: string;
  slug: string;
  fullName: string;
  photoUrl: string;
  birthDate: string;
  passingDate: string;
  age: string;
  place: string;
  parishOrCommunity: string;
  biography: string;
  familyMembers: string;
  funeralDate: string;
  funeralTime: string;
  funeralVenue: string;
  funeralMapLink: string;
  prayerMeetDate: string;
  prayerMeetTime: string;
  prayerMeetVenue: string;
  isPrivate: boolean;
  inviteCode: string;
  posterHeaderTitle: string;
  posterTheme: PosterTheme;
  candleCount: number;
  candles?: Record<string, CandleEntry>;
  tributes?: Record<string, TributeEntry>;
  photos?: Record<string, GalleryPhoto>;
  isFeatured?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface SiteSettings {
  portalName: string;
  tagline: string;
  logoUrl: string;
  contactPhone: string;
  contactEmail: string;
  contactWhatsApp: string;
  defaultPosterHeader: string;
  requireTributeApproval: boolean;
  candlesEnabled: boolean;
  footerCopyright: string;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  portalName: 'Eternal Remembrance',
  tagline: 'Obituary Announcements, Funeral Schedules & Online Memorial Archives',
  logoUrl: '',
  contactPhone: '+91 484 234 5678',
  contactEmail: 'memorials@eternalremembrance.org',
  contactWhatsApp: '919847000000',
  defaultPosterHeader: 'In Loving Memory Of',
  requireTributeApproval: false,
  candlesEnabled: true,
  footerCopyright:
    '© 2026 Eternal Remembrance Portal. Preserving cherished lives and community memories with dignity.',
};

export const POSTER_HEADER_PRESETS: { label: string; value: string }[] = [
  { label: 'English — "In Loving Memory Of"', value: 'In Loving Memory Of' },
  { label: 'Malayalam — "ആദരാഞ്ജലികൾ"', value: 'ആദരാഞ്ജലികൾ' },
  { label: 'Hindi — "भावपूर्ण श्रद्धांजलि"', value: 'भावपूर्ण श्रद्धांजलि' },
];
