import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Download, Share2, Check, Sparkles } from 'lucide-react';
import {
  type PosterTheme,
  POSTER_HEADER_PRESETS,
} from '../types/memorial';
import {
  formatReadableDate,
  buildWhatsAppShareText,
} from '../utils/formatters';

export interface MemorialPosterProps {
  fullName: string;
  photoUrl?: string;
  birthDate?: string;
  passingDate?: string;
  age?: string;
  place?: string;
  parishOrCommunity?: string;
  funeralDate?: string;
  funeralTime?: string;
  funeralVenue?: string;
  headerTitle: string;
  theme: PosterTheme;
  portalName: string;
  memorialUrl?: string;
  onChangeHeaderTitle?: (newTitle: string) => void;
  onChangeTheme?: (newTheme: PosterTheme) => void;
  compactControls?: boolean;
}

interface ThemePalette {
  bgPrimary: string;
  bgSecondary: string;
  outerBorder: string;
  innerBorder: string;
  accentGold: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  boxBg: string;
  boxBorder: string;
}

const THEME_PALETTES: Record<PosterTheme, ThemePalette> = {
  'classic-ivory': {
    bgPrimary: '#FBF8F1',
    bgSecondary: '#F4EFE4',
    outerBorder: '#B89758',
    innerBorder: '#D8C39A',
    accentGold: '#9E7B3B',
    textPrimary: '#1C1917',
    textSecondary: '#44403C',
    textMuted: '#78716C',
    boxBg: '#F3ECE0',
    boxBorder: '#D5C29A',
  },
  'serene-floral': {
    bgPrimary: '#FFFFFF',
    bgSecondary: '#F4F7F4',
    outerBorder: '#6B7F6E',
    innerBorder: '#B9C7BA',
    accentGold: '#4F6352',
    textPrimary: '#18221A',
    textSecondary: '#3B493E',
    textMuted: '#68776B',
    boxBg: '#F2F6F2',
    boxBorder: '#C5D3C6',
  },
  'dark-tribute': {
    bgPrimary: '#161514',
    bgSecondary: '#211F1C',
    outerBorder: '#C5A365',
    innerBorder: '#6E5A38',
    accentGold: '#D9B87A',
    textPrimary: '#F7F4EE',
    textSecondary: '#D6CFC2',
    textMuted: '#9E9587',
    boxBg: '#221F1B',
    boxBorder: '#57472D',
  },
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';

  for (const word of words) {
    const testLine = currentLine ? `${currentLine} ${word}` : word;
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = word;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) {
    lines.push(currentLine);
  }
  return lines;
}

