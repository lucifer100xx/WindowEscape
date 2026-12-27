import { describe, expect, it } from 'vitest';
import { readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { CINEMATIC_ART, chooseCinematic } from './cinematic';
import { SCENES } from './scenes';
describe('cinematic art',()=>{
  it('all twenty original built-in scenes have a distinct cinematic still',()=>{expect(Object.keys(CINEMATIC_ART)).toHaveLength(SCENES.filter(s=>!s.recordedFootage && !s.animatedArtwork).length);expect(new Set(Object.values(CINEMATIC_ART).map(a=>a.sha256)).size).toBe(SCENES.filter(s=>!s.recordedFootage && !s.animatedArtwork).length);});
  for(const [id,art] of Object.entries(CINEMATIC_ART)){
    it(id+' is an actual standalone bundled image with correct manifest',()=>{
      const scene=SCENES.find(s=>s.id===id)!;
      expect(scene.time.supported).toContain(art.time);
      const path=join(process.cwd(),'public',art.src);
      expect(statSync(join(process.cwd(),'public',art.thumbnail)).size).toBeGreaterThan(0);
      expect(statSync(path).size).toBe(art.bytes);
      expect(createHash('sha256').update(readFileSync(path)).digest('hex')).toBe(art.sha256);
      expect(art.width).toBeGreaterThan(1400); expect(art.height).toBeGreaterThan(800);
      if(art.window){expect(art.window).toHaveLength(4);const [x,y,w,h]=art.window;expect(x).toBeGreaterThanOrEqual(0);expect(y).toBeGreaterThanOrEqual(0);expect(x+w).toBeLessThanOrEqual(1);expect(y+h).toBeLessThanOrEqual(1);}
      expect(chooseCinematic(scene,art.time,'cinematic','balanced')).toEqual(art);
      expect(chooseCinematic(scene,art.time,'live','balanced')).toBeUndefined();
      expect(chooseCinematic(scene,art.time,'cinematic','balanced',true)).toBeUndefined();
      expect(chooseCinematic(scene,art.time,'auto','eco')).toBeUndefined();
      const other=scene.time.supported.find(t=>t!==art.time)!;
      expect(chooseCinematic(scene,other,'cinematic','balanced')).toBeUndefined();
    });
  }
});
