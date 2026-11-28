import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Clapperboard, Play, RefreshCw, AlertCircle, ChevronUp, ChevronDown } from 'lucide-react';
import { getVideos } from '../api/endpoints';
import { tapHaptic } from '../utils/haptics';

interface VideoItem {
  id: string;
  title: string;
  channelName: string;
  thumbnailUrl: string;
  embedUrl: string;
}

export default function Videos() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [iframeReadyId, setIframeReadyId] = useState<string | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const seedRef = useRef<string>(Math.random().toString(36).slice(2, 10));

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
      setVideos((prev) => {
        if (!append) return list;
        const seen = new Set(prev.map((v) => v.id));
        return [...prev, ...list.filter((v) => !seen.has(v.id))];
      });
      setPage(targetPage);
      setHasMore(Boolean(res.hasMore));
      if (!append) {
        setActiveIndex(0);
        setPlayingId(null);
        setIframeReadyId(null);
        containerRef.current?.scrollTo({ top: 0 });
      }
    } catch {
      if (!append) setError(true);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    loadVideos(1, false);
  }, [loadVideos]);

  const scrollToIndex = useCallback(
    (idx: number) => {
      const el = containerRef.current;
      if (!el || videos.length === 0) return;
      const clamped = Math.max(0, Math.min(videos.length - 1, idx));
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

  function handleScroll() {
    const el = containerRef.current;
    if (!el || el.clientHeight === 0) return;
    const idx = Math.round(el.scrollTop / el.clientHeight);
    if (idx !== activeIndex && videos[idx]) {
      setActiveIndex(idx);
      setIframeReadyId(null);
      setPlayingId(hasInteracted ? videos[idx].id : null);

      if (hasMore && !loadingMore && idx >= videos.length - 3) {
        loadVideos(page + 1, true);
      }
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-black text-white p-3" aria-busy="true" aria-label="Loading videos">
        <div className="relative w-full h-full max-w-[440px] mx-auto rounded-2xl bg-white/[0.04] border border-white/10 overflow-hidden flex items-center justify-center">
          <div className="w-12 h-12 rounded-full border-2 border-white/20 border-t-white/80 animate-spin" />
          <div className="absolute right-3 top-1/2 -translate-y-1/2 flex flex-col gap-2">
            <div className="w-11 h-11 rounded-full bg-white/[0.06]" />
            <div className="w-11 h-11 rounded-full bg-white/[0.06]" />
          </div>
          <div className="absolute bottom-5 inset-x-4 space-y-2">
            <div className="h-3 w-24 rounded-full bg-white/10 animate-pulse" />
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
          {error ? 'Could not load videos.' : 'No videos available right now.'}
        </p>
        <button
          type="button"
          onClick={() => {
            tapHaptic();
            loadVideos(1, false);
          }}
          className="px-4 py-2 rounded-xl bg-white/15 text-white text-xs font-semibold flex items-center gap-2 active:scale-95 transition-transform"
        >
          <RefreshCw size={14} />
          <span>Try again</span>
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full bg-black overflow-hidden">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="h-full w-full overflow-y-auto snap-y snap-mandatory scroll-smooth no-scrollbar"
      >
        {videos.map((video, idx) => {
          const isPlaying = playingId === video.id;
          const isIframeLoaded = iframeReadyId === video.id;
          return (
            <div
              key={video.id}
              className="relative h-full w-full snap-start shrink-0 flex items-center justify-center bg-black pb-[calc(82px+env(safe-area-inset-bottom,0px))]"
            >
              <div className="relative w-full h-full max-w-[440px] mx-auto flex items-center justify-center bg-black rounded-b-2xl overflow-hidden">
                {isPlaying ? (
                  <>
                    {!isIframeLoaded && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black z-0">
                        <div className="w-8 h-8 border-2 border-white/60 border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}
                    <iframe
                      src={`${video.embedUrl}${video.embedUrl.includes('?') ? '&' : '?'}autoplay=1`}
                      title={video.title}
                      onLoad={() => setIframeReadyId(video.id)}
                      className="relative z-10 w-full h-full border-0"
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
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-16 h-16 rounded-full bg-white/15 backdrop-blur-md border border-white/30 flex items-center justify-center text-white shadow-2xl group-active:scale-90 transition-transform">
                        <Play size={28} fill="currentColor" className="ml-1" />
                      </div>
                    </div>
                  </button>
                )}

                {!isPlaying && (
                  <div className="pointer-events-none absolute bottom-4 inset-x-4 z-10 space-y-1">
                    <p className="text-[11px] font-semibold text-white/75">{video.channelName}</p>
                    <h3 className="text-sm font-bold text-white leading-snug line-clamp-2 drop-shadow">
                      {video.title}
                    </h3>
                  </div>
                )}

                {/* Minimal edge navigation so mobile users never get trapped by iframe touch */}
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2">
                  <button
                    type="button"
                    aria-label="Previous video"
                    disabled={idx === 0}
                    onClick={() => {
                      tapHaptic();
                      scrollToIndex(idx - 1);
                    }}
                    className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-sm border border-white/15 text-white/90 flex items-center justify-center disabled:opacity-20 active:scale-90 transition-transform"
                  >
                    <ChevronUp size={20} />
                  </button>
                  <button
                    type="button"
                    aria-label="Next video"
                    disabled={idx === videos.length - 1}
                    onClick={() => {
                      tapHaptic();
                      scrollToIndex(idx + 1);
                    }}
                    className="w-11 h-11 rounded-full bg-black/45 backdrop-blur-sm border border-white/15 text-white/90 flex items-center justify-center disabled:opacity-20 active:scale-90 transition-transform"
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
