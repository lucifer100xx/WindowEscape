import { useEffect, useMemo, useRef, useState } from 'react';
import type { SceneDefinition, TimeOfDay, VideoQuality, VideoSource, VideoOrigin, WeatherState } from '@/data/types';
import { EnvironmentRenderer } from '@/engine/visual/renderer';
import type { ProfileSettings } from '@/engine/visual/profiles';
import { canPlay, pickSource, resolveMediaUrl } from '@/offline/downloads';
import { useBlobUrl } from '@/components/SceneThumb';
import { hashString } from '@/lib/rng';
import { cinematicFor, chooseCinematic, type PlaybackQuality } from '@/data/cinematic';
import { cn } from '@/lib/cn';

export interface StageSource {
  kind: 'video' | 'live' | 'image' | 'user-video' | 'cinematic' | 'recorded-still' | 'animated-still';
  quality?: string;
  origin?: VideoOrigin;
  offline?: boolean;
  /** Set when the video loop failed and we fell back to the live renderer. */
  fallbackReason?: string;
}

export interface StageProps {
  scene: SceneDefinition;
  time: TimeOfDay;
  scenery?: string;
  weather: WeatherState;
  playing: boolean;
  brightness: number;
  warmth: number;
  quality: PlaybackQuality;
  journeyActive?: boolean;
  verifiedVideo?: boolean;
  verifiedQuality?: VideoQuality;
  verifiedSourceUrl?: string;
  profile: ProfileSettings;
  reducedMotion: boolean;
  allowLightning: boolean;
  speed?: number;
  onLightning?: (power: number) => void;
  onSource?: (s: StageSource) => void;
  onError?: (message: string) => void;
  className?: string;
}

/** The video variant matching the current time of day, if any. */
export function videoFor(scene: SceneDefinition, time: TimeOfDay): VideoSource[] {
  if (scene.visual.kind !== 'procedural') return [];
  return scene.video?.find((v) => v.time === time)?.sources ?? [];
}

/**
 * The environment itself: a video loop or live procedural render, with live
 * weather, glass and window frame on top, plus brightness and colour-temperature
 * overlays. Scene, time and scenery changes crossfade.
 */
