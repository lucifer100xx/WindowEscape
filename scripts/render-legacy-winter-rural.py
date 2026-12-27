"""Original AI photographic-style Bengal art, with separately authored motion.
Usage: python scripts/render-legacy-winter-rural.py winter-morning|rural-night
No recorded footage or music used. Requires Pillow, NumPy, FFmpeg.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
import math, random, subprocess, sys

scene=sys.argv[1]
assert scene in ('winter-morning','rural-night')
W,H,T,FPS=1280,720,20,24
root=Path(__file__).resolve().parent.parent
out=root/'public/media/scenes'/scene/'cinematic'
out.mkdir(parents=True,exist_ok=True)
base=Image.open(root/'public/cinematic'/f'{scene}.webp').convert('RGB').resize((W,H),Image.Resampling.LANCZOS)
Y,X=np.mgrid[:H,:W].astype(np.float32)
def gauss(x,y,sx,sy):return np.exp(-((X-x)/sx)**2-((Y-y)/sy)**2)
def poly(points):
    mask=Image.new('L',(W,H))
    ImageDraw.Draw(mask).polygon([(int(x*W/900),int(y*H/507)) for x,y in points],fill=255)
    return mask.filter(ImageFilter.GaussianBlur(4))
pond=poly([(143,286),(336,291),(562,310),(805,344),(805,455),(680,431),(570,452),(474,441),(402,420),(319,402),(245,377),(181,340)])
grass=poly([(0,305),(900,284),(900,507),(0,507)])
field=poly([(0,266),(900,273),(900,307),(0,337)])
rng=random.Random(61)
flies=[(rng.uniform(145,580),rng.uniform(510,620),rng.uniform(8,25),rng.uniform(7,16),rng.uniform(0,math.tau),rng.randint(1,4)) for _ in range(13)]
# Only move textured foreground grass or pond; house, sky, moon and frame stay stable.
def deform(phase,mask,region,uv):
    mesh=[]
    left,top,right,bottom=region
    for y in range(top,bottom,12):
        y1=min(bottom,y+12)
        for x in range(left,right,32):
            x1=min(right,x+32)
            mesh.append(((x,y,x1,y1),(*uv(x,y,phase),*uv(x,y1,phase),*uv(x1,y1,phase),*uv(x1,y,phase))))
    moved=base.transform((W,H),Image.Transform.MESH,mesh,Image.Resampling.BICUBIC)
    frame=base.copy();frame.paste(moved,mask=mask)
    return np.asarray(frame).astype(np.float32)
def render(t):
    p=math.tau*t/T
    if scene=='winter-morning':
        def uv(x,y,p):
            d=max(0,min(1,(y-410)/260))*min(1,x/60,(W-x)/60,(H-y)/40)
            return x+d*(2.8*math.sin(x*.026+y*.017-p*3)+1.9*math.sin(x*.008-y*.013+p*2)),y+d*.8*math.sin(x*.015+p*3)
        f=deform(p,grass,(0,360,W,H),uv)
        # Low morning fog, horizontal flows and finer drifting banks near treeline.
        waves=(.5+.5*np.sin(X*.010-Y*.021-p))* (.65+.35*np.sin(X*.004+Y*.025+p*2))
        mist=np.exp(-((Y-(333+6*np.sin(X*.003+p)))/40)**2)*(.026+.082*waves)
        mist+=np.exp(-((Y-360)/28)**2)*(.012+.036*(.5+.5*np.sin(X*.017+p*2)))
        f=f*(1-mist[:,:,None])+np.array([215,208,182])*mist[:,:,None]
        f+=((gauss(417,210,110,78)*1.2)*math.sin(p))[:,:,None]*np.array([1,.65,.27])
    else:
        def uv(x,y,p):
            d=max(0,min(1,(y-380)/190))*min(1,max(0,(x-170)/40),max(0,(1160-x)/40))
            return x+d*(3.2*math.sin(y*.122+x*.006+p*4)+1.7*math.sin(y*.069-x*.009-p*5)),y+d*.9*math.sin(y*.091+x*.004+p*3)
        f=deform(p,pond,(170,365,1160,675),uv)
        # Flickering warm points in village windows and their reflected light.
        for x,y in ((380,350),(775,350),(1020,354)):
            light=gauss(x,y,11,8)+.42*gauss(x,y+108,12,26)
            f+=light[:,:,None]*(2.0*math.sin(p*7+x)+1.2*math.sin(p*11+x*.3))*np.array([1,.65,.25])
        frame=Image.fromarray(np.clip(f,0,255).astype(np.uint8))
        glow=Image.new('RGB',(W,H));draw=ImageDraw.Draw(glow)
        for x,y,dx,dy,phase,n in flies:
            cx=x+dx*math.sin(p*n+phase);cy=y+dy*math.sin(p*(n+1)+phase*.8)
            pulse=max(0,math.sin(p*(n+3)+phase))**3
            r=1.2+.6*pulse
            draw.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(int(107*pulse),int(118*pulse),int(25*pulse)))
        from PIL import ImageChops
        return ImageChops.add(ImageChops.add(frame,glow.filter(ImageFilter.GaussianBlur(3)),scale=1),glow)
    return Image.fromarray(np.clip(f,0,255).astype(np.uint8))

master=out/'720p.mp4'
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(FPS),'-i','pipe:0','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','20','-g','48','-pix_fmt','yuv420p','-movflags','+faststart',str(master)]
p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i in range(FPS*T):
    im=render(i/FPS)
    if i==0:im.save(out/'poster.webp',quality=91)
    p.stdin.write(im.tobytes())
p.stdin.close()
if p.wait():raise RuntimeError('encode failed')
subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(master),'-vf','scale=854:480:flags=lanczos','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','21','-g','48','-movflags','+faststart',str(out/'480p.mp4')],check=True)
