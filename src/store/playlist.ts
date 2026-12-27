import {create} from 'zustand';
import {persist} from 'zustand/middleware';
import {storage} from './persist';

export interface PlaylistItem { sceneId:string; minutes:number }
interface PlaylistState {
  items:PlaylistItem[]; index:number; elapsed:number; active:boolean;
  add:(id:string,minutes:number)=>void;
  remove:(i:number)=>void;
  move:(i:number,delta:-1|1)=>void;
  start:()=>void; stop:()=>void;
  tick:(seconds:number)=>string|null;
}
export const usePlaylist=create<PlaylistState>()(persist((set,get)=>({
  items:[],index:0,elapsed:0,active:false,
  add:(sceneId,minutes)=>set(s=>s.active||s.items.length>=20||!sceneId?{}:{items:[...s.items,{sceneId,minutes:Math.max(1,Math.min(120,Math.round(minutes)||10))}]}),
  remove:i=>set(s=>s.active?{}:{items:s.items.filter((_,n)=>i!==n)}),
  move:(i,delta)=>set(s=>{
    const j=i+delta;if(s.active||i<0||j<0||i>=s.items.length||j>=s.items.length)return {};
    const items=[...s.items];[items[i],items[j]]=[items[j]!,items[i]!];return {items};
  }),
  start:()=>set(s=>({index:0,elapsed:0,active:s.items.length>0})),
  stop:()=>set({active:false,index:0,elapsed:0}),
  tick:seconds=>{
    const s=get();if(!s.active||!s.items[s.index]||!Number.isFinite(seconds)||seconds<=0)return null;
    let elapsed=s.elapsed+seconds,index=s.index;
    while(index<s.items.length && elapsed>=s.items[index]!.minutes*60){elapsed-=s.items[index]!.minutes*60;index++;}
    if(index>=s.items.length){set({active:false,index:0,elapsed:0});return null;}
    set({elapsed,index});return index!==s.index?s.items[index]!.sceneId:null;
  },
}),{name:'we-playlist',storage,version:1,partialize:s=>({items:s.items})}));
