"""Crop the actual 2019 Rail to Nature photo by রাইফেল (CC BY-SA 3.0)
and animate its view behind the original fictional AI carriage. A photo
animation, NOT camera footage. No source audio.
Usage: python scripts/render-legacy-village-train.py rail.jpg original.webp output-dir
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter,ImageEnhance
import math,subprocess,sys,tempfile
src,art,out=map(Path,sys.argv[1:4]);out.mkdir(parents=True,exist_ok=True)
W,H,T,FPS=1280,720,20,24
base=Image.open(art).convert('RGB').resize((W,H),Image.Resampling.LANCZOS)
photo=Image.open(src).convert('RGB')
# Follow the original inner window, keeping the trim and not including any occupants
# in the photographed train. The crop stops at x=1900, before the nearby carriage.
mask=Image.new('L',(W,H));d=ImageDraw.Draw(mask)
d.polygon([(142,126),(146,103),(162,79),(187,61),(220,53),(1066,15),(1105,18),(1132,30),(1150,51),(1161,80),(1166,122),(1164,628),(1157,642),(1140,649),(148,636),(142,614)],fill=255)
mask=mask.filter(ImageFilter.GaussianBlur(1.8))
p=photo.crop((70,120,1900,1460))
p=ImageEnhance.Color(p).enhance(.94)
p=ImageEnhance.Contrast(p).enhance(1.035)
# Subtle periodic parallax-style movement of the real still, not a forward-moving
# video claim. Sky and rail scenery remain unwarped, original frame remains fixed.
def frame(i):
 t=i/FPS
 ph=2*math.pi*t/T
 # window pixels fit a 1.52 ratio crop; tiny slow reversible drift keeps seam stable.
 x=24+10*math.sin(ph)
 y=50+9*math.sin(ph+.8)
 cw,ch=1768,1168
 im=p.transform((W,H),Image.Transform.EXTENT,(x,y,x+cw,y+ch),Image.Resampling.BICUBIC)
 result=base.copy();result.paste(im,mask=mask);return result
tmp=tempfile.TemporaryDirectory()
master=Path(tmp.name)/'master.mp4'
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate','24','-i','pipe:0','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','20','-g','48','-pix_fmt','yuv420p','-movflags','+faststart',str(master)]
proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i in range(FPS*T):
 im=frame(i)
 if i==0:im.save(out/'poster.webp',quality=91)
 proc.stdin.write(im.tobytes())
proc.stdin.close()
if proc.wait():raise SystemExit('encode failed')
subprocess.run(['ffmpeg','-v','error','-y','-threads','2','-i',str(master),'-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','3100k','-maxrate','3550k','-bufsize','6200k','-g','48','-movflags','+faststart',str(out/'720p.mp4')],check=True)
subprocess.run(['ffmpeg','-v','error','-y','-threads','2','-i',str(master),'-vf','scale=854:480:flags=lanczos','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','1380k','-maxrate','1600k','-bufsize','2760k','-g','48','-movflags','+faststart',str(out/'480p.mp4')],check=True)
tmp.cleanup()
