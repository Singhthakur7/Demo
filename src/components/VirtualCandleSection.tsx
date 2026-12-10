import React, { useState, useEffect } from 'react';
import { Flame, Share2, Check } from 'lucide-react';
import { type CandleEntry } from '../types/memorial';
import { lightCandleForMemorial } from '../services/memorialService';

interface VirtualCandleSectionProps {
  memorialId: string;
  fullName: string;
  candleCount: number;
  candles?: Record<string, CandleEntry>;
  candlesEnabled: boolean;
  shareUrl: string;
}

export const VirtualCandleSection: React.FC<VirtualCandleSectionProps> = ({
  memorialId,
  fullName,
  candleCount,
  candles,
  candlesEnabled,
  shareUrl,
}) => {
  const storageKey = `er_candle_lit_${memorialId}`;
  const [hasLit, setHasLit] = useState(false);
  const [visitorName, setVisitorName] = useState('');
  const [visitorCity, setVisitorCity] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [justShared, setJustShared] = useState(false);

  useEffect(() => {
    try {
      const lit = localStorage.getItem(storageKey);
      setHasLit(Boolean(lit));
    } catch {
      setHasLit(false);
    }
  }, [storageKey]);

  if (!candlesEnabled) {
    return null;
  }

  const candleList = Object.values(candles || {}).sort(
    (a, b) => (b.litAt || 0) - (a.litAt || 0)
  );

  const handleLightCandle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasLit || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await lightCandleForMemorial(memorialId, visitorName, visitorCity);
      try {
        localStorage.setItem(storageKey, String(Date.now()));
      } catch {
        // ignore storage errors
      }
      setHasLit(true);
      setShowForm(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleShareCandle = async () => {
    const message = `I lit a virtual candle in loving memory of ${fullName}. Light a candle or offer your prayers here: ${shareUrl}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `In Loving Memory of ${fullName}`,
          text: message,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback
      }
    }
    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    setJustShared(true);
    setTimeout(() => setJustShared(false), 2500);
  };

  return (
    <section className="bg-[#F6F2EA] border border-[#E5DEC9] rounded-xl p-6 sm:p-8">
      <div className="flex flex-col md:flex-row items-center gap-8">
        {/* Realistic Glowing SVG Candle */}
        <div className="relative flex flex-col items-center justify-center w-36 h-44 shrink-0">
          {/* Warm Ambient Halo */}
          <div
            className={`absolute top-2 w-28 h-28 rounded-full transition-opacity duration-700 pointer-events-none ${
              hasLit || candleCount > 0 ? 'opacity-90' : 'opacity-35'
            }`}
            style={{
              background:
                'radial-gradient(circle, rgba(245,179,66,0.45) 0%, rgba(217,138,43,0.16) 55%, rgba(0,0,0,0) 75%)',
            }}
          />

          <svg
            viewBox="0 0 120 160"
            className="w-28 h-36 overflow-visible"
            aria-hidden="true"
          >
            {/* Outer Flame */}
            <g className="animate-candle-flame">
              <path
                d="M60 14 C48 34, 44 48, 60 58 C76 48, 72 34, 60 14 Z"
                fill="url(#flameOuterGrad)"
              />
              <path
                d="M60 24 C53 37, 51 47, 60 55 C69 47, 67 37, 60 24 Z"
                fill="#FFF7D6"
              />
            </g>

            {/* Candle Wick */}
            <line
              x1="60"
              y1="56"
              x2="60"
              y2="65"
              stroke="#3A2E25"
              strokeWidth="2.2"
              strokeLinecap="round"
            />

            {/* Candle Wax Pillar */}
            <rect
              x="38"
              y="64"
              width="44"
              height="76"
              rx="6"
              fill="url(#candleWaxGrad)"
              stroke="#D8C39A"
              strokeWidth="1.2"
            />
            {/* Soft melted wax rim */}
            <path
              d="M38 68 Q49 74 60 68 T82 68"
              fill="none"
              stroke="#EFE6D5"
              strokeWidth="3"
            />

            {/* Brass Holder Base */}
            <ellipse
              cx="60"
              cy="141"
              rx="34"
              ry="6"
              fill="#B89758"
            />
            <ellipse
              cx="60"
              cy="139"
              rx="26"
              ry="4"
              fill="#D5B87C"
            />

            <defs>
              <linearGradient id="flameOuterGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFE082" />
                <stop offset="60%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#D97706" />
              </linearGradient>
              <linearGradient id="candleWaxGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#F4EFE4" />
                <stop offset="50%" stopColor="#FFFDF9" />
                <stop offset="100%" stopColor="#E6DEC8" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {/* Content & Action */}
        <div className="flex-1 text-center md:text-left">
          <div className="text-xs uppercase tracking-widest text-[#8C6D32] font-medium">
            Eternal Light of Remembrance
          </div>
          <h3 className="text-2xl sm:text-3xl font-semibold text-[#1C1917] font-serif-editorial mt-1">
            Light a Virtual Candle for {fullName}
          </h3>
          <p className="text-sm text-[#57534E] mt-2 max-w-xl leading-relaxed">
            Honor their memory and offer a silent prayer of peace. Each candle adds to the
            collective tribute shared by family, friends, and the community.
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center md:justify-start gap-4">
            <div className="text-sm text-[#44403C]">
              <span className="font-semibold text-lg text-[#1C1917] tabular-nums">
                {candleCount}
              </span>{' '}
              {candleCount === 1 ? 'Candle Lit' : 'Candles Lit'}
            </div>

            {!hasLit && !showForm && (
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#8C6D32] text-white text-xs font-medium rounded-lg hover:bg-[#745926] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Flame className="w-4 h-4" />
                Light a Candle
              </button>
            )}

            {hasLit && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8C6D32]">
                  <Check className="w-4 h-4" />
                  Your candle is glowing in remembrance
                </span>
                <button
                  type="button"
                  onClick={handleShareCandle}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#D6CEBE] text-[#1C1917] text-xs font-medium rounded-lg hover:bg-[#FBF9F5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#8C6D32]" />
                  {justShared ? 'Opened Share' : 'Share Tribute Candle'}
                </button>
              </div>
            )}
          </div>

          {/* Optional Visitor Name & City Input before lighting */}
          {showForm && !hasLit && (
            <form
              onSubmit={handleLightCandle}
              className="mt-4 p-4 bg-white border border-[#E5DEC9] rounded-lg max-w-lg text-left"
            >
              <div className="text-xs font-semibold text-[#1C1917] mb-3">
                Add your name to the candle register (Optional)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                <input
                  type="text"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  placeholder="Your Name (optional)"
                  maxLength={60}
                  className="px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                />
                <input
                  type="text"
                  value={visitorCity}
                  onChange={(e) => setVisitorCity(e.target.value)}
                  placeholder="City / Place (optional)"
                  maxLength={50}
                  className="px-3 py-2 text-xs bg-[#FBF9F5] border border-[#D6CEBE] rounded-md text-[#1C1917] focus:outline-none focus:border-[#8C6D32]"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#8C6D32] text-white text-xs font-medium rounded-md hover:bg-[#745926] transition-colors cursor-pointer"
                >
                  <Flame className="w-3.5 h-3.5" />
                  {isSubmitting ? 'Lighting Candle...' : 'Confirm & Light Candle'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-3 py-2 text-xs text-[#78716C] hover:text-[#1C1917] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* Recent Candle Lighters List */}
      {candleList.length > 0 && (
        <div className="mt-6 pt-5 border-t border-[#E5DEC9]">
          <div className="text-xs font-medium text-[#78716C] mb-2.5">
            Recent Candles Lit in Remembrance
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#44403C]">
            {candleList.slice(0, 10).map((item, idx) => (
              <React.Fragment key={item.id}>
                {idx > 0 && <span aria-hidden="true" className="text-[#C7BFA8]">·</span>}
                <span>
                  <strong className="font-medium text-[#1C1917]">
                    {item.visitorName}
                  </strong>
                  {item.visitorCity ? ` (${item.visitorCity})` : ''}
                </span>
              </React.Fragment>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
