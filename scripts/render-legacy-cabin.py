"""Original WindowEscape photographic-style cabin still, animated mist and lamp.
No real camera footage. Existing photo-style art has fine rain already; live
weather remains separately controllable in the app. Requires Pillow/numpy/ffmpeg.
Usage: python scripts/render-legacy-cabin.py original.webp output-dir
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, math, subprocess, sys
src,out=map(Path,sys.argv[1:3]);out.mkdir(parents=True,exist_ok=True)
W,H,T,FPS=1280,720,20,24
base=Image.open(src).convert('RGB').resize((W,H),Image.Resampling.LANCZOS)
a=np.asarray(base).astype(np.float32)
Y,X=np.mgrid[:H,:W].astype(np.float32)
# Mask the actual central pane and exclude foreground surfaces.
mask=Image.new('L',(W,H));d=ImageDraw.Draw(mask);d.rectangle((280,29,1019,488),fill=255);mask=mask.filter(ImageFilter.GaussianBlur(5))
win=np.asarray(mask,dtype=np.float32)/255
# Layer of slowly moving low mist in the distant valley, with tapered edges.
valley=np.exp(-((Y-306)/83)**2)*win
warm=np.exp(-((X-208)/94)**2-((Y-489)/94)**2)
lamp=np.exp(-((X-205)/34)**2-((Y-487)/40)**2)
def render(t):
 phase=math.tau*t/T
 n=(np.sin(X*.017+Y*.030+phase)*.5+.5)*(.5+.5*np.sin(X*.007-Y*.019-phase*2))
 fog=valley*(.035+.085*n)
 f=a*(1-fog[:,:,None])+np.array([154,176,184])[None,None,:]*fog[:,:,None]
 flame=.50*math.sin(phase*11)+.30*math.sin(phase*17+.9)+.20*math.sin(phase*29+1.8)
 f+=((warm*3.5+lamp*9.0)*flame)[:,:,None]*np.array([1,.65,.28])[None,None,:]
 # Subtle cup steam, translucent, centered just above the mug.
 steam=np.zeros((H,W),np.float32)
 for k in range(3):
  cx=323+13*np.sin((Y-442)*.055+phase*2+k*2.1)+k*4
  fade=np.exp(-((Y-434+k*8)/20)**2)*np.clip((481-Y)/22,0,1)*np.clip((Y-380)/25,0,1)
  steam+=np.exp(-((X-cx)/(2.3+k*1.5))**2)*fade*(.017+.012*math.sin(phase*3+k))
 steam=np.clip(steam,0,.11)
 f=f*(1-steam[:,:,None])+np.array([216,228,225])[None,None,:]*steam[:,:,None]
 return Image.fromarray(np.clip(f,0,255).astype(np.uint8))
master=out/'720p.mp4'
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(FPS),'-i','pipe:0','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','20','-g','48','-pix_fmt','yuv420p','-movflags','+faststart',str(master)]
p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i in range(FPS*T):
 im=render(i/FPS)
 if i==0: im.save(out/'poster.webp',quality=91)
 p.stdin.write(im.tobytes())
p.stdin.close()
if p.wait():raise RuntimeError('encode failed')
subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(master),'-vf','scale=854:480:flags=lanczos','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','21','-g','48','-movflags','+faststart',str(out/'480p.mp4')],check=True)
