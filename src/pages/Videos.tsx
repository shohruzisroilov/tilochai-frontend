import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Clapperboard, Play, RefreshCw, AlertCircle, ChevronUp, ChevronDown, ExternalLink } from 'lucide-react';
import { getVideos } from '../api/endpoints';
import useAppStore from '../store/useAppStore';
import { useTelegramBackButton } from '../hooks/useTelegramBackButton';
import { tapHaptic } from '../utils/haptics';

import { useTr } from '../i18n';
interface VideoItem {
  id: string;
  title: string;
  channelName: string;
  thumbnailUrl: string;
  embedUrl: string;
  watchUrl?: string;
  cefrLabel?: string;
}

interface FeedSnapshot {
  videos: VideoItem[];
  page: number;
  hasMore: boolean;
  seed: string;
  activeIndex: number;
  savedAt: number;
}

const FEED_CACHE_TTL_MS = 10 * 60 * 1000;
const IFRAME_LOAD_TIMEOUT_MS = 10_000;
let cachedFeed: FeedSnapshot | null = null;

function formatCefr(label?: string): string {
  return label ? label.replace(/[–—]/g, '-') : '';
}

function openWatchUrl(url?: string) {
  if (!url) return;
  const wa = window.Telegram?.WebApp as { openLink?: (u: string) => void } | undefined;
  if (typeof wa?.openLink === 'function') {
    wa.openLink(url);
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export default function Videos() {
  const tr = useTr();
  const { navigate, screenParams } = useAppStore();
  useTelegramBackButton(() => navigate(screenParams?.from || 'profile'));

  const freshCache =
    cachedFeed && cachedFeed.videos.length > 0 && Date.now() - cachedFeed.savedAt < FEED_CACHE_TTL_MS
      ? cachedFeed
      : null;

  const [videos, setVideos] = useState<VideoItem[]>(() => freshCache?.videos || []);
  const [page, setPage] = useState(() => freshCache?.page || 1);
  const [hasMore, setHasMore] = useState(() => freshCache?.hasMore || false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loading, setLoading] = useState(() => !freshCache);
  const [error, setError] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [iframeReadyId, setIframeReadyId] = useState<string | null>(null);
  const [iframeTimedOutId, setIframeTimedOutId] = useState<string | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() => freshCache?.activeIndex || 0);
  const containerRef = useRef<HTMLDivElement>(null);
  const seedRef = useRef<string>(freshCache?.seed || Math.random().toString(36).slice(2, 10));
  const restoredScrollRef = useRef(false);

  const loadVideos = useCallback(async (targetPage = 1, append = false) => {
    if (append) setLoadingMore(true);
    else {
      seedRef.current = Math.random().toString(36).slice(2, 10);
      setLoading(true);
      setError(false);
    }

    try {
      const res = await getVideos(targetPage, 15, 'for_you', seedRef.current);
      const list: VideoItem[] = res.videos || [];
      let nextVideos: VideoItem[] = list;
      setVideos((prev) => {
        if (!append) {
          nextVideos = list;
          return list;
        }
        const seen = new Set(prev.map((v) => v.id));
        nextVideos = [...prev, ...list.filter((v) => !seen.has(v.id))];
        return nextVideos;
      });
      setPage(targetPage);
      const more = Boolean(res.hasMore);
      setHasMore(more);

      if (!append) {
        setActiveIndex(0);
        setPlayingId(null);
        setIframeReadyId(null);
        setIframeTimedOutId(null);
        containerRef.current?.scrollTo({ top: 0 });
      }

      cachedFeed = {
        videos: nextVideos,
        page: targetPage,
        hasMore: more,
        seed: seedRef.current,
        activeIndex: append ? (cachedFeed?.activeIndex || 0) : 0,
        savedAt: Date.now(),
      };
    } catch {
      if (!append) setError(true);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    if (!freshCache) {
      loadVideos(1, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadVideos]);

  // Restore scroll position seamlessly when returning to the Shorts tab
  useEffect(() => {
    if (restoredScrollRef.current || !freshCache || !containerRef.current || videos.length === 0) return;
    restoredScrollRef.current = true;
    const el = containerRef.current;
    if (freshCache.activeIndex > 0 && el.clientHeight > 0) {
      el.scrollTo({ top: freshCache.activeIndex * el.clientHeight });
    }
  }, [freshCache, videos.length]);

  // Preload the next video thumbnail so vertical swiping feels instant
  useEffect(() => {
    const next = videos[activeIndex + 1];
    if (next?.thumbnailUrl) {
      const img = new Image();
      img.src = next.thumbnailUrl;
    }
    if (cachedFeed) {
      cachedFeed.activeIndex = activeIndex;
    }
  }, [activeIndex, videos]);

  // Guard against stalled YouTube embeds on slow mobile connections
  useEffect(() => {
    if (!playingId || iframeReadyId === playingId) {
      setIframeTimedOutId(null);
      return;
    }
    setIframeTimedOutId(null);
    const timer = window.setTimeout(() => {
      setIframeTimedOutId(playingId);
    }, IFRAME_LOAD_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [playingId, iframeReadyId]);

  const scrollToIndex = useCallback(
    (idx: number) => {
      const el = containerRef.current;
      if (!el || videos.length === 0) return;
      const clamped = Math.max(0, Math.min(videos.length - 1, idx));
      setActiveIndex(clamped);
      el.scrollTo({ top: clamped * el.clientHeight, behavior: 'smooth' });
    },
    [videos.length]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToIndex(activeIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToIndex(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, scrollToIndex]);

  const scrollRafRef = useRef<number | null>(null);

  function handleScroll() {
    if (scrollRafRef.current != null) return;
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const el = containerRef.current;
      if (!el || el.clientHeight === 0) return;
      const idx = Math.round(el.scrollTop / el.clientHeight);
      if (idx !== activeIndex && videos[idx]) {
        setActiveIndex(idx);
        setIframeReadyId(null);
        setIframeTimedOutId(null);
        setPlayingId(hasInteracted ? videos[idx].id : null);

        if (hasMore && !loadingMore && idx >= videos.length - 3) {
          loadVideos(page + 1, true);
        }
      }
    });
  }

  if (loading) {
    return (
      <div
        className="flex flex-col items-center justify-center h-full bg-black text-white px-3 pt-[calc(12px+env(safe-area-inset-top,0px))] pb-[calc(86px+env(safe-area-inset-bottom,0px))]"
        aria-busy="true"
        aria-label={tr("Loading videos", "Videolar yuklanmoqda")}
      >
        <div className="relative w-full h-full max-w-[440px] mx-auto rounded-2xl bg-white/[0.04] border border-white/10 overflow-hidden flex items-center justify-center">
          <div className="w-12 h-12 rounded-full border-2 border-white/20 border-t-white/80 animate-spin" />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex flex-col gap-2">
            <div className="w-11 h-11 rounded-full bg-white/[0.06]" />
            <div className="w-11 h-11 rounded-full bg-white/[0.06]" />
          </div>
          <div className="absolute bottom-5 inset-x-4 space-y-2">
            <div className="h-3 w-28 rounded-full bg-white/10 animate-pulse" />
            <div className="h-4 w-3/4 rounded-full bg-white/15 animate-pulse" />
            <div className="h-4 w-1/2 rounded-full bg-white/10 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (error || videos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-black text-white px-6 text-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-white/70">
          {error ? <AlertCircle size={24} /> : <Clapperboard size={24} />}
        </div>
        <p className="text-xs text-white/60">
          {error ? tr('Could not load videos.', "Videolarni yuklab bo'lmadi.") : tr('No videos available right now.', "Hozircha video yo'q.")}
        </p>
        <button
          type="button"
          onClick={() => {
            tapHaptic();
            loadVideos(1, false);
          }}
          className="px-4 py-2.5 min-h-[44px] rounded-xl bg-white/15 text-white text-xs font-semibold flex items-center gap-2 active:scale-95 transition-transform"
        >
          <RefreshCw size={14} />
          <span>{tr("Try again", "Qayta urinish")}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-black overflow-hidden">
      <button
        type="button"
        onClick={() => {
          tapHaptic();
          navigate(screenParams?.from || 'profile');
        }}
        aria-label={tr("Back", "Orqaga")}
        className="absolute top-[calc(14px+env(safe-area-inset-top,0px))] left-4 z-30 w-10 h-10 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-white flex items-center justify-center active:scale-95 transition-transform"
      >
        <ArrowLeft size={18} />
      </button>
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="h-full w-full overflow-y-auto snap-y snap-mandatory scroll-smooth no-scrollbar"
      >
        {videos.map((video, idx) => {
          const isPlaying = playingId === video.id;
          const isIframeLoaded = iframeReadyId === video.id;
          const isTimedOut = iframeTimedOutId === video.id;
          const cefr = formatCefr(video.cefrLabel);
          const fallbackThumb = `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;

          return (
            <div
              key={video.id}
              className="relative h-full w-full snap-start shrink-0 flex items-center justify-center bg-black pt-[env(safe-area-inset-top,0px)] pb-[calc(16px+env(safe-area-inset-bottom,0px))]"
            >
              <div className="relative w-full h-full max-w-[440px] mx-auto flex items-center justify-center bg-black rounded-2xl overflow-hidden">
                {isPlaying ? (
                  <>
                    {!isIframeLoaded && (
                      <div className="absolute inset-0 z-0 flex flex-col items-center justify-center bg-black">
                        <img
                          src={video.thumbnailUrl}
                          alt=""
                          onError={(e) => {
                            if (e.currentTarget.src !== fallbackThumb) e.currentTarget.src = fallbackThumb;
                          }}
                          className="absolute inset-0 w-full h-full object-cover opacity-35 blur-sm scale-105"
                        />
                        {isTimedOut ? (
                          <div className="relative z-10 flex flex-col items-center gap-3 px-6 text-center">
                            <p className="text-xs font-medium text-white/85">
                              {tr("Player is taking too long to load.", "Video juda sekin yuklanyapti.")}
                            </p>
                            <div className="flex items-center gap-2">
                              {video.watchUrl && (
                                <button
                                  type="button"
                                  onClick={() => openWatchUrl(video.watchUrl)}
                                  className="px-3.5 py-2 min-h-[40px] rounded-xl bg-white/15 border border-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 active:scale-95 transition-transform"
                                >
                                  <ExternalLink size={13} />
                                  <span>{tr("Watch on YouTube", "YouTube'da ko'rish")}</span>
                                </button>
                              )}
                              {idx < videos.length - 1 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    tapHaptic();
                                    scrollToIndex(idx + 1);
                                  }}
                                  className="px-3.5 py-2 min-h-[40px] rounded-xl bg-white text-black text-xs font-bold active:scale-95 transition-transform"
                                >
                                  {tr("Next video", "Keyingi video")}
                                </button>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="relative z-10 w-10 h-10 border-2 border-white/75 border-t-transparent rounded-full animate-spin" />
                        )}
                      </div>
                    )}
                    <iframe
                      src={`${video.embedUrl}${video.embedUrl.includes('?') ? '&' : '?'}autoplay=1`}
                      title={video.title}
                      onLoad={() => {
                        setIframeReadyId(video.id);
                        setIframeTimedOutId(null);
                      }}
                      className={`relative z-10 w-full h-full border-0 transition-opacity duration-200 ${
                        isIframeLoaded ? 'opacity-100' : 'opacity-0'
                      }`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  </>
                ) : (
                  <button
                    type="button"
                    aria-label={`Play ${video.title}`}
                    onClick={() => {
                      tapHaptic();
                      setHasInteracted(true);
                      setIframeReadyId(null);
                      setIframeTimedOutId(null);
                      setPlayingId(video.id);
                    }}
                    className="relative w-full h-full group focus:outline-none"
                  >
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      loading={idx <= 2 ? 'eager' : 'lazy'}
                      onError={(e) => {
                        if (e.currentTarget.src !== fallbackThumb) e.currentTarget.src = fallbackThumb;
                      }}
                      className="w-full h-full object-cover opacity-90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-16 h-16 rounded-full bg-black/45 backdrop-blur-md border border-white/30 flex items-center justify-center text-white shadow-2xl group-active:scale-90 transition-transform">
                        <Play size={28} fill="currentColor" className="ml-1" />
                      </div>
                    </div>
                  </button>
                )}

                {!isPlaying && (
                  <div className="pointer-events-none absolute bottom-4 inset-x-4 pr-12 z-10 space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-semibold text-white/80">{video.channelName}</span>
                      {cefr && (
                        <span className="px-1.5 py-0.5 rounded-md bg-white/15 backdrop-blur-sm text-[10px] font-bold text-white/95 tracking-wide">
                          {cefr}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-white leading-snug line-clamp-2 drop-shadow">
                      {video.title}
                    </h3>
                  </div>
                )}

                {/* Minimal edge navigation so mobile users never get trapped by iframe touch */}
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2">
                  <button
                    type="button"
                    aria-label={tr("Previous video", "Oldingi video")}
                    disabled={idx === 0}
                    onClick={() => {
                      tapHaptic();
                      scrollToIndex(idx - 1);
                    }}
                    className="w-11 h-11 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-white/95 flex items-center justify-center disabled:opacity-20 active:scale-90 transition-transform"
                  >
                    <ChevronUp size={20} />
                  </button>
                  <button
                    type="button"
                    aria-label={tr("Next video", "Keyingi video")}
                    disabled={idx === videos.length - 1}
                    onClick={() => {
                      tapHaptic();
                      scrollToIndex(idx + 1);
                    }}
                    className="w-11 h-11 rounded-full bg-black/50 backdrop-blur-md border border-white/20 text-white/95 flex items-center justify-center disabled:opacity-20 active:scale-90 transition-transform"
                  >
                    <ChevronDown size={20} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
