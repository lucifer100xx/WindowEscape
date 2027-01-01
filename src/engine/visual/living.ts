import type { SceneDefinition, WeatherState } from '@/data/types';
import { WEATHER_KINDS } from '@/data/types';

const CYCLE_MS = 180_000;
export type WeatherMood = 'scene' | 'clear' | 'mist' | 'rain' | 'snow';
export const MOOD_LABELS: Record<WeatherMood, string> = {
  scene: 'Original', clear: 'Calmer', mist: 'Soft mist', rain: 'Rain shower', snow: 'Gentle snow',
};

/** Only offer weather a scene actually draws. An indoor dust-only or space scene stays static. */
export function weatherMoods(scene: SceneDefinition): WeatherMood[] {
  const supported = scene.weather.supported;
  const moods: WeatherMood[] = ['scene'];
  if (supported.some(k => k === 'rain' || k === 'snow' || k === 'fog')) moods.push('clear');
  if (supported.includes('fog')) moods.push('mist');
  if (supported.includes('rain')) moods.push('rain');
  if (supported.includes('snow')) moods.push('snow');
  return moods;
}

/** Scene-specific weather, never real-world weather. Lightning remains manual and opt-in. */
export function weatherForMood(scene: SceneDefinition, mood: WeatherMood): WeatherState {
  const supported = scene.weather.supported;
  const w = Object.fromEntries(WEATHER_KINDS.map(k => [k, supported.includes(k) && k !== 'lightning' ? scene.weather.defaults[k] ?? 0 : 0])) as WeatherState;
  if (!weatherMoods(scene).includes(mood)) return w;
  if (mood === 'clear') {
    w.rain *= scene.id === 'bengal-monsoon' || scene.id === 'dhaka-rain' ? .45 : .15;
    w.snow *= .25; w.fog *= .3; w.condensation *= .4;
  }
  if (mood === 'mist') { w.fog = scene.id === 'winter-morning' ? .85 : .58; w.rain *= .55; }
  if (mood === 'rain') { w.rain = Math.max(.72, w.rain); if (supported.includes('condensation')) w.condensation = Math.max(.55, w.condensation); }
  if (mood === 'snow') { w.snow = Math.max(.68, w.snow); if (supported.includes('fog')) w.fog = Math.max(.25, w.fog); }
  return w;
}

export function livingMood(scene: SceneDefinition, elapsedMs: number): WeatherMood {
  const available = weatherMoods(scene);
  const order = (['scene', 'clear', 'mist', 'rain', 'snow'] as WeatherMood[]).filter(m => available.includes(m));
  return order[Math.floor(Math.max(0, elapsedMs) / CYCLE_MS) % order.length] ?? 'scene';
}

export function blendWeather(current: WeatherState, target: WeatherState, seconds: number): WeatherState {
  const weight = 1 - Math.exp(-Math.max(0, seconds) / 1.35);
  const next = {} as WeatherState;
  for (const k of WEATHER_KINDS) {
    const v = current[k] + (target[k] - current[k]) * weight;
    next[k] = k === 'lightning' || Math.abs(v - target[k]) < .002 ? target[k] : v;
  }
  return next;
}
