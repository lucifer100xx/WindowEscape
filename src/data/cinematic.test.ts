import { describe, expect, it } from 'vitest';
import { CINEMATIC_ART, cinematicFor, chooseCinematic } from './cinematic';
import { SCENES } from './scenes';

describe('animated-only scenes', () => {
  it('bundles no still-image art for any built-in scene', () => {
    expect(Object.keys(CINEMATIC_ART)).toHaveLength(0);
    expect(SCENES.length).toBeGreaterThan(0);
    for (const scene of SCENES) {
      expect(scene.visual.kind).toBe('procedural');
      expect(scene.thumbnail).not.toContain('cinematic');
      for (const time of scene.time.supported) {
        expect(cinematicFor(scene, time)).toBeUndefined();
        expect(chooseCinematic(scene, time, 'auto', 'balanced')).toBeUndefined();
        expect(chooseCinematic(scene, time, 'cinematic', 'cinematic')).toBeUndefined();
      }
    }
  });
});
