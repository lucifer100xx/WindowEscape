import {livingMood, weatherMoods} from '@/engine/visual/living';
import {clockAtmosphere} from '@/lib/platform';
import {useLocation,useNavigate} from 'react-router';
import {usePlaylist} from '@/store/playlist';
import {loadSceneById} from './playback';
import { useEffect, useRef } from 'react';
import { audioEngine } from '@/engine/audio/AudioEngine';
import { getScene } from '@/data/registry';
import { getBlob } from '@/lib/idb';
import { usePlayer } from '@/store/player';
import { useLibrary } from '@/store/library';
import { useSettings } from '@/store/settings';
import { useSleep } from '@/store/sleep';
import { useFocus } from '@/store/focus';
import { toast } from '@/store/toast';

/** Apply theme and motion preferences to <html>. */
function useThemeSync() {
  const theme = useSettings((s) => s.theme);
  const motion = useSettings((s) => s.motion);
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && !window.matchMedia('(prefers-color-scheme: light)').matches);
      root.dataset.theme = dark ? 'dark' : 'light';
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0e0d0c' : '#f3ede1');
    };
    apply();
    const mq = window.matchMedia('(prefers-color-scheme: light)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [theme]);
  useEffect(() => {
    document.documentElement.dataset.motion = motion === 'reduce' ? 'reduce' : '';
  }, [motion]);
}

/** Mirror the player store into the audio engine. */
function useAudioSync() {
  useEffect(() => {
    let prev = usePlayer.getState();
    audioEngine.setMaster(prev.master);
    audioEngine.setMuted(prev.muted);
    const unsub = usePlayer.subscribe((s) => {
      if (s.levels !== prev.levels) {
        const sceneChanged = s.sceneId !== prev.sceneId;
        audioEngine.applyMix(s.levels, sceneChanged ? 2.5 : 0.4);
      }
      if (s.master !== prev.master) audioEngine.setMaster(s.master);
      if (s.muted !== prev.muted) audioEngine.setMuted(s.muted);
      if (s.playing !== prev.playing) {
        if (s.playing) {
          if(useSleep.getState().finishedDim)useSleep.getState().cancel();
          const sleep=useSleep.getState();
          const left=(sleep.endsAt??0)-Date.now();
          if(sleep.endsAt&&left<=sleep.fadeMinutes*60_000&&left>0)audioEngine.sleepFade(left/1000);
          else audioEngine.cancelSleepFade();
          audioEngine.applyMix(s.levels, 0.01);
        }
        void audioEngine.setPlaying(s.playing);
      }
      prev = s;
    });
    return unsub;
  }, []);

  // Register imported audio layers of the current custom scene.
  const sceneId = usePlayer((s) => s.sceneId);
  useEffect(() => {
    const scene = getScene(sceneId);
    const custom = scene?.audio.custom ?? [];
    let cancelled = false;
    void Promise.all(
      custom.map(async (c) => {
        const b = await getBlob(c.id);
        if (!cancelled && b) audioEngine.registerCustom(c.id, b.blob);
      }),
    ).then(() => {
      if (!cancelled) audioEngine.applyMix(usePlayer.getState().levels, 0.5);
    });
    return () => {
      cancelled = true;
    };
  }, [sceneId]);

  useEffect(
    () =>
      audioEngine.subscribe((snap) => {
        if (snap.error) {
          toast(snap.error, 'error');
          audioEngine.clearError();
        }
      }),
    [],
  );
}

/** Record listening sessions for history and "recently played". */
function useSessionLog() {
  const started = useRef<{ sceneId: string; at: number; mode: string } | null>(null);
  useEffect(() => {
    const flush = () => {
      const s = started.current;
      if (!s) return;
      useLibrary.getState().logSession({
        sceneId: s.sceneId,
        mode: s.mode as never,
        startedAt: s.at,
        seconds: Math.round((Date.now() - s.at) / 1000),
      });
      started.current = null;
    };
    const unsub = usePlayer.subscribe((s, prev) => {
      const changed = s.sceneId !== prev.sceneId || s.mode !== prev.mode || s.playing !== prev.playing;
      if (!changed) return;
      flush();
      if (s.playing && s.sceneId) {
        started.current = { sceneId: s.sceneId, at: Date.now(), mode: s.mode };
        useLibrary.getState().markPlayed(s.sceneId);
      }
    });
    window.addEventListener('pagehide', flush);
    return () => {
      unsub();
      window.removeEventListener('pagehide', flush);
    };
  }, []);
}

