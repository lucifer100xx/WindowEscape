"""Real 2023 Egyptian rainy waterfront by Myousry6666 (CC BY-SA 4.0)
composited behind the original fictional AI library. No source audio.
Usage: python scripts/render-legacy-library.py silent.webm original.webp output-dir
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import subprocess,sys,tempfile
src,art,out=map(Path,sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
with tempfile.TemporaryDirectory() as td:
 td=Path(td);im=Image.open(art).convert('RGBA').resize((1280,720),Image.Resampling.LANCZOS)
 # Hand trace the actual arched glass panes from the original still; preserve
 # mullions, flowers, lamp, books and all indoor objects.
 mask=Image.new('L',(1280,720),255);d=ImageDraw.Draw(mask)
 def poly(pts,fill=0):d.polygon([(int(x*1280/900),int(y*720/507)) for x,y in pts],fill=fill)
 poly([(265,102),(270,68),(286,42),(315,15),(335,0),(446,0),(446,104),(338,104),(336,95),(347,67),(369,41),(392,23),(404,16),(393,11),(374,22),(352,44),(332,69),(329,104)])
 poly([(455,0),(574,0),(598,20),(618,42),(632,69),(638,104),(570,104),(562,69),(548,45),(527,25),(506,10),(497,15),(519,32),(540,54),(553,79),(560,104),(455,104)])
 poly([(265,113),(330,113),(330,247),(310,247),(310,228),(298,211),(281,202),(265,197)])
 poly([(339,113),(447,113),(447,248),(339,248)])
 poly([(455,113),(563,113),(563,248),(455,248)])
 poly([(571,113),(637,113),(637,247),(571,248)])
 poly([(265,280),(309,270),(329,270),(329,319),(265,319)])
 poly([(339,259),(447,259),(447,320),(339,320)])
 poly([(455,259),(563,259),(563,320),(455,320)])
 poly([(571,259),(614,259),(607,273),(601,294),(600,318),(571,320)])
 # Keep flower/leaf silhouette and the lamp on the foreground. Preserve bars
 # and irregular original arches instead of overlaying the entire frame.
 poly([(600,264),(611,245),(633,239),(647,241),(647,323),(599,323)],255)
 mask=mask.filter(ImageFilter.GaussianBlur(1.6));im.putalpha(mask);im.save(td/'matte.png')
 # Build full frame of the actual waterfront inside its window aperture, with
 # cropped shoreline view at x=265..638, y=0..325. No title cards or end credits.
 subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-ss','6','-t','21','-i',str(src),'-filter_threads','1','-vf','crop=1260:1080:330:0,scale=540:463:flags=lanczos,pad=1280:720:375:0:color=black,eq=brightness=0.005:contrast=1.04:saturation=0.93,fps=24,tpad=stop_mode=clone:stop_duration=0.1,trim=end_frame=504,format=yuv420p','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','18','-g','48',str(td/'moving.mp4')],check=True)
 filters="[0:v]split=3[a][b][c];[a]trim=end_frame=24,setpts=PTS-STARTPTS,fps=24,settb=1/24[head];[b]trim=start_frame=24:end_frame=480,setpts=PTS-STARTPTS[mid];[c]trim=start_frame=480:end_frame=504,setpts=PTS-STARTPTS,fps=24,settb=1/24[tail];[tail][head]xfade=transition=fade:duration=1:offset=0[blend];[blend][mid]concat=n=2:v=1:a=0,fps=24[loop];[loop][1:v]overlay=0:0:format=auto,format=yuv420p[v]"
 subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(td/'moving.mp4'),'-i',str(td/'matte.png'),'-filter_complex_threads','1','-filter_complex',filters,'-map','[v]','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','2500k','-maxrate','3100k','-bufsize','5000k','-g','48','-movflags','+faststart',str(out/'720p.mp4')],check=True)
 subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(out/'720p.mp4'),'-vf','scale=854:480:flags=lanczos','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','1150k','-maxrate','1450k','-bufsize','2300k','-g','48','-movflags','+faststart',str(out/'480p.mp4')],check=True)
 subprocess.run(['ffmpeg','-y','-v','error','-ss','4','-i',str(out/'720p.mp4'),'-frames:v','1','-c:v','libwebp','-quality','91',str(out/'poster.webp')],check=True)
