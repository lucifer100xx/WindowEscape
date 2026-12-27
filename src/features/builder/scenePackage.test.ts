// @vitest-environment node
import {describe,expect,it} from 'vitest';
import {packScene,unpackScene} from './scenePackage';
import type {SceneConfig} from '@/lib/backup';
const config:SceneConfig={kind:'windowescape-scene',version:1,scene:{title:'Local test',description:'',category:'cozy',media:'image',fileName:'scene.png',time:'day',brightness:1,warmth:0,weather:{},tracks:{rain:.2},customAudio:[]}};
describe('local media packages',()=>{
 it('round-trips the exact binary image and settings',async()=>{
  const blob=new Blob([new Uint8Array([1,2,3,4])],{type:'image/png'});
  const packed=packScene(config,[{role:'visual',name:'scene.png',blob}]);
  const result=await unpackScene(packed);
  expect(result.config).toEqual(config);expect([...new Uint8Array(await result.files[0]!.blob.arrayBuffer())]).toEqual([1,2,3,4]);
 });
 it('rejects corrupt signatures and trailing bytes',async()=>{
  await expect(unpackScene(new Blob(['bad file']))).rejects.toThrow();
  const packed=packScene(config,[{role:'visual',name:'scene.png',blob:new Blob(['a'],{type:'image/png'})}]);
  await expect(unpackScene(new Blob([packed,'trailing']))).rejects.toThrow('trailing');
 });
});