/** The sleep timer runs app-wide, so it works from any page. */
function useSleepRunner() {
  useEffect(() => {
    let fading = false;
    let fadeEnd:number|null=null;
    const id = window.setInterval(() => {
      const { endsAt, fadeMinutes, stopAtEnd, finish } = useSleep.getState();
      if (!endsAt) {
        if (fading) {
          audioEngine.cancelSleepFade();
          fading = false;
        }
        return;
      }
      const left = endsAt - Date.now();
      if ((!fading || fadeEnd!==endsAt) && left <= fadeMinutes * 60_000) {
        fading = true;
        fadeEnd=endsAt;
        audioEngine.sleepFade(Math.max(1, left / 1000));
      }
      if (left <= 0) {
        finish();
        fading = false;
        fadeEnd=null;
        if (stopAtEnd) {
          usePlayer.getState().setPlaying(false);
          window.setTimeout(() => {if(!useSleep.getState().endsAt)audioEngine.cancelSleepFade();}, 1200);
        } else {
          audioEngine.cancelSleepFade();
        }
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, []);
}

/** The focus timer also runs app-wide; transitions chime and announce. */
function useFocusRunner() {
  useEffect(() => {
    const id = window.setInterval(() => {
      const finished = useFocus.getState().tick();
      if (!finished) return;
      if (useFocus.getState().config.chime) audioEngine.chime();
      const next = useFocus.getState().timer.phase;
      toast(finished === 'work' ? `Focus session done. Time for a ${next === 'long' ? 'long ' : ''}break.` : 'Break over. Ready when you are.', 'success');
    }, 500);
    return () => window.clearInterval(id);
  }, []);
}

/** Keep the screen on while playing (if allowed) and expose OS media controls. */
function usePlatformIntegration() {
  const playing = usePlayer((s) => s.playing);
  const sceneId = usePlayer((s) => s.sceneId);
  const keepAwake = useSettings((s) => s.keepAwake);
  useEffect(() => {
    if (!playing || !keepAwake || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let released = false;
    const acquire = async () => {
      try {
        lock = await navigator.wakeLock.request('screen');
      } catch {
        /* denied or unsupported: fine */
      }
    };
    void acquire();
    const onVis = () => {
      if (document.visibilityState === 'visible' && !released) void acquire();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      released = true;
      document.removeEventListener('visibilitychange', onVis);
      void lock?.release();
    };
  }, [playing, keepAwake]);

  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const scene = getScene(sceneId);
    if (!scene) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: scene.title, artist: 'WindowEscape', album: 'Ambient environment' });
    navigator.mediaSession.setActionHandler('play', () => usePlayer.getState().setPlaying(true));
    navigator.mediaSession.setActionHandler('pause', () => usePlayer.getState().setPlaying(false));
  }, [sceneId]);
  useEffect(() => {
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
  }, [playing]);
}

/** The custom queue runs app-wide, not only in the player's route. */
function usePlaylistRunner(){
  const playing=usePlayer(s=>s.playing),active=usePlaylist(s=>s.active);
  const navigate=useNavigate(),location=useLocation();
  const route=useRef(location.pathname);route.current=location.pathname;
  const navigateRef=useRef(navigate);navigateRef.current=navigate;
  useEffect(()=>{
    if(!playing||!active)return;
    let last=Date.now();
    const timer=window.setInterval(()=>{
      const q=usePlaylist.getState(),p=usePlayer.getState();
      if(!q.active)return;
      if(p.sceneId!==q.items[q.index]?.sceneId){q.stop();return;}
      const now=Date.now(),next=q.tick((now-last)/1000);last=now;
      if(next){if(!loadSceneById(next)){q.stop();return;}if(route.current.startsWith('/play'))navigateRef.current('/play/'+next,{replace:true});}
      else if(!usePlaylist.getState().active){p.setPlaying(false);toast('Your playlist is complete.','success');}
    },1000);
    return()=>window.clearInterval(timer);
  },[playing,active]);
}
function useClockAtmosphere(){
  const id=usePlayer(s=>s.sceneId),enabled=usePlayer(s=>s.autoTime),journey=usePlayer(s=>s.journey.active);
  useEffect(()=>{
    if(!enabled||journey)return;
    const update=()=>{
      const scene=getScene(id);if(!scene)return;
      const d=new Date(),time=clockAtmosphere(scene.time.supported,d.getHours()+d.getMinutes()/60);
      if(time&&time!==usePlayer.getState().time)usePlayer.getState().setTime(time,false);
    };
    update();const timer=window.setInterval(update,60_000);return()=>window.clearInterval(timer);
  },[id,enabled,journey]);
}

/** Optional, entirely simulated weather cycle; changes only while playing. */
function useLivingWeather(){
  const sceneId=usePlayer(s=>s.sceneId),enabled=usePlayer(s=>s.livingWeather),playing=usePlayer(s=>s.playing);
  useEffect(()=>{
    if(!enabled||!playing)return;
    const scene=getScene(sceneId);
    if(!scene||weatherMoods(scene).length<2)return;
    const started=Date.now();
    const update=()=>{
      const store=usePlayer.getState();
      if(store.sceneId!==sceneId||!store.livingWeather||!store.playing)return;
      const mood=livingMood(scene,Date.now()-started);
      if(mood===lastMood)return;
      store.applyWeatherMood(scene,mood,true);
      lastMood=mood;
    };
    let lastMood=livingMood(scene,0);
    // Start from the weather the user chose; advance at the next mood boundary.
    const timer=window.setInterval(update,10_000);
    return()=>window.clearInterval(timer);
  },[sceneId,enabled,playing]);
}

export function useAppRuntime() {
  useThemeSync();
  useAudioSync();
  useSessionLog();
  useSleepRunner();
  useFocusRunner();
  usePlaylistRunner();
  useClockAtmosphere();
  useLivingWeather();
  usePlatformIntegration();
}
