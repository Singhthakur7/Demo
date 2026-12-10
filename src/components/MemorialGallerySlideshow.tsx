import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  X,
  ChevronLeft,
  ChevronRight,
  Volume2,
  VolumeX,
  Image as ImageIcon,
} from 'lucide-react';
import { type GalleryPhoto } from '../types/memorial';

interface MemorialGallerySlideshowProps {
  fullName: string;
  primaryPhotoUrl?: string;
  photos?: Record<string, GalleryPhoto>;
}

/**
 * Gentle, respectful Web Audio API ambient harmonic chord generator
 * for the memorial slideshow background music toggle (no external MP3 dependencies).
 */
class GentleAmbientMusicPlayer {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private intervalId: number | null = null;

  public start() {
    if (this.isPlaying) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.isPlaying = true;

    const chords = [
      [261.63, 329.63, 392.0, 523.25], // C major peaceful chord
      [220.0, 261.63, 329.63, 440.0],  // A minor gentle chord
      [174.61, 220.0, 261.63, 349.23], // F major warm chord
      [196.0, 246.94, 293.66, 392.0],  // G major serene chord
    ];
    let chordIndex = 0;

    const playChord = () => {
      if (!this.ctx || !this.isPlaying) return;
      const now = this.ctx.currentTime;
      const notes = chords[chordIndex % chords.length];
      chordIndex++;

      notes.forEach((freq) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.022, now + 1.4);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.4);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 4.5);
      });
    };

    playChord();
    this.intervalId = window.setInterval(playChord, 4200);
  }

  public stop() {
    this.isPlaying = false;
    if (this.intervalId !== null) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const MemorialGallerySlideshow: React.FC<MemorialGallerySlideshowProps> = ({
  fullName,
  primaryPhotoUrl,
  photos,
}) => {
  const rawList = Object.values(photos || {}).sort(
    (a, b) => (a.createdAt || 0) - (b.createdAt || 0)
  );

  const allPhotos: GalleryPhoto[] = [...rawList];
  if (primaryPhotoUrl && allPhotos.length === 0) {
    allPhotos.push({
      id: 'primary_portrait',
      url: primaryPhotoUrl,
      caption: `In Loving Memory of ${fullName}`,
      albumName: 'Portraits',
      createdAt: 0,
    });
  }

  const albums = Array.from(
    new Set(['All Photos', ...allPhotos.map((p) => p.albumName || 'Cherished Memories')])
  );

  const [selectedAlbum, setSelectedAlbum] = useState('All Photos');
  const [slideshowOpen, setSlideshowOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(false);
  const musicPlayerRef = useRef<GentleAmbientMusicPlayer | null>(null);

  const filteredPhotos =
    selectedAlbum === 'All Photos'
      ? allPhotos
      : allPhotos.filter((p) => (p.albumName || 'Cherished Memories') === selectedAlbum);

  useEffect(() => {
    if (!slideshowOpen || !isAutoPlaying || filteredPhotos.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % filteredPhotos.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [slideshowOpen, isAutoPlaying, filteredPhotos.length]);

  useEffect(() => {
    if (slideshowOpen && musicEnabled) {
      if (!musicPlayerRef.current) {
        musicPlayerRef.current = new GentleAmbientMusicPlayer();
      }
      musicPlayerRef.current.start();
    } else {
      musicPlayerRef.current?.stop();
    }
    return () => {
      musicPlayerRef.current?.stop();
    };
  }, [slideshowOpen, musicEnabled]);

  if (allPhotos.length === 0) {
    return null;
  }

  const currentSlide = filteredPhotos[activeIndex] || filteredPhotos[0];

  const openSlideshowAt = (idx: number) => {
    setActiveIndex(idx);
    setIsAutoPlaying(true);
    setSlideshowOpen(true);
  };

  return (
    <section className="pt-8 border-t border-[#E5DEC9]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="text-xs uppercase tracking-widest text-[#8C6D32] font-medium">
            Life in Photographs
          </div>
          <h2 className="text-2xl font-semibold text-[#1C1917] font-serif-editorial mt-1">
            Photo Albums & Memorial Slideshow
          </h2>
        </div>

        <button
          type="button"
          onClick={() => openSlideshowAt(0)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#1C1917] text-[#FBF9F5] text-xs font-medium rounded-lg hover:bg-[#332E2A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Play className="w-3.5 h-3.5" />
          Play Memorial Slideshow
        </button>
      </div>

      {/* Album Filter Tabs */}
      {albums.length > 2 && (
        <div className="flex flex-wrap items-center gap-1.5 mb-5">
          {albums.map((album) => (
            <button
              key={album}
              type="button"
              onClick={() => {
                setSelectedAlbum(album);
                setActiveIndex(0);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                selectedAlbum === album
                  ? 'bg-[#1C1917] text-[#FBF9F5]'
                  : 'bg-[#F3EFE6] text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {album}
            </button>
          ))}
        </div>
      )}

      {/* Photo Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {filteredPhotos.map((photo, index) => (
          <figure
            key={photo.id}
            onClick={() => openSlideshowAt(index)}
            className="group cursor-pointer bg-white border border-[#E5DEC9] rounded-lg overflow-hidden transition-colors hover:border-[#B89758]"
          >
            <div className="aspect-4/3 bg-[#F3EFE6] overflow-hidden relative flex items-center justify-center">
              <img
                src={photo.url}
                alt={photo.caption || fullName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
              <ImageIcon className="w-8 h-8 text-[#C7BFA8] absolute -z-10" />
            </div>
            {(photo.caption || photo.albumName) && (
              <figcaption className="p-3">
                {photo.caption && (
                  <p className="text-xs text-[#1C1917] font-serif-editorial italic line-clamp-2">
                    {photo.caption}
                  </p>
                )}
                {photo.albumName && (
                  <p className="text-[11px] text-[#78716C] mt-1">
                    {photo.albumName}
                  </p>
                )}
              </figcaption>
            )}
          </figure>
        ))}
      </div>

      {/* Built-in Memorial Slideshow Modal */}
      {slideshowOpen && currentSlide && (
        <div
          className="fixed inset-0 z-50 bg-[#141312]/95 flex flex-col justify-between p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`Memorial Slideshow for ${fullName}`}
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-4 text-[#F7F4EE]">
            <div>
              <div className="text-xs uppercase tracking-widest text-[#C5A365]">
                In Loving Memory Of
              </div>
              <div className="text-lg sm:text-xl font-serif-editorial font-semibold">
                {fullName}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMusicEnabled((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  musicEnabled
                    ? 'bg-[#8C6D32] text-white border-[#8C6D32]'
                    : 'bg-white/10 text-[#E7E2D8] border-white/15 hover:bg-white/20'
                }`}
              >
                {musicEnabled ? (
                  <>
                    <Volume2 className="w-4 h-4" />
                    Instrumental Music: On
                  </>
                ) : (
                  <>
                    <VolumeX className="w-4 h-4" />
                    Instrumental Music: Off
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsAutoPlaying((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white/10 text-[#E7E2D8] border border-white/15 hover:bg-white/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isAutoPlaying ? (
                  <>
                    <Pause className="w-4 h-4" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    Play
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setSlideshowOpen(false);
                  setMusicEnabled(false);
                }}
                className="p-2 rounded-lg bg-white/10 text-[#E7E2D8] hover:bg-white/20 transition-colors cursor-pointer"
                aria-label="Close Slideshow"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Center Crossfade Image Stage */}
          <div className="relative flex-1 flex items-center justify-center my-4 overflow-hidden">
            {filteredPhotos.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setActiveIndex(
                    (prev) => (prev - 1 + filteredPhotos.length) % filteredPhotos.length
                  )
                }
                className="absolute left-2 sm:left-6 z-10 p-2.5 rounded-full bg-black/50 text-white hover:bg-black/75 transition-colors cursor-pointer"
                aria-label="Previous Photograph"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <div className="max-w-4xl max-h-[68vh] w-full h-full flex flex-col items-center justify-center px-10">
              <img
                key={currentSlide.id}
                src={currentSlide.url}
                alt={currentSlide.caption || fullName}
                referrerPolicy="no-referrer"
                className="max-h-[58vh] max-w-full object-contain rounded-lg border border-[#C5A365]/40 shadow-2xl transition-opacity duration-700"
              />
              {currentSlide.caption && (
                <p className="mt-4 text-center text-base sm:text-lg font-serif-editorial italic text-[#F7F4EE] max-w-2xl">
                  “{currentSlide.caption}”
                </p>
              )}
            </div>

            {filteredPhotos.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => (prev + 1) % filteredPhotos.length)
                }
                className="absolute right-2 sm:right-6 z-10 p-2.5 rounded-full bg-black/50 text-white hover:bg-black/75 transition-colors cursor-pointer"
                aria-label="Next Photograph"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>

          {/* Bottom Progress & Thumbnails */}
          <div className="flex items-center justify-between text-xs text-[#A8A096]">
            <span className="tabular-nums">
              Photograph {activeIndex + 1} of {filteredPhotos.length}
            </span>
            <span>{currentSlide.albumName || 'Cherished Memories'}</span>
          </div>
        </div>
      )}
    </section>
  );
};
