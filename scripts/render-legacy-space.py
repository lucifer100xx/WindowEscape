"""NASA Johnson Space Center astronaut Earth observations (ISS073 25 May 2025),
US public-domain imagery, rotated and slightly graded behind fictional AI frame.
No logo, soundtrack or human figure. Usage: python script source.mp4 artwork.webp output-dir.
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import subprocess,sys,tempfile
src,art,out=map(Path,sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as td:
 td=Path(td);im=Image.open(art).convert('RGBA').resize((1280,720),Image.Resampling.LANCZOS)
 pts=[(195,57),(1083,57),(1115,63),(1148,81),(1170,107),(1186,139),(1190,180),(1190,483),(1184,523),(1167,557),(1144,582),(1115,600),(1080,610),(196,610),(160,601),(133,585),(112,560),(98,529),(93,495),(93,168),(100,130),(118,100),(143,78),(170,63)]
 mask=Image.new('L',(1280,720),255);ImageDraw.Draw(mask).polygon(pts,fill=0);mask=mask.filter(ImageFilter.GaussianBlur(1.8));im.putalpha(mask);im.save(td/'matte.png')
 # 14s actual day orbit above Earth; 180 degree orientation correction,
 # crop peripheral station structure at the edges, gently slow to 21s.
 subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-ss','42','-t','14','-i',str(src),'-filter_threads','1','-vf','hflip,vflip,crop=1200:674:0:56,scale=1280:720:flags=lanczos,setsar=1,eq=contrast=1.025:saturation=1.07,setpts=1.5*(PTS-STARTPTS),fps=24,tpad=stop_mode=clone:stop_duration=0.2,trim=end_frame=504,format=yuv420p','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','18','-g','48',str(td/'moving.mp4')],check=True)
 filters="[0:v]split=3[a][b][c];[a]trim=end_frame=24,setpts=PTS-STARTPTS,fps=24,settb=1/24[head];[b]trim=start_frame=24:end_frame=480,setpts=PTS-STARTPTS[mid];[c]trim=start_frame=480:end_frame=504,setpts=PTS-STARTPTS,fps=24,settb=1/24[tail];[tail][head]xfade=transition=fade:duration=1:offset=0[blend];[blend][mid]concat=n=2:v=1:a=0,fps=24[loop];[loop][1:v]overlay=0:0:format=auto,format=yuv420p[v]"
 subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(td/'moving.mp4'),'-i',str(td/'matte.png'),'-filter_complex_threads','1','-filter_complex',filters,'-map','[v]','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','2850k','-maxrate','3300k','-bufsize','5700k','-g','48','-movflags','+faststart',str(out/'720p.mp4')],check=True)
 subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(out/'720p.mp4'),'-vf','scale=854:480:flags=lanczos,setsar=1','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','1250k','-maxrate','1550k','-bufsize','2500k','-g','48','-movflags','+faststart',str(out/'480p.mp4')],check=True)
 subprocess.run(['ffmpeg','-y','-v','error','-ss','4','-i',str(out/'720p.mp4'),'-frames:v','1','-c:v','libwebp','-quality','91',str(out/'poster.webp')],check=True)