function drawCornerOrnament(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scaleX: number,
  scaleY: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scaleX, scaleY);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;

  ctx.beginPath();
  ctx.moveTo(0, 36);
  ctx.lineTo(0, 0);
  ctx.lineTo(36, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(12, 12, 5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawBotanicalSprig(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  color: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.8;

  // Horizontal stem flourish
  ctx.beginPath();
  ctx.moveTo(-110, 0);
  ctx.lineTo(-22, 0);
  ctx.moveTo(22, 0);
  ctx.lineTo(110, 0);
  ctx.stroke();

  // Center diamond / candle flame motif
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.quadraticCurveTo(8, -2, 0, 10);
  ctx.quadraticCurveTo(-8, -2, 0, -12);
  ctx.fill();

  // Left and right small leaves
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(dir * 45, -5, 9, 4, dir * -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(dir * 70, 5, 9, 4, dir * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export const MemorialPosterGenerator: React.FC<MemorialPosterProps> = ({
  fullName,
  photoUrl,
  birthDate,
  passingDate,
  age,
  place,
  parishOrCommunity,
  funeralDate,
  funeralTime,
  funeralVenue,
  headerTitle,
  theme,
  portalName,
  memorialUrl,
  onChangeHeaderTitle,
  onChangeTheme,
  compactControls = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [activeTheme, setActiveTheme] = useState<PosterTheme>(theme || 'classic-ivory');
  const [activeHeader, setActiveHeader] = useState<string>(
    headerTitle || 'In Loving Memory Of'
  );
  const [loadedImage, setLoadedImage] = useState<HTMLImageElement | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);

  useEffect(() => {
    if (theme) setActiveTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (headerTitle) setActiveHeader(headerTitle);
  }, [headerTitle]);

  useEffect(() => {
    if (!photoUrl) {
      setLoadedImage(null);
      return;
    }
    let isCancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!isCancelled) setLoadedImage(img);
    };
    img.onerror = () => {
      if (!isCancelled) setLoadedImage(null);
    };
    img.src = photoUrl;
    return () => {
      isCancelled = true;
    };
  }, [photoUrl]);

  const handleThemeSelect = (newTheme: PosterTheme) => {
    setActiveTheme(newTheme);
    onChangeTheme?.(newTheme);
  };

  const handleHeaderSelect = (newHeader: string) => {
    setActiveHeader(newHeader);
    onChangeHeaderTitle?.(newHeader);
  };

  const renderPosterCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1350;
    canvas.width = W;
    canvas.height = H;

    const palette = THEME_PALETTES[activeTheme] || THEME_PALETTES['classic-ivory'];

    // 1. Background Fill & Subtle Radial Gradient
    const grad = ctx.createRadialGradient(W / 2, H * 0.38, 80, W / 2, H / 2, W * 0.85);
    grad.addColorStop(0, palette.bgPrimary);
    grad.addColorStop(1, palette.bgSecondary);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // 2. Outer & Inner Archival Frame Borders
    const m1 = 44;
    const m2 = 60;
    ctx.strokeStyle = palette.outerBorder;
    ctx.lineWidth = 3;
    ctx.strokeRect(m1, m1, W - m1 * 2, H - m1 * 2);

    ctx.strokeStyle = palette.innerBorder;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(m2, m2, W - m2 * 2, H - m2 * 2);

    // Corner Ornaments
    drawCornerOrnament(ctx, m1 + 10, m1 + 10, 1, 1, palette.outerBorder);
    drawCornerOrnament(ctx, W - m1 - 10, m1 + 10, -1, 1, palette.outerBorder);
    drawCornerOrnament(ctx, m1 + 10, H - m1 - 10, 1, -1, palette.outerBorder);
    drawCornerOrnament(ctx, W - m1 - 10, H - m1 - 10, -1, -1, palette.outerBorder);

    // 3. Top Candle / Botanical Motif
    drawBotanicalSprig(ctx, W / 2, 118, palette.accentGold);

    // 4. Configurable Multi-Language Header Title
    ctx.fillStyle = palette.accentGold;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font =
      '600 40px "Cormorant Garamond", "Noto Serif Malayalam", "Noto Serif Devanagari", Georgia, serif';
    const displayHeader = (activeHeader || 'In Loving Memory Of').trim();
    ctx.fillText(displayHeader, W / 2, 178);

    // 5. Circular Framed Portrait Photo
    const photoCx = W / 2;
    const photoCy = 415;
    const radius = 176;

    // Outer decorative halo ring
    ctx.save();
    ctx.beginPath();
    ctx.arc(photoCx, photoCy, radius + 14, 0, Math.PI * 2);
    ctx.strokeStyle = palette.outerBorder;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(photoCx, photoCy, radius + 6, 0, Math.PI * 2);
    ctx.fillStyle = palette.bgPrimary;
    ctx.fill();
    ctx.strokeStyle = palette.innerBorder;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();

    // Portrait Clip & Image Drawing (object-cover behavior)
    ctx.save();
    ctx.beginPath();
    ctx.arc(photoCx, photoCy, radius, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    if (loadedImage && loadedImage.width > 0 && loadedImage.height > 0) {
      const imgW = loadedImage.width;
      const imgH = loadedImage.height;
      const diameter = radius * 2;
      const scale = Math.max(diameter / imgW, diameter / imgH);
      const drawW = imgW * scale;
      const drawH = imgH * scale;
      const dx = photoCx - drawW / 2;
      const dy = photoCy - drawH / 2;
      ctx.drawImage(loadedImage, dx, dy, drawW, drawH);
    } else {
      // Dignified fallback portrait silhouette with initials
      ctx.fillStyle = palette.boxBg;
      ctx.fillRect(photoCx - radius, photoCy - radius, radius * 2, radius * 2);
      ctx.fillStyle = palette.accentGold;
      ctx.font = '600 84px "Cormorant Garamond", Georgia, serif';
      const initials = (fullName || 'M')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || '')
        .join('');
      ctx.fillText(initials || 'M', photoCx, photoCy + 6);
    }
    ctx.restore();

    // 6. Full Name
    const displayName = (fullName || 'Honored Name').trim();
    ctx.fillStyle = palette.textPrimary;
    let nameFontSize = 62;
    if (displayName.length > 26) nameFontSize = 52;
    if (displayName.length > 36) nameFontSize = 44;
    ctx.font = `700 ${nameFontSize}px "Cormorant Garamond", "Noto Serif Malayalam", "Noto Serif Devanagari", Georgia, serif`;

    const nameLines = wrapCanvasText(ctx, displayName, W - 200).slice(0, 2);
    let currentY = 665;
    for (const line of nameLines) {
      ctx.fillText(line, W / 2, currentY);
      currentY += nameFontSize + 10;
    }

    // 7. Birth & Passing Dates + Age
    const bFormatted = formatReadableDate(birthDate);
    const pFormatted = formatReadableDate(passingDate);
    let lifespanText = '';
    if (bFormatted && pFormatted) {
      lifespanText = `${bFormatted}  —  ${pFormatted}`;
    } else if (pFormatted) {
      lifespanText = `Passed Away: ${pFormatted}`;
    } else if (bFormatted) {
      lifespanText = `Born: ${bFormatted}`;
    } else {
      lifespanText = 'Forever Remembered';
    }
    if (age) {
      lifespanText += `   ·   Age ${age}`;
    }

    currentY += 8;
    ctx.fillStyle = palette.textSecondary;
    ctx.font = '500 28px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(lifespanText, W / 2, currentY);

    // 8. Hometown & Parish / Place
    const locationParts = [place, parishOrCommunity].filter(Boolean);
    if (locationParts.length > 0) {
      currentY += 44;
      ctx.fillStyle = palette.accentGold;
      ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
      const locLine = wrapCanvasText(ctx, locationParts.join('  ·  '), W - 220)[0];
      ctx.fillText(locLine, W / 2, currentY);
    }

    // 9. Divider Flourish
    currentY += 46;
    drawBotanicalSprig(ctx, W / 2, currentY, palette.innerBorder);

    // 10. Structured Funeral Service / Prayer Meet Box
    const hasFuneralInfo = Boolean(funeralDate || funeralTime || funeralVenue);
    const boxY = Math.max(currentY + 42, 875);
    const boxW = W - 220;
    const boxX = (W - boxW) / 2;
    const boxH = 240;

    ctx.save();
    ctx.fillStyle = palette.boxBg;
    ctx.strokeStyle = palette.boxBorder;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.roundRect(boxX, boxY, boxW, boxH, 12);
    ctx.fill();
    ctx.stroke();

    if (hasFuneralInfo) {
      ctx.fillStyle = palette.accentGold;
      ctx.font = '600 21px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('FUNERAL SERVICE & LAST RITES', W / 2, boxY + 44);

      const fDateStr = formatReadableDate(funeralDate);
      const dateAndTime = [fDateStr, funeralTime].filter(Boolean).join('  at  ');
      ctx.fillStyle = palette.textPrimary;
      ctx.font = '600 30px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(dateAndTime || 'Schedule Announced Soon', W / 2, boxY + 94);

      if (funeralVenue) {
        ctx.fillStyle = palette.textSecondary;
        ctx.font = '400 24px "Plus Jakarta Sans", sans-serif';
        const venueLines = wrapCanvasText(ctx, funeralVenue, boxW - 80).slice(0, 2);
        let venueY = boxY + 144;
        for (const vLine of venueLines) {
          ctx.fillText(vLine, W / 2, venueY);
          venueY += 34;
        }
      }
    } else {
      ctx.fillStyle = palette.textPrimary;
      ctx.font = 'italic 32px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(
        '“Those we love don’t go away, they walk beside us every day.”',
        W / 2,
        boxY + 100
      );
      ctx.fillStyle = palette.textMuted;
      ctx.font = '400 23px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(
        'Forever cherished in our hearts and prayers.',
        W / 2,
        boxY + 152
      );
    }
    ctx.restore();

    // 11. Footer Remembrance Quote & Portal Name Watermark
    ctx.fillStyle = palette.textMuted;
    ctx.font = 'italic 25px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(
      '“May their soul rest in eternal peace and light.”',
      W / 2,
      H - 135
    );

    ctx.fillStyle = palette.accentGold;
    ctx.font = '600 20px "Plus Jakarta Sans", sans-serif';
    const watermark = `${(portalName || 'Eternal Remembrance').toUpperCase()}   ·   ONLINE MEMORIAL PORTAL`;
    ctx.fillText(watermark, W / 2, H - 86);
  }, [
    activeTheme,
    activeHeader,
    loadedImage,
    fullName,
    birthDate,
    passingDate,
    age,
    place,
    parishOrCommunity,
    funeralDate,
    funeralTime,
    funeralVenue,
    portalName,
  ]);

  useEffect(() => {
    renderPosterCanvas();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        renderPosterCanvas();
      });
    }
  }, [renderPosterCanvas]);

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderPosterCanvas();
    const dataUrl = canvas.toDataURL('image/png', 1.0);
    const cleanName = (fullName || 'memorial')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const link = document.createElement('a');
    link.download = `${cleanName || 'memorial'}-tribute-poster.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const shareUrl = memorialUrl || window.location.href;

  const handleShareWhatsApp = async () => {
    const text = buildWhatsAppShareText({
      fullName: fullName || 'Honored Memorial',
      birthDate,
      passingDate,
      age,
      place,
      funeralDate,
      funeralTime,
      funeralVenue,
      url: shareUrl,
      headerTitle: activeHeader,
    });

    const canvas = canvasRef.current;
    if (canvas && navigator.canShare) {
      try {
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/png')
        );
        if (blob) {
          const file = new File([blob], 'memorial-poster.png', {
            type: 'image/png',
          });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: `${activeHeader} ${fullName}`,
              text,
              files: [file],
            });
            return;
          }
        }
      } catch {
        // Fall back to WhatsApp web URL
      }
    }

    const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handleShareFacebook = () => {
    const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
      shareUrl
    )}&quote=${encodeURIComponent(`${activeHeader} ${fullName}`)}`;
    window.open(fbUrl, '_blank', 'noopener,noreferrer');
  };

  const handleCopyDirectLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="bg-[#F6F2EA] border border-[#E5DEC9] rounded-xl p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-5 border-b border-[#E5DEC9]">
        <div>
          <h3 className="text-xl font-semibold text-[#1C1917] font-serif-editorial">
            “In Loving Memory” Tribute Poster
          </h3>
          <p className="text-xs text-[#78716C] mt-0.5">
            High-resolution memorial card (1080 × 1350 PNG) ready for print and social sharing
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadPng}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#1C1917] text-[#FBF9F5] text-xs font-medium rounded-lg hover:bg-[#332E2A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          Download Poster (PNG)
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live Canvas Preview */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div className="w-full max-w-[380px] rounded-lg overflow-hidden shadow-md border border-[#D8C39A] bg-[#FBF8F1]">
            <canvas
              ref={canvasRef}
              className="w-full h-auto block"
              aria-label={`Memorial Poster for ${fullName || 'Honored Deceased'}`}
            />
          </div>
        </div>

        {/* Customization & Social Share Controls */}
        <div className="lg:col-span-5 space-y-5">
          {/* Theme Style Selector */}
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-2">
              Poster Theme Style
            </label>
            <div className="grid grid-cols-1 gap-2">
              {(
                [
                  {
                    id: 'classic-ivory',
                    label: 'Classic Ivory & Gold',
                    desc: 'Warm archival paper with burnished gold framing',
                    swatch: 'bg-[#FBF8F1] border-[#B89758]',
                  },
                  {
                    id: 'serene-floral',
                    label: 'Serene White & Floral',
                    desc: 'Gallery white with calm sage botanical borders',
                    swatch: 'bg-white border-[#6B7F6E]',
                  },
                  {
                    id: 'dark-tribute',
                    label: 'Dark Tribute',
                    desc: 'Dignified charcoal canvas with champagne gold',
                    swatch: 'bg-[#161514] border-[#C5A365]',
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleThemeSelect(item.id)}
                  className={`flex items-center gap-3 p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    activeTheme === item.id
                      ? 'bg-white border-[#9E7B3B] shadow-xs'
                      : 'bg-[#FBF9F5]/70 border-[#E5DEC9] hover:bg-white'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full border-2 shrink-0 ${item.swatch}`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#1C1917]">
                      {item.label}
                    </div>
                    {!compactControls && (
                      <div className="text-[11px] text-[#78716C] truncate">
                        {item.desc}
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Multi-language Header Preset & Custom Input */}
          <div>
            <label className="block text-xs font-medium text-[#57534E] mb-2">
              Header Title (Multi-Language Presets or Custom)
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2.5">
              {POSTER_HEADER_PRESETS.map((preset) => (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => handleHeaderSelect(preset.value)}
                  className={`px-2.5 py-1.5 text-xs rounded-md border transition-colors cursor-pointer ${
                    activeHeader === preset.value
                      ? 'bg-[#1C1917] text-[#FBF9F5] border-[#1C1917]'
                      : 'bg-white text-[#44403C] border-[#D6CEBE] hover:border-[#9E7B3B]'
                  }`}
                >
                  {preset.value}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={activeHeader}
              onChange={(e) => handleHeaderSelect(e.target.value)}
              placeholder="Enter custom header text..."
              className="w-full px-3 py-2 text-xs bg-white border border-[#D6CEBE] rounded-lg text-[#1C1917] focus:outline-none focus:border-[#9E7B3B]"
            />
          </div>

          {/* Action Buttons: Download & Share */}
          <div className="pt-2 border-t border-[#E5DEC9] space-y-2.5">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#8C6D32] text-white text-xs font-medium rounded-lg hover:bg-[#765B28] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download High-Res Poster (PNG)
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleShareWhatsApp}
                className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-[#D6CEBE] text-[#1C1917] text-xs font-medium rounded-lg hover:bg-[#FBF9F5] transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 text-[#15803D]" />
                WhatsApp
              </button>
              <button
                type="button"
                onClick={handleShareFacebook}
                className="flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-[#D6CEBE] text-[#1C1917] text-xs font-medium rounded-lg hover:bg-[#FBF9F5] transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
                Facebook
              </button>
            </div>

            <button
              type="button"
              onClick={handleCopyDirectLink}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 bg-white border border-[#D6CEBE] text-[#44403C] text-xs font-medium rounded-lg hover:bg-[#FBF9F5] transition-colors cursor-pointer"
            >
              {copiedNotice ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#15803D]" />
                  Direct Memorial Link Copied
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-[#8C6D32]" />
                  Copy Direct Memorial Link
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
