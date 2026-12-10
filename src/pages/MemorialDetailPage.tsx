import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  ExternalLink,
  Share2,
  Mail,
  Copy,
  Check,
  Lock,
  ArrowLeft,
  Users,
  BookOpen,
} from 'lucide-react';
import { type Memorial, type SiteSettings } from '../types/memorial';
import { PublicLayout } from '../components/PublicLayout';
import { VirtualCandleSection } from '../components/VirtualCandleSection';
import { MemorialPosterGenerator } from '../components/MemorialPosterGenerator';
import { MemorialGallerySlideshow } from '../components/MemorialGallerySlideshow';
import { CondolenceWall } from '../components/CondolenceWall';
import {
  formatReadableDate,
  buildMemorialShareUrl,
  buildWhatsAppShareText,
} from '../utils/formatters';

interface MemorialDetailPageProps {
  memorials: Memorial[];
  settings: SiteSettings;
  isLoading: boolean;
}

export const MemorialDetailPage: React.FC<MemorialDetailPageProps> = ({
  memorials,
  settings,
  isLoading,
}) => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const inviteQuery = searchParams.get('invite') || '';

  const memorial = memorials.find((m) => m.slug === slug);

  const unlockStorageKey = memorial ? `er_unlocked_${memorial.id}` : '';
  const [enteredCode, setEnteredCode] = useState(inviteQuery);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [codeError, setCodeError] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);

  useEffect(() => {
    if (!memorial) return;
    if (!memorial.isPrivate) {
      setIsUnlocked(true);
      return;
    }

    const expected = (memorial.inviteCode || '').trim().toUpperCase();
    if (
      inviteQuery &&
      inviteQuery.trim().toUpperCase() === expected
    ) {
      setIsUnlocked(true);
      try {
        sessionStorage.setItem(unlockStorageKey, 'true');
      } catch {
        // ignore
      }
      return;
    }

    try {
      const saved = sessionStorage.getItem(unlockStorageKey);
      if (saved === 'true') {
        setIsUnlocked(true);
      }
    } catch {
      // ignore
    }
  }, [memorial, inviteQuery, unlockStorageKey]);

  // Dynamic page title for SEO and sharing
  useEffect(() => {
    if (memorial) {
      document.title = `In Loving Memory of ${memorial.fullName} — ${settings.portalName}`;
    }
    return () => {
      document.title = `${settings.portalName} — Obituary & Memorial Portal`;
    };
  }, [memorial, settings.portalName]);

  if (isLoading) {
    return (
      <PublicLayout settings={settings}>
        <div className="max-w-4xl mx-auto px-4 py-20 text-center">
          <p className="text-base font-serif-editorial italic text-[#57534E]">
            Loading memorial page...
          </p>
        </div>
      </PublicLayout>
    );
  }

  if (!memorial) {
    return (
      <PublicLayout settings={settings}>
        <div className="max-w-2xl mx-auto px-4 py-20 text-center">
          <h1 className="text-3xl font-semibold text-[#1C1917] font-serif-editorial">
            Memorial Page Not Found
          </h1>
          <p className="text-sm text-[#57534E] mt-2">
            The requested obituary or memorial page could not be located. It may have been
            updated or moved.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-[#1C1917] text-[#FBF9F5] text-xs font-medium rounded-lg hover:bg-[#332E2A] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Return to All Obituaries
          </Link>
        </div>
      </PublicLayout>
    );
  }

  const handleUnlockPrivate = (e: React.FormEvent) => {
    e.preventDefault();
    const expected = (memorial.inviteCode || '').trim().toUpperCase();
    if (enteredCode.trim().toUpperCase() === expected) {
      setIsUnlocked(true);
      setCodeError(false);
      try {
        sessionStorage.setItem(unlockStorageKey, 'true');
      } catch {
        // ignore
      }
    } else {
      setCodeError(true);
    }
  };

  // Private Memorial Gate (Invitation-Only)
  if (memorial.isPrivate && !isUnlocked) {
    return (
      <PublicLayout settings={settings}>
        <div className="max-w-md mx-auto px-4 py-16">
          <div className="bg-white border border-[#D8C39A] rounded-xl p-6 sm:p-8 text-center shadow-xs">
            <div className="w-12 h-12 rounded-full bg-[#F6F2EA] border border-[#D8C39A] flex items-center justify-center mx-auto text-[#8C6D32] mb-4">
              <Lock className="w-5 h-5" />
            </div>
            <div className="text-xs uppercase tracking-widest text-[#8C6D32] font-medium">
              Private Family Memorial
            </div>
            <h1 className="text-2xl font-semibold text-[#1C1917] font-serif-editorial mt-1">
              {memorial.fullName}
            </h1>
            <p className="text-xs text-[#57534E] mt-2 leading-relaxed">
              This memorial page is set to private by the family. Please enter the
              invitation access code shared with you to view funeral service details,
              photographs, and the condolence wall.
            </p>

            <form onSubmit={handleUnlockPrivate} className="mt-6 space-y-3">
              <input
                type="text"
                required
                value={enteredCode}
                onChange={(e) => {
                  setEnteredCode(e.target.value);
                  setCodeError(false);
                }}
                placeholder="Enter Invite Code (e.g., KRL842)"
                className="w-full px-4 py-2.5 text-center text-sm uppercase tracking-widest font-mono bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
              />
              {codeError && (
                <p className="text-xs text-[#B91C1C]">
                  The invitation code entered is incorrect. Please verify with the family
                  invitation link.
                </p>
              )}
              <button
                type="submit"
                className="w-full py-2.5 bg-[#1C1917] text-[#FBF9F5] text-xs font-medium rounded-lg hover:bg-[#332E2A] transition-colors cursor-pointer"
              >
                Access Memorial Page
              </button>
            </form>

            <div className="mt-6 pt-4 border-t border-[#F2ECE1]">
              <Link
                to="/"
                className="text-xs text-[#78716C] hover:text-[#1C1917] inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Public Obituaries
              </Link>
            </div>
          </div>
        </div>
      </PublicLayout>
    );
  }

  const shareUrl = buildMemorialShareUrl(
    memorial.slug,
    memorial.inviteCode,
    memorial.isPrivate
  );

  const shareMessage = buildWhatsAppShareText({
    fullName: memorial.fullName,
    birthDate: memorial.birthDate,
    passingDate: memorial.passingDate,
    age: memorial.age,
    place: memorial.place,
    funeralDate: memorial.funeralDate,
    funeralTime: memorial.funeralTime,
    funeralVenue: memorial.funeralVenue,
    url: shareUrl,
    headerTitle: memorial.posterHeaderTitle || settings.defaultPosterHeader,
  });

  const handleShareWhatsApp = () => {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(shareMessage)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleShareFacebook = () => {
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleShareEmail = () => {
    const subject = `In Loving Memory of ${memorial.fullName} — Funeral & Memorial Details`;
    window.location.href = `mailto:?subject=${encodeURIComponent(
      subject
    )}&body=${encodeURIComponent(shareMessage.replace(/\*/g, ''))}`;
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // ignore
    }
  };

  const initials = (memorial.fullName || 'M')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <PublicLayout settings={settings}>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Back Breadcrumb */}
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] hover:text-[#1C1917] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            All Obituaries & Memorials
          </Link>
        </div>

        {/* Memorial Hero Banner Card */}
        <section className="bg-white border border-[#E5DEC9] rounded-2xl p-6 sm:p-10 shadow-2xs">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
            {/* Full Framed Portrait */}
            <div className="w-44 h-44 sm:w-52 sm:h-52 rounded-full p-2 border-2 border-[#B89758] bg-[#FBF8F1] shrink-0">
              <div className="w-full h-full rounded-full overflow-hidden bg-[#F4EFE4] flex items-center justify-center">
                {memorial.photoUrl && !portraitFailed ? (
                  <img
                    src={memorial.photoUrl}
                    alt={memorial.fullName}
                    referrerPolicy="no-referrer"
                    onError={() => setPortraitFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-5xl font-serif-editorial font-semibold text-[#8C6D32]">
                    {initials}
                  </span>
                )}
              </div>
            </div>

            {/* Primary Identity & Unboxed Metadata */}
            <div className="flex-1 text-center md:text-left">
              <div className="text-xs uppercase tracking-widest text-[#8C6D32] font-semibold">
                {memorial.posterHeaderTitle ||
                  settings.defaultPosterHeader ||
                  'In Loving Memory Of'}
              </div>

              <h1
                className="text-3xl sm:text-5xl font-bold text-[#1C1917] font-serif-editorial mt-1.5"
                style={{ textWrap: 'balance' }}
              >
                {memorial.fullName}
              </h1>

              {/* Lifespan Dates & Age (Clean Unboxed Metadata) */}
              <div className="mt-3 flex flex-wrap items-center justify-center md:justify-start gap-2 text-sm text-[#44403C] tabular-nums">
                {memorial.birthDate && (
                  <span>Born: {formatReadableDate(memorial.birthDate)}</span>
                )}
                {memorial.birthDate && memorial.passingDate && (
                  <span aria-hidden="true">—</span>
                )}
                {memorial.passingDate && (
                  <span>Passed Away: {formatReadableDate(memorial.passingDate)}</span>
                )}
                {memorial.age && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#1C1917]">
                      Age {memorial.age}
                    </span>
                  </>
                )}
              </div>

              {/* Hometown / District & Parish */}
              {(memorial.place || memorial.parishOrCommunity) && (
                <div className="mt-2 flex items-center justify-center md:justify-start gap-1.5 text-sm text-[#57534E]">
                  <MapPin className="w-4 h-4 text-[#8C6D32] shrink-0" />
                  <span>
                    {[memorial.place, memorial.parishOrCommunity]
                      .filter(Boolean)
                      .join('  ·  ')}
                  </span>
                </div>
              )}

              {/* Social Networking & Respectful Invites Row */}
              <div className="mt-6 pt-5 border-t border-[#F2ECE1]">
                <div className="text-xs text-[#78716C] mb-2.5">
                  Share Memorial & Funeral Invitation with Family and Friends:
                </div>
                <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
                  <button
                    type="button"
                    onClick={handleShareWhatsApp}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#15803D] text-white text-xs font-medium rounded-lg hover:bg-[#166534] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Share on WhatsApp
                  </button>

                  <button
                    type="button"
                    onClick={handleShareFacebook}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F6F2EA] border border-[#D6CEBE] text-[#1C1917] text-xs font-medium rounded-lg hover:bg-[#EAE3D2] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Share2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    Facebook
                  </button>

                  <button
                    type="button"
                    onClick={handleShareEmail}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F6F2EA] border border-[#D6CEBE] text-[#1C1917] text-xs font-medium rounded-lg hover:bg-[#EAE3D2] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#8C6D32]" />
                    Email Invite
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F6F2EA] border border-[#D6CEBE] text-[#1C1917] text-xs font-medium rounded-lg hover:bg-[#EAE3D2] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#15803D]" />
                        Link Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#8C6D32]" />
                        Copy Direct Link
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Structured Funeral Service & Prayer Meet Schedule + Biography Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
          {/* Left Column (7 cols): Biography & Family Members */}
          <div className="lg:col-span-7 space-y-8">
            {/* Biography */}
            <section className="bg-white border border-[#E5DEC9] rounded-xl p-6 sm:p-8">
              <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#8C6D32] font-semibold mb-2">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Life Story & Remembrance</span>
              </div>
              <h2 className="text-2xl font-semibold text-[#1C1917] font-serif-editorial mb-4">
                Biography & Tribute
              </h2>
              {memorial.biography ? (
                <div className="text-sm sm:text-base text-[#292524] leading-relaxed whitespace-pre-line max-w-prose">
                  {memorial.biography}
                </div>
              ) : (
                <p className="text-sm sm:text-base font-serif-editorial italic text-[#57534E] leading-relaxed">
                  {memorial.fullName} will be remembered fondly by family, relatives, and
                  all whose lives they touched with warmth and kindness.
                </p>
              )}
            </section>

            {/* Family Members List */}
            {memorial.familyMembers && (
              <section className="bg-white border border-[#E5DEC9] rounded-xl p-6 sm:p-8">
                <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#8C6D32] font-semibold mb-2">
                  <Users className="w-3.5 h-3.5" />
                  <span>Bereaved Family</span>
                </div>
                <h2 className="text-2xl font-semibold text-[#1C1917] font-serif-editorial mb-4">
                  Family Members & Relatives
                </h2>
                <div className="text-sm text-[#292524] leading-relaxed whitespace-pre-line">
                  {memorial.familyMembers}
                </div>
              </section>
            )}
          </div>

          {/* Right Column (5 cols): Structured Funeral Service & Prayer Meet Schedule */}
          <div className="lg:col-span-5 space-y-6">
            <section className="bg-[#F6F2EA] border border-[#D8C39A] rounded-xl p-6">
              <div className="text-xs uppercase tracking-widest text-[#8C6D32] font-semibold">
                Service Schedule & Venue
              </div>
              <h2 className="text-2xl font-semibold text-[#1C1917] font-serif-editorial mt-1 mb-5">
                Funeral Service & Prayer Meet
              </h2>

              <div className="space-y-5">
                {/* Funeral Service */}
                <div className="bg-white border border-[#E5DEC9] rounded-lg p-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#8C6D32] mb-2.5">
                    Funeral Service & Last Rites
                  </div>
                  {memorial.funeralDate || memorial.funeralTime || memorial.funeralVenue ? (
                    <dl className="space-y-2.5 text-xs text-[#292524]">
                      {memorial.funeralDate && (
                        <div className="flex items-start gap-2.5">
                          <Calendar className="w-4 h-4 text-[#8C6D32] shrink-0 mt-0.5" />
                          <div>
                            <dt className="text-[#78716C]">Date</dt>
                            <dd className="font-medium text-sm text-[#1C1917]">
                              {formatReadableDate(memorial.funeralDate)}
                            </dd>
                          </div>
                        </div>
                      )}
                      {memorial.funeralTime && (
                        <div className="flex items-start gap-2.5">
                          <Clock className="w-4 h-4 text-[#8C6D32] shrink-0 mt-0.5" />
                          <div>
                            <dt className="text-[#78716C]">Time</dt>
                            <dd className="font-medium text-sm text-[#1C1917]">
                              {memorial.funeralTime}
                            </dd>
                          </div>
                        </div>
                      )}
                      {memorial.funeralVenue && (
                        <div className="flex items-start gap-2.5">
                          <MapPin className="w-4 h-4 text-[#8C6D32] shrink-0 mt-0.5" />
                          <div>
                            <dt className="text-[#78716C]">Church / Venue Address</dt>
                            <dd className="font-medium text-sm text-[#1C1917] leading-snug">
                              {memorial.funeralVenue}
                            </dd>
                          </div>
                        </div>
                      )}
                    </dl>
                  ) : (
                    <p className="text-xs text-[#78716C] italic">
                      Funeral service date and venue details will be updated shortly.
                    </p>
                  )}

                  {memorial.funeralMapLink && (
                    <a
                      href={memorial.funeralMapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-4 w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-[#1C1917] text-[#FBF9F5] text-xs font-medium rounded-lg hover:bg-[#332E2A] transition-colors"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Open Venue in Google Maps
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                {/* Prayer Meet Schedule (if provided) */}
                {(memorial.prayerMeetDate ||
                  memorial.prayerMeetTime ||
                  memorial.prayerMeetVenue) && (
                  <div className="bg-white border border-[#E5DEC9] rounded-lg p-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#8C6D32] mb-2.5">
                      Memorial Prayer Meet
                    </div>
                    <dl className="space-y-2 text-xs text-[#292524]">
                      {(memorial.prayerMeetDate || memorial.prayerMeetTime) && (
                        <div className="flex items-start gap-2.5">
                          <Calendar className="w-4 h-4 text-[#8C6D32] shrink-0 mt-0.5" />
                          <div>
                            <dt className="text-[#78716C]">Date & Time</dt>
                            <dd className="font-medium text-sm text-[#1C1917]">
                              {[
                                formatReadableDate(memorial.prayerMeetDate),
                                memorial.prayerMeetTime,
                              ]
                                .filter(Boolean)
                                .join(' at ')}
                            </dd>
                          </div>
                        </div>
                      )}
                      {memorial.prayerMeetVenue && (
                        <div className="flex items-start gap-2.5">
                          <MapPin className="w-4 h-4 text-[#8C6D32] shrink-0 mt-0.5" />
                          <div>
                            <dt className="text-[#78716C]">Location</dt>
                            <dd className="font-medium text-sm text-[#1C1917]">
                              {memorial.prayerMeetVenue}
                            </dd>
                          </div>
                        </div>
                      )}
                    </dl>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>

        {/* Light a Virtual Candle Section */}
        <div className="mt-10">
          <VirtualCandleSection
            memorialId={memorial.id}
            fullName={memorial.fullName}
            candleCount={memorial.candleCount || 0}
            candles={memorial.candles}
            candlesEnabled={settings.candlesEnabled}
            shareUrl={shareUrl}
          />
        </div>

        {/* Signature Feature: Automatic "In Loving Memory" Poster Generator */}
        <div className="mt-10">
          <MemorialPosterGenerator
            fullName={memorial.fullName}
            photoUrl={memorial.photoUrl}
            birthDate={memorial.birthDate}
            passingDate={memorial.passingDate}
            age={memorial.age}
            place={memorial.place}
            parishOrCommunity={memorial.parishOrCommunity}
            funeralDate={memorial.funeralDate}
            funeralTime={memorial.funeralTime}
            funeralVenue={memorial.funeralVenue}
            headerTitle={
              memorial.posterHeaderTitle ||
              settings.defaultPosterHeader ||
              'In Loving Memory Of'
            }
            theme={memorial.posterTheme || 'classic-ivory'}
            portalName={settings.portalName}
            memorialUrl={shareUrl}
          />
        </div>

        {/* Photo Albums & Memorial Slideshow */}
        <div className="mt-10">
          <MemorialGallerySlideshow
            fullName={memorial.fullName}
            primaryPhotoUrl={memorial.photoUrl}
            photos={memorial.photos}
          />
        </div>

        {/* Post Tributes / Condolence Wall */}
        <div className="mt-10">
          <CondolenceWall
            memorialId={memorial.id}
            fullName={memorial.fullName}
            tributes={memorial.tributes}
            requireApproval={settings.requireTributeApproval}
          />
        </div>
      </div>
    </PublicLayout>
  );
};
