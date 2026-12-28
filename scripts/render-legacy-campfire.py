"""Composite real public-domain campfire flame by Cary Bass (Fire.ogv) into
the original fictional AI desert scene. Isolated real flames, authored sand
glow and sparks; no recorded audio. Usage: python script fire.ogv art.webp output-dir.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter,ImageChops
import numpy as np,math,random,subprocess,sys,tempfile
src,art,out=map(Path,sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
W,H,T,FPS=1280,720,20,24
base=Image.open(art).convert('RGB').resize((W,H),Image.Resampling.LANCZOS)
# Remove the original static flame tongue (not the logs or rocks) by a
# softened patch of neighbouring dune, keeping all original stars and ember bed.
mask=Image.new('L',(W,H));d=ImageDraw.Draw(mask)
d.polygon([(555,470),(582,446),(617,444),(648,470),(681,518),(693,557),(675,586),(653,599),(571,598),(560,573)],fill=255)
mask=mask.filter(ImageFilter.GaussianBlur(8))
shift=Image.new('RGB',(W,H));shift.paste(base,(-168,0))
clean=base.copy();clean.paste(shift,mask=mask)
# Preserve original embers/logs in the low centre. Crop the actual fire from
# the 480x640 portrait recording, slow it, and assemble a continuous loop.
with tempfile.TemporaryDirectory() as td:
 td=Path(td)
 subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-ss','0.1','-t','9','-i',str(src),'-filter_threads','1','-vf','crop=360:440:60:80,scale=154:190:flags=lanczos,setpts=2.333333*(PTS-STARTPTS),fps=24,tpad=stop_mode=clone:stop_duration=0.2,trim=end_frame=504,format=yuv420p','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','16',str(td/'master.mp4')],check=True)
 filters="[0:v]split=3[a][b][c];[a]trim=end_frame=24,setpts=PTS-STARTPTS,fps=24,settb=1/24[head];[b]trim=start_frame=24:end_frame=480,setpts=PTS-STARTPTS[mid];[c]trim=start_frame=480:end_frame=504,setpts=PTS-STARTPTS,fps=24,settb=1/24[tail];[tail][head]xfade=transition=fade:duration=1:offset=0[blend];[blend][mid]concat=n=2:v=1:a=0,fps=24,format=rgb24[v]"
 raw=subprocess.check_output(['ffmpeg','-v','error','-threads','2','-i',str(td/'master.mp4'),'-filter_complex_threads','1','-filter_complex',filters,'-map','[v]','-f','rawvideo','-pix_fmt','rgb24','-'])
 frames=np.frombuffer(raw,dtype=np.uint8).reshape(-1,190,154,3)
 assert len(frames)==480
Y,X=np.mgrid[:H,:W].astype(np.float32)
glow=np.exp(-((X-640)/270)**2-((Y-648)/105)**2)
interior=np.asarray(clean,dtype=np.float32)
rng=random.Random(313)
embers=[(rng.uniform(582,665),rng.uniform(0,1),rng.uniform(-38,42),rng.uniform(65,180),rng.uniform(.55,1.5),rng.randint(1,3)) for _ in range(30)]
def frame(i):
 t=i/FPS;phase=math.tau*t/T
 f=frames[i].astype(np.float32)
 # Use a smooth brightness key to remove the real recording's black backdrop,
 # retain all natural flame colour, and warm the nearby sand from actual luminance.
 f=np.clip((f-7)*1.02,0,255)
 bright=np.max(f,axis=2)/255
 intensity=float(np.mean(bright))
 strength=4+intensity*19
 base=np.clip(interior+glow[:,:,None]*(strength+2.5*math.sin(phase*17))*np.array([1,.39,.11]),0,255).astype(np.uint8)
 out=Image.fromarray(base)
 # Screen layering is physically appropriate for an emissive flame. Add the
 # real flame at the original campfire's centre and preserve actual rocks.
 p=(561,420);patch=out.crop((p[0],p[1],p[0]+154,p[1]+190))
 out.paste(ImageChops.screen(patch,Image.fromarray(f.astype(np.uint8))),p)
 # Sparse sparks drift upward with smooth life envelopes and no reset jumps.
 spark=Image.new('RGB',(W,H));d=ImageDraw.Draw(spark)
 for x,offset,dx,dy,r,n in embers:
  age=(offset+n*t/T)%1
  cx=x+dx*age+6*math.sin(phase*n+offset*math.tau)
  cy=593-dy*age;alpha=math.sin(math.pi*age)**1.2*(1-age)
  c=(int(220*alpha),int(95*alpha),int(16*alpha))
  d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=c)
 return ImageChops.add(ImageChops.add(out,spark.filter(ImageFilter.GaussianBlur(2))),spark)
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pixel_format','rgb24','-video_size','1280x720','-framerate','24','-i','pipe:0','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','2600k','-maxrate','3100k','-bufsize','5200k','-g','48','-pix_fmt','yuv420p','-movflags','+faststart',str(out/'720p.mp4')]
proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i in range(480):
 im=frame(i)
 if i==0:im.save(out/'poster.webp',quality=91)
 proc.stdin.write(im.tobytes())
proc.stdin.close()
if proc.wait():raise RuntimeError('encode failed')
subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(out/'720p.mp4'),'-vf','scale=854:480:flags=lanczos','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','1150k','-maxrate','1450k','-bufsize','2300k','-g','48','-movflags','+faststart',str(out/'480p.mp4')],check=True)
