import React, { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Flame,
  Calendar,
  MapPin,
  Lock,
  ArrowRight,
  LayoutGrid,
  List,
  X,
} from 'lucide-react';
import {
  type Memorial,
  type SiteSettings,
  type TributeEntry,
} from '../types/memorial';
import { PublicLayout } from '../components/PublicLayout';
import {
  formatReadableDate,
  formatYearOnly,
  isTodayDate,
} from '../utils/formatters';

interface HomePageProps {
  memorials: Memorial[];
  settings: SiteSettings;
  isLoading: boolean;
}

export const HomePage: React.FC<HomePageProps> = ({
  memorials,
  settings,
  isLoading,
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<'all' | 'today' | 'tributes'>(
    initialTabParam === 'today' || initialTabParam === 'tributes'
      ? initialTabParam
      : 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDistrict, setSelectedDistrict] = useState('All Places');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    const param = searchParams.get('tab');
    if (param === 'all' || param === 'today' || param === 'tributes') {
      setActiveTab(param);
    }
  }, [searchParams]);

  const handleSelectTab = (tab: 'all' | 'today' | 'tributes') => {
    setActiveTab(tab);
    setSearchParams(tab === 'all' ? {} : { tab });
  };

  // Distinct places/districts for quick filtering
  const placesList = useMemo(() => {
    const set = new Set<string>(['All Places']);
    memorials.forEach((m) => {
      if (m.place && m.place.trim()) {
        set.add(m.place.trim());
      }
    });
    return Array.from(set);
  }, [memorials]);

  // Filtered memorials based on search query, place filter, and active tab
  const filteredMemorials = useMemo(() => {
    return memorials.filter((m) => {
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const haystack = [
          m.fullName,
          m.place,
          m.parishOrCommunity,
          m.funeralVenue,
          m.familyMembers,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (
        selectedDistrict !== 'All Places' &&
        m.place?.trim().toLowerCase() !== selectedDistrict.toLowerCase()
      ) {
        return false;
      }

      if (activeTab === 'today') {
        return isTodayDate(m.funeralDate) || isTodayDate(m.prayerMeetDate);
      }

      return true;
    });
  }, [memorials, searchQuery, selectedDistrict, activeTab]);

  // Recent approved tributes across public memorials for the "Recent Tributes" tab
  const recentTributes = useMemo(() => {
    const list: Array<{
      tribute: TributeEntry;
      memorial: Memorial;
    }> = [];

    memorials.forEach((mem) => {
      if (mem.isPrivate) return;
      const tribs = Object.values(mem.tributes || {}).filter(
        (t) => t.status === 'approved'
      );
      tribs.forEach((t) => {
        list.push({ tribute: t, memorial: mem });
      });
    });

    return list.sort(
      (a, b) => (b.tribute.createdAt || 0) - (a.tribute.createdAt || 0)
    );
  }, [memorials]);

  const featuredMemorials = useMemo(
    () => filteredMemorials.filter((m) => m.isFeatured),
    [filteredMemorials]
  );

  return (
    <PublicLayout settings={settings} onSelectFilterTab={handleSelectTab}>
      {/* EditorialMasthead & Quick Search Bar */}
      <section className="border-b border-[#E5DEC9] bg-[#F6F2EA]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
          <div className="max-w-3xl">
            <div className="text-xs uppercase tracking-widest text-[#8C6D32] font-medium">
              Community Remembrance & Obituary Archive
            </div>
            <h1
              className="text-3xl sm:text-5xl font-semibold text-[#1C1917] font-serif-editorial mt-2 tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Honoring Lives Lived with Grace, Love & Dignity
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] mt-3 leading-relaxed">
              {settings.tagline}
            </p>
          </div>

          {/* Search Bar & Filter Controls */}
          <div className="mt-8 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
            {/* Search by Name, City/District, Parish/Place */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1 max-w-2xl">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#78716C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name, city/district, parish, or place..."
                  className="w-full pl-10 pr-9 py-2.5 text-xs sm:text-sm bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#8C6D32]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#78716C] hover:text-[#1C1917] cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {placesList.length > 1 && (
                <select
                  value={selectedDistrict}
                  onChange={(e) => setSelectedDistrict(e.target.value)}
                  aria-label="Filter by place or district"
                  className="px-3.5 py-2.5 text-xs sm:text-sm bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#8C6D32] cursor-pointer"
                >
                  {placesList.map((place) => (
                    <option key={place} value={place}>
                      {place}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Interactive Filter Tabs (All Obituaries | Today's Services | Recent Tributes) */}
            <div className="flex items-center justify-between sm:justify-end gap-3">
              <div className="inline-flex items-center gap-1 p-1 bg-[#EAE3D2] rounded-lg">
                <button
                  type="button"
                  onClick={() => handleSelectTab('all')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'all'
                      ? 'bg-white text-[#1C1917] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  All Obituaries
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectTab('today')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'today'
                      ? 'bg-white text-[#1C1917] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  Today’s Services
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectTab('tributes')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activeTab === 'tributes'
                      ? 'bg-white text-[#1C1917] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  Recent Tributes
                </button>
              </div>

              {activeTab !== 'tributes' && (
                <div className="hidden sm:inline-flex items-center gap-1 p-1 bg-[#EAE3D2] rounded-lg">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      viewMode === 'grid'
                        ? 'bg-white text-[#1C1917] shadow-xs'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                    aria-label="Grid View"
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                      viewMode === 'list'
                        ? 'bg-white text-[#1C1917] shadow-xs'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                    aria-label="List View"
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Obituary Directory Content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        {isLoading ? (
          <div className="py-20 text-center">
            <p className="text-base font-serif-editorial italic text-[#57534E]">
              Loading memorial directory...
            </p>
          </div>
        ) : activeTab === 'tributes' ? (
          /* RECENT TRIBUTES TAB */
          <div>
            <div className="mb-6 pb-3 border-b border-[#E5DEC9]">
              <h2 className="text-2xl font-semibold text-[#1C1917] font-serif-editorial">
                Recent Condolence Messages & Community Tributes
              </h2>
              <p className="text-xs text-[#78716C] mt-1">
                Heartfelt prayers and memories shared by family, friends, and well-wishers
              </p>
            </div>

            {recentTributes.length === 0 ? (
              <div className="text-center py-16 px-6 bg-white border border-[#E5DEC9] rounded-xl">
                <h3 className="text-xl font-semibold text-[#1C1917] font-serif-editorial">
                  No Condolence Tributes Yet
                </h3>
                <p className="text-xs text-[#57534E] mt-2 max-w-md mx-auto leading-relaxed">
                  When visitors post condolence messages or memories on any published memorial
                  wall, their tributes will appear here in real time.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {recentTributes.map(({ tribute, memorial }) => (
                  <article
                    key={tribute.id}
                    className="bg-white border border-[#E5DEC9] rounded-xl p-6 flex flex-col justify-between"
                  >
                    <div>
                      <div className="text-xs text-[#8C6D32] font-medium">
                        In memory of{' '}
                        <Link
                          to={`/memorial/${memorial.slug}`}
                          className="underline underline-offset-2 hover:text-[#1C1917]"
                        >
                          {memorial.fullName}
                        </Link>
                      </div>
                      <p className="mt-3 text-base font-serif-editorial italic text-[#1C1917] leading-relaxed">
                        “{tribute.message}”
                      </p>
                    </div>
                    <div className="mt-4 pt-3 border-t border-[#F2ECE1] flex flex-wrap items-center justify-between gap-2 text-xs text-[#78716C]">
                      <div>
                        <span className="font-semibold text-[#1C1917]">
                          {tribute.authorName}
                        </span>
                        {tribute.relationship ? ` · ${tribute.relationship}` : ''}
                        {tribute.location ? ` · ${tribute.location}` : ''}
                      </div>
                      <Link
                        to={`/memorial/${memorial.slug}`}
                        className="text-[#8C6D32] hover:underline font-medium"
                      >
                        View Memorial →
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        ) : filteredMemorials.length === 0 ? (
          /* RESPECTFUL EMPTY STATE (ZERO DUMMY DATA) */
          <div className="text-center py-20 px-6 bg-white border border-[#E5DEC9] rounded-xl max-w-2xl mx-auto my-4">
            <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-[#F6F2EA] border border-[#D8C39A] flex items-center justify-center text-[#8C6D32]">
              <Flame className="w-5 h-5" />
            </div>
            <h2 className="text-2xl font-semibold text-[#1C1917] font-serif-editorial">
              {memorials.length === 0
                ? 'No Obituaries Published Yet'
                : activeTab === 'today'
                ? 'No Funeral Services Scheduled for Today'
                : 'No Matching Obituaries Found'}
            </h2>
            <p className="text-sm text-[#57534E] mt-2 max-w-md mx-auto leading-relaxed">
              {memorials.length === 0
                ? 'Our memorial register is currently quiet. Published obituaries, funeral service schedules, and tribute pages will appear here automatically once added.'
                : activeTab === 'today'
                ? 'There are no funeral services or prayer meets listed for today’s date. Switch to “All Obituaries” to browse the complete memorial archive.'
                : 'Try adjusting your search keywords or selecting “All Places” to view all published memorials.'}
            </p>
            {(searchQuery || selectedDistrict !== 'All Places' || activeTab !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedDistrict('All Places');
                  handleSelectTab('all');
                }}
                className="mt-5 px-4 py-2 bg-[#1C1917] text-[#FBF9F5] text-xs font-medium rounded-lg hover:bg-[#332E2A] transition-colors cursor-pointer"
              >
                Show All Obituaries
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-12">
            {/* Featured Obituaries Spotlight (if any are marked featured) */}
            {featuredMemorials.length > 0 && activeTab === 'all' && !searchQuery && (
              <section>
                <div className="flex items-center justify-between pb-3 mb-5 border-b border-[#E5DEC9]">
                  <h2 className="text-xl font-semibold text-[#1C1917] font-serif-editorial">
                    Featured Memorial Announcements
                  </h2>
                  <span className="text-xs text-[#78716C] tabular-nums">
                    {featuredMemorials.length}{' '}
                    {featuredMemorials.length === 1 ? 'Memorial' : 'Memorials'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {featuredMemorials.map((mem) => (
                    <ObituaryEditorialCard
                      key={`feat_${mem.id}`}
                      memorial={mem}
                      layout="featured"
                    />
                  ))}
                </div>
              </section>
            )}

            {/* All / Recent Obituaries Grid or List */}
            <section>
              <div className="flex items-center justify-between pb-3 mb-6 border-b border-[#E5DEC9]">
                <h2 className="text-xl font-semibold text-[#1C1917] font-serif-editorial">
                  {activeTab === 'today'
                    ? 'Today’s Funeral Services & Prayer Meets'
                    : 'Recent Obituaries & Memorials'}
                </h2>
                <span className="text-xs text-[#78716C] tabular-nums">
                  Showing {filteredMemorials.length}{' '}
                  {filteredMemorials.length === 1 ? 'Obituary' : 'Obituaries'}
                </span>
              </div>

              {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredMemorials.map((mem) => (
                    <ObituaryEditorialCard
                      key={mem.id}
                      memorial={mem}
                      layout="grid"
                    />
                  ))}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredMemorials.map((mem) => (
                    <ObituaryEditorialCard
                      key={mem.id}
                      memorial={mem}
                      layout="list"
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </PublicLayout>
  );
};

interface ObituaryCardProps {
  memorial: Memorial;
  layout: 'grid' | 'list' | 'featured';
}

const ObituaryEditorialCard: React.FC<ObituaryCardProps> = ({
  memorial,
  layout,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const birthYear = formatYearOnly(memorial.birthDate);
  const passingYear = formatYearOnly(memorial.passingDate);
  const lifespanYears =
    birthYear && passingYear
      ? `${birthYear} – ${passingYear}`
      : formatReadableDate(memorial.passingDate) || 'In Loving Memory';

  const initials = (memorial.fullName || 'M')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  if (layout === 'list' || layout === 'featured') {
    return (
      <article className="bg-white border border-[#E5DEC9] rounded-xl p-5 sm:p-6 hover:border-[#B89758] transition-colors flex flex-col sm:flex-row items-center sm:items-stretch gap-5">
        {/* Framed Portrait */}
        <Link
          to={`/memorial/${memorial.slug}`}
          className="w-28 h-28 sm:w-32 sm:h-36 rounded-lg overflow-hidden border border-[#D8C39A] bg-[#F4EFE4] shrink-0 flex items-center justify-center relative"
        >
          {memorial.photoUrl && !imgFailed ? (
            <img
              src={memorial.photoUrl}
              alt={memorial.fullName}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-3xl font-serif-editorial font-semibold text-[#8C6D32]">
              {initials}
            </span>
          )}
        </Link>

        {/* Details */}
        <div className="flex-1 flex flex-col justify-between text-center sm:text-left min-w-0">
          <div>
            {/* Unboxed Metadata Row */}
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs text-[#78716C] tabular-nums">
              <span>{lifespanYears}</span>
              {memorial.age && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Age {memorial.age}</span>
                </>
              )}
              {memorial.isPrivate && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-[#8C6D32]">
                    <Lock className="w-3 h-3" />
                    Invitation-Only
                  </span>
                </>
              )}
            </div>

            <h3 className="text-2xl font-semibold text-[#1C1917] font-serif-editorial mt-1">
              <Link
                to={`/memorial/${memorial.slug}`}
                className="hover:text-[#8C6D32] transition-colors"
              >
                {memorial.fullName}
              </Link>
            </h3>

            {(memorial.place || memorial.parishOrCommunity) && (
              <div className="flex items-center justify-center sm:justify-start gap-1.5 text-xs text-[#57534E] mt-1">
                <MapPin className="w-3.5 h-3.5 text-[#8C6D32] shrink-0" />
                <span className="truncate">
                  {[memorial.place, memorial.parishOrCommunity]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </div>
            )}

            {(memorial.funeralDate || memorial.funeralVenue) && !memorial.isPrivate && (
              <div className="mt-2.5 text-xs text-[#44403C] flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#8C6D32] shrink-0" />
                <span>
                  Funeral:{' '}
                  {formatReadableDate(memorial.funeralDate) || 'Schedule Announced'}
                  {memorial.funeralTime ? ` at ${memorial.funeralTime}` : ''}
                  {memorial.funeralVenue ? ` · ${memorial.funeralVenue}` : ''}
                </span>
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-[#F2ECE1] flex items-center justify-between gap-4">
            <div className="inline-flex items-center gap-1.5 text-xs text-[#57534E] tabular-nums">
              <Flame className="w-3.5 h-3.5 text-[#D97706]" />
              <span>
                {memorial.candleCount || 0}{' '}
                {memorial.candleCount === 1 ? 'Candle' : 'Candles'}
              </span>
            </div>

            <Link
              to={`/memorial/${memorial.slug}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#1C1917] text-[#FBF9F5] text-xs font-medium rounded-lg hover:bg-[#332E2A] transition-colors whitespace-nowrap shrink-0"
            >
              View Memorial
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  // Default Grid Card
  return (
    <article className="bg-white border border-[#E5DEC9] rounded-xl p-6 hover:border-[#B89758] transition-colors flex flex-col justify-between">
      <div>
        {/* Portrait + Lifespan Header */}
        <div className="flex items-center gap-4">
          <Link
            to={`/memorial/${memorial.slug}`}
            className="w-20 h-20 rounded-full overflow-hidden border-2 border-[#D8C39A] bg-[#F4EFE4] shrink-0 flex items-center justify-center"
          >
            {memorial.photoUrl && !imgFailed ? (
              <img
                src={memorial.photoUrl}
                alt={memorial.fullName}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-2xl font-serif-editorial font-semibold text-[#8C6D32]">
                {initials}
              </span>
            )}
          </Link>

          <div className="min-w-0 flex-1">
            {/* Unboxed Metadata */}
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#78716C] tabular-nums">
              <span>{lifespanYears}</span>
              {memorial.age && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Age {memorial.age}</span>
                </>
              )}
            </div>

            <h3 className="text-xl font-semibold text-[#1C1917] font-serif-editorial mt-0.5 truncate">
              <Link
                to={`/memorial/${memorial.slug}`}
                className="hover:text-[#8C6D32] transition-colors"
              >
                {memorial.fullName}
              </Link>
            </h3>

            {memorial.place && (
              <p className="text-xs text-[#57534E] mt-0.5 truncate">
                {[memorial.place, memorial.parishOrCommunity]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>
        </div>

        {/* Funeral Service Details */}
        <div className="mt-4 pt-3.5 border-t border-[#F2ECE1] text-xs text-[#44403C] space-y-1.5">
          {memorial.isPrivate ? (
            <div className="flex items-center gap-1.5 text-[#8C6D32]">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Private Family Memorial (Invitation Code Required)</span>
            </div>
          ) : memorial.funeralDate || memorial.funeralVenue ? (
            <>
              {memorial.funeralDate && (
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-[#8C6D32] shrink-0" />
                  <span className="truncate">
                    Funeral: {formatReadableDate(memorial.funeralDate)}
                    {memorial.funeralTime ? ` at ${memorial.funeralTime}` : ''}
                  </span>
                </div>
              )}
              {memorial.funeralVenue && (
                <div className="flex items-center gap-2 text-[#57534E]">
                  <MapPin className="w-3.5 h-3.5 text-[#8C6D32] shrink-0" />
                  <span className="truncate">{memorial.funeralVenue}</span>
                </div>
              )}
            </>
          ) : (
            <p className="italic font-serif-editorial text-sm text-[#78716C]">
              “Forever remembered in our prayers and hearts.”
            </p>
          )}
        </div>
      </div>

      {/* Footer: Candle Count + View Memorial Button */}
      <div className="mt-5 pt-3.5 border-t border-[#F2ECE1] flex items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1.5 text-xs text-[#57534E] tabular-nums">
          <Flame className="w-3.5 h-3.5 text-[#D97706]" />
          <span>
            {memorial.candleCount || 0}{' '}
            {memorial.candleCount === 1 ? 'Candle' : 'Candles'}
          </span>
        </div>

        <Link
          to={`/memorial/${memorial.slug}`}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1C1917] text-[#FBF9F5] text-xs font-medium rounded-lg hover:bg-[#332E2A] transition-colors whitespace-nowrap shrink-0"
        >
          View Memorial
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
};
