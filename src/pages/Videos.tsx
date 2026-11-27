import React, { useEffect, useRef, useState } from 'react';
import { Clapperboard, Play, RefreshCw, AlertCircle } from 'lucide-react';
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  async function loadVideos() {
    setLoading(true);
    setError(false);
    try {
      const res = await getVideos(1, 20, 'for_you');
      const list: VideoItem[] = res.videos || [];
      setVideos(list);
      setActiveIndex(0);
      setPlayingId(null);
      containerRef.current?.scrollTo({ top: 0 });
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
    if (idx !== activeIndex && videos[idx]) {
      setActiveIndex(idx);
      setPlayingId(hasInteracted ? videos[idx].id : null);
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-black text-white gap-3">
        <div className="w-8 h-8 border-2 border-white/60 border-t-transparent rounded-full animate-spin" />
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
            loadVideos();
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
          return (
            <div
              key={video.id}
              className="relative h-full w-full snap-start shrink-0 flex items-center justify-center bg-black"
            >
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
                      setHasInteracted(true);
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
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
