"""Original AI photographic-style winter cottage and cafe, distinct authored
atmospheric animation, not real camera footage. No music or source audio.
Usage: python scripts/render-legacy-cozy-motion.py scene-id
"""
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter,ImageChops
import numpy as np,math,random,subprocess,sys
scene=sys.argv[1];assert scene in ('snowy-mountain-cottage','rainy-coffee-shop')
W,H,T,FPS=1280,720,20,24
root=Path(__file__).resolve().parent.parent
out=root/'public/media/scenes'/scene/'cinematic';out.mkdir(parents=True,exist_ok=True)
base=Image.open(root/'public/cinematic'/f'{scene}.webp').convert('RGB').resize((W,H),Image.Resampling.LANCZOS)
a=np.asarray(base).astype(np.float32)
Y,X=np.mgrid[:H,:W].astype(np.float32)
def gauss(x,y,sx,sy):return np.exp(-((X-x)/sx)**2-((Y-y)/sy)**2)
def panes(polys):
 im=Image.new('L',(W,H));d=ImageDraw.Draw(im)
 for p in polys:d.polygon([(int(x*W/900),int(y*H/507)) for x,y in p],fill=255)
 return im.filter(ImageFilter.GaussianBlur(1.8))
if scene=='snowy-mountain-cottage':
 win=panes([[(76,61),(179,59),(179,208),(76,208)],[(76,216),(179,217),(179,367),(154,368),(128,317),(76,279)],[(238,56),(696,49),(696,383),(238,374)],[(755,52),(872,50),(872,101),(818,137),(818,174),(871,176),(873,199),(755,199)],[(756,218),(872,218),(872,265),(837,295),(838,366),(755,379)]])
 light=gauss(1233,488,32,43);warm=gauss(1218,523,75,63)
 steam_x,steam_y=133,410
 rng=random.Random(319)
 # Falling flakes wrap outside visible window and return after integer cycles;
 # three depth sizes and speeds, low-contrast optical blur in foreground.
 drops=[(rng.uniform(0,W),rng.uniform(0,H+120),rng.uniform(.4,2.1),rng.randint(1,3),rng.uniform(0,math.tau)) for _ in range(95)]
 fog_base=np.exp(-((Y-311)/57)**2)*np.asarray(win,dtype=np.float32)/255
else:
 win=panes([[(104,58),(199,15),(199,351),(103,367)],[(244,0),(665,0),(665,287),(244,350)],[(699,0),(757,0),(757,282),(699,290)]])
 light=gauss(249,604,30,36);warm=gauss(251,614,90,58)
 steam_x,steam_y=753,532
 rng=random.Random(417)
 drops=[(rng.uniform(148,1075),rng.uniform(0,H+80),rng.uniform(.5,1.6),rng.randint(1,3),rng.uniform(0,math.tau)) for _ in range(35)]
 winarr=np.asarray(win,dtype=np.float32)/255
 reflection=gauss(570,410,55,70)*winarr
steam_mask=np.clip((steam_y-Y)/20,0,1)*np.clip((Y-(steam_y-83))/26,0,1)
def render(t):
 p=math.tau*t/T
 # The original high-resolution image stays sharp and undistorted. Light
 # flicker and floating mist are deliberately restrained and loop-periodic.
 f=a.copy()
 flame=.5*math.sin(p*17)+.3*math.sin(p*23+.8)+.2*math.sin(p*37+1.6)
 f+=((light*12+warm*3.5)*flame)[:,:,None]*np.array([1,.59,.22])
 if scene=='snowy-mountain-cottage':
  fog=fog_base*(.023+.054*(.5+.5*np.sin(X*.009-Y*.018+p)))
  f=f*(1-fog[:,:,None])+np.array([211,227,235])*fog[:,:,None]
 else:
  shimmer=reflection*(1.2*math.sin(p*3)+.9*math.sin(p*7+.5))
  f+=shimmer[:,:,None]*np.array([1,.7,.28])
 # Moving, translucent cup steam, faded entirely before reaching the table.
 steam=np.zeros((H,W),np.float32)
 for k in range(3):
  cx=steam_x+9*np.sin((Y-steam_y)*.075+p*2+k*2.09)+k*3
  fade=np.exp(-((Y-(steam_y-38-k*6))/25)**2)*steam_mask
  steam+=np.exp(-((X-cx)/(3.2+k*1.7))**2)*fade*(.026+.017*math.sin(p*3+k))
 steam=np.clip(steam,0,.12)
 f=f*(1-steam[:,:,None])+np.array([226,231,228])*steam[:,:,None]
 frame=Image.fromarray(np.clip(f,0,255).astype(np.uint8))
 # Separate particle sheet, clipped to real visible aperture. Render bright
 # edges diffuse and keep slow droplets snow-mist behind intact foreground.
 layer=Image.new('L',(W,H));d=ImageDraw.Draw(layer)
 for x,y,r,n,phi in drops:
  cy=(y+(H+120)*n*t/T)%(H+120)-70
  cx=x+12*math.sin(p*n+phi)
  pulse=.75+.25*math.sin(p*4+phi)
  if scene=='snowy-mountain-cottage':
   value=int((42+25*r)*pulse);d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=value)
  else:
   value=int((27+14*r)*pulse);d.line((cx,cy-10*r,cx+.8,cy),fill=value,width=max(1,int(r)));d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=int(value*.8))
 layer=ImageChops.multiply(layer.filter(ImageFilter.GaussianBlur(.65 if scene=='rainy-coffee-shop' else .8)),win)
 tint=Image.new('RGB',(W,H),(220,232,244) if scene=='snowy-mountain-cottage' else (201,215,217))
 frame.paste(tint,mask=layer)
 return frame
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(FPS),'-i','pipe:0','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','2800k','-maxrate','3300k','-bufsize','5600k','-g','48','-pix_fmt','yuv420p','-movflags','+faststart',str(out/'720p.mp4')]
proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i in range(FPS*T):
 im=render(i/FPS)
 if i==0:im.save(out/'poster.webp',quality=91)
 proc.stdin.write(im.tobytes())
proc.stdin.close()
if proc.wait():raise RuntimeError('encode failed')
subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(out/'720p.mp4'),'-vf','scale=854:480:flags=lanczos','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','1250k','-maxrate','1550k','-bufsize','2500k','-g','48','-movflags','+faststart',str(out/'480p.mp4')],check=True)