export function Stage(p: StageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLCanvasElement>(null);
  const fgRef = useRef<HTMLCanvasElement>(null);
  const fadeRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const artRef = useRef<HTMLImageElement>(null);
  const lastDecodedArt=useRef<HTMLImageElement|null>(null);
  const rendererRef = useRef<EnvironmentRenderer | null>(null);
  const cb = useRef(p);
  cb.current = p;

  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState<string | null>(null);
  const [readyArt, setReadyArt] = useState('');
  const [failedArt, setFailedArt] = useState('');

  const visual = p.scene.visual;
  const mediaBlob = useBlobUrl(visual.kind === 'media' ? visual.blobId : null);
  const art = chooseCinematic(p.scene, p.time, p.quality, p.profile.id, p.journeyActive,p.verifiedVideo,!!videoFailed||p.reducedMotion);
  const recordedPoster = p.scene.recordedFootage?.poster;
  const animatedPoster = p.scene.animatedArtwork?.poster;
  const fallbackPoster = recordedPoster ?? animatedPoster;
  const artPath = art && art.src !== failedArt ? art.src : undefined;
  const artReady = !!artPath && readyArt === artPath;
  const sources = useMemo(() => videoFor(p.scene, p.time), [p.scene, p.time]);
  const source = useMemo(
    () => {
      if(p.quality==='live'||p.quality==='cinematic'||p.journeyActive||artPath||videoFailed)return null;
      const keepSaved=p.quality==='auto'||!navigator.onLine;
      const saved=keepSaved&&p.verifiedSourceUrl?sources.find(s=>new URL(s.src,location.origin).href===p.verifiedSourceUrl&&canPlay(s.type)):undefined;
      return saved??pickSource(sources,keepSaved&&p.verifiedQuality?p.verifiedQuality:p.quality,p.profile.video);
    },
    [sources, p.quality, p.profile.video, p.journeyActive, p.verifiedQuality,p.verifiedSourceUrl, artPath, videoFailed],
  );

  // Renderer lifecycle.
  useEffect(() => {
    if (!bgRef.current || !fgRef.current) return;
    let r: EnvironmentRenderer;
    try {
      r = new EnvironmentRenderer({ bg: bgRef.current, fg: fgRef.current, profile: cb.current.profile, reducedMotion: cb.current.reducedMotion });
    } catch (err) {
      cb.current.onError?.(err instanceof Error ? err.message : 'Visuals could not start on this device.');
      return;
    }
    r.onLightning = (pw) => cb.current.onLightning?.(pw);
    r.onError = (err) => cb.current.onError?.(`Rendering stopped: ${err instanceof Error ? err.message : String(err)}`);
    rendererRef.current = r;
    r.start();
    return () => {
      r.dispose();
      rendererRef.current = null;
    };
  }, []);

  // Scene / time / scenery, with a crossfade from a snapshot of the old frame.
  const enhanced=source?.origin;
  const sceneKey = [p.scene.id,p.time,p.scenery ?? '',artReady ? artPath : enhanced ? source?.src : 'live'].join('|');
  useEffect(()=>{setVideoFailed(null);},[p.scene.id,p.time,p.quality,p.journeyActive]);
  const lastKey = useRef<string | null>(null);
  useEffect(() => {
    const r = rendererRef.current;
    if (!r) return;
    const fade = fadeRef.current;
    if (lastKey.current && fade && !p.reducedMotion) {
      r.snapshot(fade, videoRef.current, lastDecodedArt.current);
      fade.style.transition = 'none';
      fade.style.opacity = '1';
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          fade.style.transition = 'opacity 1100ms cubic-bezier(0.22,1,0.36,1)';
          fade.style.opacity = '0';
        }),
      );
    }
    lastKey.current = sceneKey;
    r.setScene({
      recipe: visual.kind === 'procedural' && !artReady && !fallbackPoster && !enhanced ? visual.recipe : null,
      time: p.time,
      scenery: p.scenery,
      seed: hashString(p.scene.id),
      photoWindow: artReady && art?.window ? {width:art.width,height:art.height,rect:art.window} : enhanced?.window ? {width:1280,height:720,rect:enhanced.window} : undefined,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneKey]);

  // Resolve the video loop URL (offline cache first).
  useEffect(() => {
    setVideoReady(false);
    if (!source) {
      setVideoUrl(null);
      return;
    }
    let url: string | null = null;
    let alive = true;
    void resolveMediaUrl(source.src).then((res) => {
      if (!alive) {
        if (res.offline) URL.revokeObjectURL(res.url);
        return;
      }
      url = res.offline ? res.url : null;
      setVideoUrl(res.url);
      cb.current.onSource?.({ kind: 'video', quality: source.quality, origin: source.origin, offline: res.offline });
    });
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [source]);

  // Report live / image sources.
  useEffect(() => {
    if (visual.kind === 'media') cb.current.onSource?.({ kind: visual.media === 'video' ? 'user-video' : 'image' });
    else if (artReady) cb.current.onSource?.({ kind: 'cinematic' });
    else if (!source && animatedPoster) cb.current.onSource?.({ kind: 'animated-still', fallbackReason: videoFailed ?? (cb.current.scene.animatedArtwork?.photoCredit ? 'Photographic still; moving loop unavailable or unselected.' : 'Original artwork; moving rain loop unavailable or unselected.') });
    else if (!source && recordedPoster) cb.current.onSource?.({ kind: 'recorded-still', fallbackReason: videoFailed ?? (cb.current.scene.recordedFootage?.composition ? 'Composite still; moving footage is unavailable or unselected.' : 'Actual recorded frame; moving footage is unavailable or unselected.') });
    else if (!source) cb.current.onSource?.({ kind: 'live', fallbackReason: videoFailed ?? (art && failedArt === art.src ? 'Cinematic artwork unavailable, showing the original live scene.' : undefined) });
  }, [visual, source, videoFailed, artReady, art, failedArt, recordedPoster, animatedPoster]);

  const userVideo = visual.kind === 'media' && visual.media === 'video';
  const showVideo = (!!source && !!videoUrl) || userVideo;
  const videoSrc = userVideo ? mediaBlob : videoUrl;
  const videoBg = visual.kind === 'media' || (showVideo && videoReady) || artReady;

  useEffect(() => rendererRef.current?.setVideoBackground(videoBg), [videoBg]);
  useEffect(() => {
    const allowed = p.allowLightning && !p.reducedMotion;
    rendererRef.current?.setWeather({ ...p.weather, lightning: allowed ? p.weather.lightning : 0 });
  }, [p.weather, p.allowLightning, p.reducedMotion]);
  useEffect(() => rendererRef.current?.setPlaying(p.playing), [p.playing]);
  useEffect(() => rendererRef.current?.setProfile(p.profile), [p.profile]);
  useEffect(() => rendererRef.current?.setReducedMotion(p.reducedMotion), [p.reducedMotion]);
  useEffect(() => rendererRef.current?.setSpeed(p.speed ?? 1), [p.speed]);

  // Keep the <video> element in step with play/pause.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !videoSrc) return;
    if (p.playing) void v.play().catch(() => undefined);
    else v.pause();
  }, [p.playing, videoSrc]);

  const onVideoError = () => {
    if (userVideo) {
      cb.current.onError?.("Your video couldn't be played. The file may be in a format this browser doesn't support.");
      return;
    }
    const reason = animatedPoster ? (p.scene.animatedArtwork?.photoCredit ? 'Moving loop unavailable; showing the photograph.' : 'Moving rain loop unavailable; showing its original artwork.') : recordedPoster ? (p.scene.recordedFootage?.composition ? 'Moving footage unavailable; showing the composite still.' : 'Moving footage unavailable; showing an actual still from this recording.') : navigator.onLine ? "The video loop couldn't be played, so you're seeing the live render." : "You're offline and this video isn't downloaded, so you're seeing the live render.";
    setVideoFailed(reason);
    setVideoReady(false);
  };

  const dim = Math.min(1, p.brightness);
  const boost = Math.max(1, p.brightness);
  return (
    <div
      ref={rootRef}
      className={cn('absolute inset-0 overflow-hidden bg-black', p.className)}
      style={boost > 1 ? { filter: `brightness(${boost})` } : undefined}
      aria-hidden
    >
      <canvas ref={bgRef} className={cn('absolute inset-0 h-full w-full', videoBg && 'invisible')} />
      {animatedPoster && <img src={animatedPoster} alt="" data-testid="animated-poster" className="absolute inset-0 h-full w-full object-cover" />}
      {recordedPoster && <img src={recordedPoster} alt="" data-testid="recorded-poster" className="absolute inset-0 h-full w-full object-cover" />}
      {enhanced && !videoReady && cinematicFor(p.scene,p.time) && <img src={cinematicFor(p.scene,p.time)!.src} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      {artPath && <img key={artPath} ref={artRef} src={artPath} alt="" data-testid="cinematic-art" onLoad={(e) => { lastDecodedArt.current=e.currentTarget; setReadyArt(artPath); }} onError={() => setFailedArt(artPath)} data-paused={!p.playing} className={cn('absolute inset-0 h-full w-full object-cover', artReady ? 'opacity-100' : 'opacity-0', !p.reducedMotion && p.profile.id !== 'eco' && 'cinematic-drift')} />}
      {visual.kind === 'media' && visual.media === 'image' && mediaBlob && <img src={mediaBlob} alt="" className="absolute inset-0 h-full w-full object-cover" />}
      {showVideo && videoSrc && (
        <video
          key={videoSrc}
          ref={videoRef}
          src={videoSrc}
          className={cn('absolute inset-0 h-full w-full object-cover transition-opacity duration-700', videoBg ? 'opacity-100' : 'opacity-0')}
          loop
          muted
          playsInline
          autoPlay={p.playing}
          preload="auto"
          onLoadedData={() => setVideoReady(true)}
          onError={onVideoError}
          data-testid="scene-video"
        />
      )}
      <canvas ref={fgRef} className="absolute inset-0 h-full w-full" data-testid="stage-foreground" />
      {p.warmth !== 0 && (
        <div
          className="pointer-events-none absolute inset-0 mix-blend-soft-light"
          style={{ background: p.warmth > 0 ? '#ff8a2a' : '#2a7bff', opacity: Math.abs(p.warmth) * 0.45 }}
        />
      )}
      {dim < 1 && <div className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: 1 - dim }} />}
      <canvas ref={fadeRef} className="pointer-events-none absolute inset-0 h-full w-full opacity-0" />
    </div>
  );
}
