import {z} from 'zod';
import {sceneConfigSchema,sceneToConfig,slug,type SceneConfig} from '@/lib/backup';
import {db,getBlob,type StoredBlob} from '@/lib/idb';
import {uid} from '@/store/persist';
import {TRACK_IDS,WEATHER_KINDS,type SceneDefinition} from '@/data/types';
import {captureThumbnail,ensureRoom,probeAudio,probeVisual} from './media';
const MAGIC='WEPACK1\n';
export const MAX_PACKAGE_BYTES=512*1024**2;
const descriptor=z.object({role:z.enum(['visual','audio','thumbnail']),name:z.string().max(260),type:z.string().max(120),bytes:z.number().int().min(1).max(MAX_PACKAGE_BYTES)});
const manifest=z.object({version:z.literal(1),config:sceneConfigSchema,files:z.array(descriptor).min(1).max(6)});
type Role=z.infer<typeof descriptor>['role'];
export interface PackageFile{role:Role;name:string;blob:Blob}
/** A bounded, uncompressed local container; Blob slices avoid base64 inflation. */
export function packScene(config:SceneConfig,files:PackageFile[]):Blob{
  const meta=manifest.parse({version:1,config,files:files.map(f=>({role:f.role,name:f.name,type:f.blob.type,bytes:f.blob.size}))});
  const header=new TextEncoder().encode(JSON.stringify(meta));
  const prefix=new Uint8Array(12);prefix.set(new TextEncoder().encode(MAGIC));new DataView(prefix.buffer).setUint32(8,header.length,true);
  const result=new Blob([prefix,header,...files.map(f=>f.blob)],{type:'application/octet-stream'});
  if(result.size>MAX_PACKAGE_BYTES)throw new Error('Scene packages are limited to 512 MB. Export the config or smaller media instead.');
  return result;
}
export async function unpackScene(blob:Blob){
  if(blob.size<12||blob.size>MAX_PACKAGE_BYTES)throw new Error('Invalid scene package size.');
  const bytes=await blob.slice(0,12).arrayBuffer();
  if(new TextDecoder().decode(bytes.slice(0,8))!==MAGIC)throw new Error('Invalid WindowEscape package signature.');
  const n=new DataView(bytes).getUint32(8,true);
  if(n<2||n>200_000||12+n>blob.size)throw new Error('Invalid scene package header.');
  const parsed=manifest.safeParse(JSON.parse(await blob.slice(12,12+n).text()));
  if(!parsed.success)throw new Error('Invalid scene package metadata.');
  const {config,files}=parsed.data;
  if(files.filter(f=>f.role==='visual').length!==1||files.filter(f=>f.role==='audio').length!==config.scene.customAudio.length||files.filter(f=>f.role==='audio').length>4||files.filter(f=>f.role==='thumbnail').length>1)throw new Error('Scene package media does not match its configuration.');
  let offset=12+n;
  const unpacked=files.map(f=>{
    if(offset+f.bytes>blob.size)throw new Error('Incomplete scene package.');
    if((f.role==='visual'&&!f.type.startsWith(config.scene.media+'/'))||(f.role==='audio'&&!f.type.startsWith('audio/')&&f.type!=='video/webm'&&f.type!=='application/ogg')||(f.role==='thumbnail'&&!f.type.startsWith('image/')))throw new Error('Invalid media type in package.');
    const out={role:f.role,name:f.name,blob:blob.slice(offset,offset+f.bytes,f.type)};offset+=f.bytes;return out;
  });
  if(offset!==blob.size)throw new Error('Unexpected trailing package data.');
  return {config,files:unpacked};
}
export async function exportScenePackage(scene:SceneDefinition){
 if(scene.visual.kind!=='media')throw new Error('Only personal scenes can be exported.');
 const file=async(id:string,role:Role):Promise<PackageFile>=>{
   const record=await getBlob(id);if(!record)throw new Error('A media file is missing. Reattach it before exporting.');
   return {role,name:record.name,blob:record.blob};
 };
 const files=[await file(scene.visual.blobId,'visual'),...await Promise.all((scene.audio.custom??[]).map(a=>file(a.id,'audio')))];
 if(scene.thumbnail.startsWith('blob:id:'))files.push(await file(scene.thumbnail.slice(8),'thumbnail'));
 const blob=packScene(sceneToConfig(scene),files);
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=slug(scene.title)+'.wepack';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
export async function importScenePackage(blob:Blob):Promise<SceneDefinition>{
 const {config,files}=await unpackScene(blob),c=config.scene;
 const visual=files.find(f=>f.role==='visual')!;
 const audio=files.filter(f=>f.role==='audio');
 if(audio.some(f=>f.blob.size>200*1024**2))throw new Error('A sound file exceeds 200 MB.');
 await ensureRoom(blob.size);
 await probeVisual(visual.blob,visual.name,c.media);
 for(const a of audio)await probeAudio(a.blob,a.name);
 const suppliedThumb=files.find(f=>f.role==='thumbnail');
 const thumbnail=await captureThumbnail(suppliedThumb?.blob??visual.blob,suppliedThumb?.name??visual.name,suppliedThumb?'image':c.media);
 const now=Date.now();
 const record=(file:PackageFile):StoredBlob=>({id:uid(),blob:file.blob,name:file.name,type:file.blob.type,size:file.blob.size,createdAt:now});
 const v=record(visual),ss=audio.map(record),th=record({role:'thumbnail',name:'thumbnail.webp',blob:thumbnail});
 const d=await db(),tx=d.transaction('blobs','readwrite');
 for(const b of [v,...ss,th])await tx.store.put(b);
 await tx.done;
 const tracks=TRACK_IDS.filter(t=>(c.tracks[t]??0)>0);
 const defaults:Record<string,number>={};
 for(const t of tracks)defaults[t]=c.tracks[t]??0;
 ss.forEach((a,i)=>{defaults[a.id]=c.customAudio[i]?.level??.6;});
 return {id:'custom-'+uid(),title:c.title,description:c.description,category:c.category,collection:'custom',
  thumbnail:'blob:id:'+th.id,visual:{kind:'media',media:c.media,blobId:v.id,fileName:v.name},
  audio:{tracks,defaults,custom:ss.map((a,i)=>({id:a.id,name:c.customAudio[i]?.name??a.name}))},
  custom:{createdAt:now,updatedAt:now,brightness:c.brightness,warmth:c.warmth},time:{default:c.time,supported:[c.time]},
  weather:{supported:[...WEATHER_KINDS],defaults:{...c.weather,lightning:0}},
  license:{visuals:'Your own file',audio:'Original procedural audio and your own files',attribution:'Imported locally by you'},tags:['custom']};
}
