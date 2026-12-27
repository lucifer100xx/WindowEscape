import {describe,expect,it} from 'vitest';
import {usePlaylist} from './playlist';
describe('custom playlist',()=>{
 it('moves, advances through multiple scenes, stops at end',()=>{
  usePlaylist.setState({items:[],active:false,index:0,elapsed:0});
  const q=usePlaylist.getState();q.add('a',1);q.add('b',2);q.add('c',3);q.move(1,-1);q.start();
  expect(usePlaylist.getState().items[0]?.sceneId).toBe('b');
  expect(q.tick(120)).toBe('a');
  expect(q.tick(61)).toBe('c');
  expect(usePlaylist.getState().elapsed).toBe(1);
  q.tick(180);expect(usePlaylist.getState().active).toBe(false);
 });
});
