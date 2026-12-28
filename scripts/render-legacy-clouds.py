"""Genuine 2016 aircraft cloud footage by Fastily (CC BY-SA 4.0) behind
the original fictional AI aircraft cabin frame. No recorded audio.
Usage: python scripts/render-legacy-clouds.py silent.webm original.webp output-dir
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import subprocess,sys,tempfile
src,art,out=map(Path,sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as td:
 td=Path(td);im=Image.open(art).convert('RGBA').resize((1280,720),Image.Resampling.LANCZOS)
 # Inner curved aperture traced in the original art. The original fictional wing
 # is removed completely; the moving clip contains the genuine wing and clouds.
 pts=[(185,0),(1106,0),(1120,30),(1137,75),(1148,130),(1151,200),(1147,270),(1139,350),(1128,422),(1115,488),(1095,549),(1067,600),(1038,640),(999,676),(958,700),(915,715),(886,720),(364,720),(315,705),(267,681),(231,651),(203,615),(179,575),(161,525),(146,470),(137,408),(132,340),(137,270),(137,202),(141,136),(150,84),(165,40)]
 mask=Image.new('L',(1280,720),255);ImageDraw.Draw(mask).polygon(pts,fill=0);mask=mask.filter(ImageFilter.GaussianBlur(1.8));im.putalpha(mask);im.save(td/'matte.png')
 # 17.5s from stable shot, slightly slowed to 21s, then dissolve one second.
 subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-ss','0.6','-t','17.5','-i',str(src),'-filter_threads','1','-vf','scale=1280:720:flags=lanczos,eq=contrast=1.025:saturation=1.025,setpts=1.2*(PTS-STARTPTS),fps=24,tpad=stop_mode=clone:stop_duration=0.2,trim=end_frame=504,format=yuv420p','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','18','-g','48',str(td/'moving.mp4')],check=True)
 filters="[0:v]split=3[a][b][c];[a]trim=end_frame=24,setpts=PTS-STARTPTS,fps=24,settb=1/24[head];[b]trim=start_frame=24:end_frame=480,setpts=PTS-STARTPTS[mid];[c]trim=start_frame=480:end_frame=504,setpts=PTS-STARTPTS,fps=24,settb=1/24[tail];[tail][head]xfade=transition=fade:duration=1:offset=0[blend];[blend][mid]concat=n=2:v=1:a=0,fps=24[loop];[loop][1:v]overlay=0:0:format=auto,format=yuv420p[v]"
 subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(td/'moving.mp4'),'-i',str(td/'matte.png'),'-filter_complex_threads','1','-filter_complex',filters,'-map','[v]','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','2800k','-maxrate','3300k','-bufsize','5600k','-g','48','-movflags','+faststart',str(out/'720p.mp4')],check=True)
 subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(out/'720p.mp4'),'-vf','scale=854:480:flags=lanczos','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','1150k','-maxrate','1450k','-bufsize','2300k','-g','48','-movflags','+faststart',str(out/'480p.mp4')],check=True)
 subprocess.run(['ffmpeg','-y','-v','error','-ss','4','-i',str(out/'720p.mp4'),'-frames:v','1','-c:v','libwebp','-quality','91',str(out/'poster.webp')],check=True)
