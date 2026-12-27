"""Real Tokyo night timelapse composited behind original fictional AI apartment.
Source mrhayata / Flickr via Commons, CC BY-SA 2.0, no source audio. Motion
slowed from an actual timelapse; rain is supplied separately by the live renderer.
Usage: python scripts/render-legacy-tokyo.py silent.webm original.webp output-dir
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import subprocess,sys,tempfile
src,art,out=map(Path,sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as td:
 td=Path(td);im=Image.open(art).convert('RGBA');w,h=im.size
 mask=Image.new('L',(w,h),255);d=ImageDraw.Draw(mask)
 # Preserve the original three panes, window mullions, curtain and sofa.
 d.rectangle((235,0,443,850),fill=0)
 d.rectangle((497,0,1198,849),fill=0)
 d.polygon([(1257,0),(1541,0),(1541,685),(1504,688),(1481,696),(1463,712),(1452,741),(1453,850),(1257,850)],fill=0)
 mask=mask.filter(ImageFilter.GaussianBlur(2));im.putalpha(mask);im.resize((1280,720),Image.Resampling.LANCZOS).save(td/'matte.png')
 # Last stable nighttime passage, excluding end-title fade. Crop dark excess sky.
 subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-ss','52','-t','5.5','-i',str(src),'-filter_threads','1','-vf','crop=1600:900:0:180,scale=1280:720:flags=lanczos,format=rgb24,colorchannelmixer=rr=.96:gg=.98:bb=1.08,format=yuv420p,setpts=3.818181818*(PTS-STARTPTS),fps=24,tpad=stop_mode=clone:stop_duration=0.2,trim=end_frame=504','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','18','-g','48',str(td/'moving.mp4')],check=True)
 filt="[0:v]split=3[a][b][c];[a]trim=end_frame=24,setpts=PTS-STARTPTS,fps=24,settb=1/24[head];[b]trim=start_frame=24:end_frame=480,setpts=PTS-STARTPTS[mid];[c]trim=start_frame=480:end_frame=504,setpts=PTS-STARTPTS,fps=24,settb=1/24[tail];[tail][head]xfade=transition=fade:duration=1:offset=0[blend];[blend][mid]concat=n=2:v=1:a=0,fps=24[loop];[loop][1:v]overlay=0:0:format=auto,format=yuv420p[v]"
 subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(td/'moving.mp4'),'-i',str(td/'matte.png'),'-filter_complex_threads','1','-filter_complex',filt,'-map','[v]','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','2600k','-maxrate','3100k','-bufsize','5200k','-g','48','-movflags','+faststart',str(out/'720p.mp4')],check=True)
 subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(out/'720p.mp4'),'-vf','scale=854:480:flags=lanczos','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','1150k','-maxrate','1450k','-bufsize','2300k','-g','48','-movflags','+faststart',str(out/'480p.mp4')],check=True)
 subprocess.run(['ffmpeg','-y','-v','error','-ss','4','-i',str(out/'720p.mp4'),'-frames:v','1','-c:v','libwebp','-quality','92',str(out/'poster.webp')],check=True)
