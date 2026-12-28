import {beforeEach,describe,expect,it} from 'vitest';
import {clearDatabase,db,idbStorage} from './idb';
const key='we-library-pending-v1', name='we-library';
const old=JSON.stringify({version:1,state:{favorites:['forest-cabin']}});
const next=JSON.stringify({version:1,state:{favorites:['padma-river','forest-cabin']}});
describe('library immediate-reload persistence',()=>{
 beforeEach(async()=>{await clearDatabase();});
 it('journals the new snapshot synchronously before IndexedDB commits',async()=>{
  const done=idbStorage.setItem(name,next);
  expect(localStorage.getItem(key)).toBe(next);
  await done;expect(localStorage.getItem(key)).toBeNull();
  expect(await idbStorage.getItem(name)).toBe(next);
 });
 it('recovers a pending favorite from an interrupted write without losing existing IDB data',async()=>{
  await (await db()).put('kv',old,name);
  localStorage.setItem(key,next);
  expect(await idbStorage.getItem(name)).toBe(next);
  expect(await (await db()).get('kv',name)).toBe(next);
  expect(localStorage.getItem(key)).toBeNull();
 });
 it('keeps the latest snapshot when two writes overlap',async()=>{
  const a=idbStorage.setItem(name,old), b=idbStorage.setItem(name,next);
  expect(localStorage.getItem(key)).toBe(next);
  await Promise.all([a,b]);
  expect(await idbStorage.getItem(name)).toBe(next);
 });
 it('does not restore erased library data from a pending journal',async()=>{
  await (await db()).put('kv',old,name);
  localStorage.setItem(key,next);
  await clearDatabase();
  expect(localStorage.getItem(key)).toBeNull();
  expect(await idbStorage.getItem(name)).toBeNull();
 });
 it('replays a pending deletion instead of resurrecting old data',async()=>{
  await (await db()).put('kv',old,name);
  localStorage.setItem(key,'!deleted');
  expect(await idbStorage.getItem(name)).toBeNull();
  expect(await (await db()).get('kv',name)).toBeUndefined();
 });
});
