"""Real Rigi train landscape in an original photographic-style carriage matte.
Original source: Ddayzzz, CC BY-SA 4.0. Simulated blue-hour grade; not an actual
rainy nighttime recording. Existing original WindowEscape still used as foreground.
Usage: python scripts/render-legacy-train.py silent.webm original.webp output-dir
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import subprocess,sys,tempfile
src,art,out=map(Path,sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as td:
 td=Path(td);im=Image.open(art).convert('RGBA');w,h=im.size
 # Matte follows the actual inner curved window opening, retaining lamp, trim,
 # vintage seat and interior. Use a slight inward feather around the glass edge.
 pts=[(254,200),(260,153),(283,119),(327,99),(389,81),(528,60),(734,36),(955,8),(1050,0),(1525,0),(1550,12),(1571,37),(1580,75),(1580,754),(1573,801),(1552,843),(1517,865),(1479,871),(1370,862),(1120,832),(825,802),(565,774),(356,744),(302,731),(274,712),(263,683),(254,640)]
 mask=Image.new('L',(w,h),255);ImageDraw.Draw(mask).polygon(pts,fill=0);mask=mask.filter(ImageFilter.GaussianBlur(2.0));im.putalpha(mask);im.resize((1280,720),Image.Resampling.LANCZOS).save(td/'matte.png')
 # Wikimedia 1080p transcode of the native 4K original, landscape-only passage.
 # The actual recording was sunny; a cool blue grade simulates the scene's night.
 subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-ss','35','-t','14','-i',str(src),'-filter_threads','1','-vf','crop=1728:972:72:54,scale=1280:720:flags=lanczos,format=rgb24,colorchannelmixer=rr=.44:gg=.61:bb=.86,format=yuv420p,setpts=1.5*(PTS-STARTPTS),fps=24,tpad=stop_mode=clone:stop_duration=0.1,trim=end_frame=504','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','18','-g','48',str(td/'moving.mp4')],check=True)
 filters="[0:v]split=3[a][b][c];[a]trim=end_frame=24,setpts=PTS-STARTPTS,fps=24,settb=1/24[head];[b]trim=start_frame=24:end_frame=480,setpts=PTS-STARTPTS[mid];[c]trim=start_frame=480:end_frame=504,setpts=PTS-STARTPTS,fps=24,settb=1/24[tail];[tail][head]xfade=transition=fade:duration=1:offset=0[blend];[blend][mid]concat=n=2:v=1:a=0,fps=24[loop];[loop][1:v]overlay=0:0:format=auto,format=yuv420p[v]"
 subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(td/'moving.mp4'),'-i',str(td/'matte.png'),'-filter_complex_threads','1','-filter_complex',filters,'-map','[v]','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','3150k','-maxrate','3850k','-bufsize','6300k','-g','48','-movflags','+faststart',str(out/'720p.mp4')],check=True)
 subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(out/'720p.mp4'),'-vf','scale=854:480:flags=lanczos','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','1350k','-maxrate','1700k','-bufsize','2700k','-g','48','-movflags','+faststart',str(out/'480p.mp4')],check=True)
 subprocess.run(['ffmpeg','-y','-v','error','-ss','4','-i',str(out/'720p.mp4'),'-frames:v','1','-c:v','libwebp','-quality','91',str(out/'poster.webp')],check=True)
