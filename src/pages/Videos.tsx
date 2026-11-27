import React, { useEffect, useRef, useState } from 'react';
import { Clapperboard, Play, RefreshCw, AlertCircle, ExternalLink, ChevronUp, ChevronDown } from 'lucide-react';
import { getVideos } from '../api/endpoints';
import { tapHaptic } from '../utils/haptics';

interface VideoItem {
  id: string;
  title: string;
  channelName: string;
  thumbnailUrl: string;
  embedUrl: string;
  watchUrl: string;
  publishedAt: string;
  isShort: boolean;
}

export default function Videos() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  async function loadVideos() {
    setLoading(true);
    setError(false);
    try {
      const res = await getVideos(1, 20);
      setVideos(res.videos || []);
      setActiveIndex(0);
      setPlayingId(null);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadVideos();
  }, []);

  function handleScroll() {
    const el = containerRef.current;
    if (!el || el.clientHeight === 0) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    if (idx !== activeIndex) {
      setActiveIndex(idx);
      setPlayingId(null);
    }
  }

  function scrollToIndex(idx: number) {
    const el = containerRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(videos.length - 1, idx));
    el.scrollTo({ top: clamped * el.clientHeight, behavior: 'smooth' });
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-[#070512] text-white gap-3">
        <div className="w-9 h-9 border-2 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-white/60 font-medium">Loading English Shorts...</p>
      </div>
    );
  }

  if (error || videos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-[#070512] text-white px-6 text-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/70">
          {error ? <AlertCircle size={26} /> : <Clapperboard size={26} />}
        </div>
        <div className="space-y-1">
          <h2 className="text-base font-bold">{error ? 'Could not load videos' : 'No videos yet'}</h2>
          <p className="text-xs text-white/60 max-w-xs">
            {error
              ? 'Check your connection and try again.'
              : 'English Shorts will appear here shortly.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            tapHaptic();
            loadVideos();
          }}
          className="px-4 py-2.5 rounded-xl bg-[#7C3AED] text-white text-xs font-bold flex items-center gap-2 active:scale-95 transition-transform"
        >
          <RefreshCw size={14} />
          <span>Try again</span>
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-black overflow-hidden">
      {/* Top floating bar */}
      <div className="pointer-events-none absolute top-0 inset-x-0 z-20 flex items-center justify-between px-4 pt-3 pb-6 bg-gradient-to-b from-black/75 via-black/30 to-transparent">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#7C3AED]/90 flex items-center justify-center text-white shadow">
            <Clapperboard size={15} />
          </div>
          <span className="text-sm font-extrabold tracking-tight text-white">English Shorts</span>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <span className="text-[11px] font-semibold text-white/75 bg-black/45 px-2.5 py-1 rounded-full border border-white/10">
            {activeIndex + 1} / {videos.length}
          </span>
          <button
            type="button"
            aria-label="Refresh videos"
            onClick={() => {
              tapHaptic();
              loadVideos();
            }}
            className="w-8 h-8 rounded-full bg-black/45 border border-white/15 text-white/85 flex items-center justify-center active:scale-90 transition-transform"
          >
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {/* Vertical snap-scroll Reels feed */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="h-full w-full overflow-y-auto snap-y snap-mandatory scroll-smooth no-scrollbar"
      >
        {videos.map((video, idx) => {
          const isPlaying = playingId === video.id;
          return (
            <div
              key={video.id}
              className="relative h-full w-full snap-start shrink-0 flex items-center justify-center bg-black"
            >
              {/* Player container (9:16 centered on desktop, full-bleed on mobile) */}
              <div className="relative w-full h-full max-w-[440px] mx-auto flex items-center justify-center bg-black">
                {isPlaying ? (
                  <iframe
                    src={`${video.embedUrl}&autoplay=1`}
                    title={video.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  />
                ) : (
                  <button
                    type="button"
                    aria-label={`Play ${video.title}`}
                    onClick={() => {
                      tapHaptic();
                      setPlayingId(video.id);
                    }}
                    className="relative w-full h-full group focus:outline-none"
                  >
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      loading={idx <= 2 ? 'eager' : 'lazy'}
                      className="w-full h-full object-cover opacity-90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/40" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-16 h-16 rounded-full bg-white/15 backdrop-blur-md border border-white/30 flex items-center justify-center text-white shadow-2xl group-active:scale-90 transition-transform">
                        <Play size={28} fill="currentColor" className="ml-1" />
                      </div>
                    </div>
                  </button>
                )}

                {/* Bottom info overlay (hidden while iframe is playing so YouTube controls stay unobstructed) */}
                {!isPlaying && (
                  <div className="pointer-events-none absolute bottom-4 inset-x-4 z-10 flex items-end justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-md border border-white/15 text-[11px] font-bold text-white">
                        <span>{video.channelName}</span>
                      </div>
                      <h3 className="text-sm font-bold text-white leading-snug line-clamp-2 drop-shadow">
                        {video.title}
                      </h3>
                    </div>

                    <a
                      href={video.watchUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Open on YouTube"
                      onClick={(e) => e.stopPropagation()}
                      className="pointer-events-auto shrink-0 w-9 h-9 rounded-full bg-white/15 backdrop-blur-md border border-white/20 flex items-center justify-center text-white active:scale-90 transition-transform"
                    >
                      <ExternalLink size={15} />
                    </a>
                  </div>
                )}
              </div>

              {/* Up / Down quick navigation buttons on right edge */}
              <div className="absolute right-3 top-1/2 -translate-y-1/2 z-20 hidden sm:flex flex-col gap-2">
                <button
                  type="button"
                  aria-label="Previous video"
                  disabled={idx === 0}
                  onClick={() => scrollToIndex(idx - 1)}
                  className="w-9 h-9 rounded-full bg-black/55 border border-white/15 text-white flex items-center justify-center disabled:opacity-30"
                >
                  <ChevronUp size={18} />
                </button>
                <button
                  type="button"
                  aria-label="Next video"
                  disabled={idx === videos.length - 1}
                  onClick={() => scrollToIndex(idx + 1)}
                  className="w-9 h-9 rounded-full bg-black/55 border border-white/15 text-white flex items-center justify-center disabled:opacity-30"
                >
                  <ChevronDown size={18} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
