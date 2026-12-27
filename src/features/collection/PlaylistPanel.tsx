import {useState} from 'react';
import {useNavigate} from 'react-router';
import {Button} from '@/components/ui';
import {useAllScenes,getScene} from '@/data/registry';
import {usePlaylist} from '@/store/playlist';
import {usePlayer} from '@/store/player';
import {loadSceneById,startPlayback} from '@/app/playback';
import {formatClock} from '@/lib/format';
export function PlaylistPanel(){
  const all=useAllScenes(), navigate=useNavigate(), queue=usePlaylist();
  const [sceneId,setScene]=useState(all[0]?.id??'');
  const [minutes,setMinutes]=useState(10);
  const active=queue.items[queue.index];
  const start=()=>{
    const first=queue.items[0];if(!first||!loadSceneById(first.sceneId))return;
    usePlayer.getState().stopJourney();usePlayer.getState().setMode('escape');
    queue.start();startPlayback();navigate('/play/'+first.sceneId);
  };
  return <section className="max-w-2xl space-y-4">
    <h2 className="font-display text-2xl">Your scene journey</h2>
    <p className="text-sm text-mute">Arrange windows for a timed session. Scenes change automatically while playing; pausing also pauses the queue. Everything stays on this device.</p>
    <form className="grid items-end gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-[1fr_100px_auto]" onSubmit={e=>{e.preventDefault();queue.add(sceneId,minutes)}}>
      <label className="grid gap-1 text-sm">Scene<select aria-label="Playlist scene" className="min-w-0 rounded-xl border border-line bg-bg p-2" value={sceneId} onChange={e=>setScene(e.target.value)} disabled={queue.active}>{all.map(s=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label>
      <label className="grid gap-1 text-sm">Minutes<input aria-label="Scene duration" type="number" min={1} max={120} value={minutes} onChange={e=>setMinutes(Number(e.target.value))} className="min-w-0 rounded-xl border border-line bg-bg p-2" disabled={queue.active}/></label>
      <Button type="submit" disabled={queue.active||queue.items.length>=20}>Add scene</Button>
    </form>
    {queue.items.length===0?<p className="rounded-2xl border border-dashed border-line-strong p-6 text-sm text-mute">Add a few scenes to build your own session.</p>:<ol className="space-y-2">{queue.items.map((it,i)=><li key={i} className="flex items-center gap-2 rounded-xl bg-surface p-3">
      <div className="min-w-0 flex-1"><p className="truncate font-medium">{i+1}. {getScene(it.sceneId)?.title??'Missing scene'}</p><p className="text-xs text-mute">{it.minutes} minutes{queue.active&&queue.index===i?' · now playing':''}</p></div>
      <button type="button" aria-label={'Move scene '+(i+1)+' up'} disabled={queue.active||i===0} onClick={()=>queue.move(i,-1)} className="p-2 disabled:opacity-30">↑</button>
      <button type="button" aria-label={'Move scene '+(i+1)+' down'} disabled={queue.active||i===queue.items.length-1} onClick={()=>queue.move(i,1)} className="p-2 disabled:opacity-30">↓</button>
      <button type="button" aria-label={'Remove scene '+(i+1)} disabled={queue.active} onClick={()=>queue.remove(i)} className="p-2 disabled:opacity-30">×</button>
    </li>)}</ol>}
    {queue.active?<div className="flex items-center justify-between gap-3 rounded-xl border border-line p-3"><span className="text-sm">Time left: {formatClock(((active?.minutes??1)*60-queue.elapsed)*1000)}</span><Button variant="ghost" onClick={queue.stop}>Stop queue</Button></div>:<Button variant="primary" disabled={!queue.items.length} onClick={start}>Start playlist</Button>}
  </section>;
}
