"""Photographic Dhaka rooftop with original AI window and synthetic moving rain.
Photo: Ibrahim Husain Meraj, CC BY-SA 3.0. Composite adaptations CC BY-SA 3.0.
No real moving camera footage claimed. Requires Pillow + numpy + ffmpeg.
Usage: python scripts/render-dhaka-window.py photo.jpg foreground.png output-dir
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
import math, random, subprocess, sys
import numpy as np
src, art, out = map(Path,sys.argv[1:4])
out.mkdir(parents=True,exist_ok=True)
W,H,FPS,T=1280,720,24,20
orig=Image.open(src).convert('RGB')
# A 16:9 view retaining roofs, greenery and apartment blocks, with a modest rainy grade.
ow,oh=orig.size; ch=round(ow*9/16); y0=min(oh-ch,345)
base=orig.crop((0,y0,ow,y0+ch)).resize((W,H),Image.Resampling.LANCZOS)
base=ImageEnhance.Color(base).enhance(.74)
base=ImageEnhance.Contrast(base).enhance(.93)
a=np.asarray(base).astype(np.float32)
a=a*np.array([.89,.95,1.04])[None,None,:]*.92+np.array([5,8,11])[None,None,:]
base=Image.fromarray(np.clip(a,0,255).astype(np.uint8))
base=Image.blend(base,Image.new('RGB',(W,H),(113,135,148)),.06)
frame=Image.open(art).convert('RGBA').resize((W,H),Image.Resampling.LANCZOS)
rng=random.Random(1028)
# Motion wraps outside the visible canvas. Integer cycles guarantee loop closure.
distant=[(rng.uniform(-150,W+150),rng.uniform(-90,H+90),rng.randint(4,9),rng.randint(12,28),rng.randint(38,73)) for _ in range(260)]
near=[(rng.uniform(-150,W+150),rng.uniform(-100,H+100),rng.randint(3,6),rng.randint(24,55),rng.randint(72,142)) for _ in range(96)]
# Stationary or slowly descending small droplets on the imagined glass.
beads=[(rng.uniform(115,W-90),rng.uniform(-25,H+25),rng.choice([0,0,1,1]),rng.uniform(1.8,4.1),rng.random()*math.tau) for _ in range(62)]
def rain_layer(t,items):
    layer=Image.new('RGBA',(W,H));d=ImageDraw.Draw(layer)
    for x0,y0,cycles,length,alpha in items:
        y=(y0+t/T*cycles*(H+180)+90)%(H+180)-90
        x=(x0-(y-y0)*.17+150)%(W+300)-150
        # low contrast, cool short exposure trails
        d.line((x,y,x+length*.17,y-length),fill=(205,225,236,alpha),width=1)
    return layer
def render(t):
    im=base.convert('RGBA')
    im=Image.alpha_composite(im,rain_layer(t,distant).filter(ImageFilter.GaussianBlur(.32)))
    im=Image.alpha_composite(im,rain_layer(t,near).filter(ImageFilter.GaussianBlur(.60)))
    wet=Image.new('RGBA',(W,H));d=ImageDraw.Draw(wet)
    for x0,y0,cycle,r,phase in beads:
        y=(y0+cycle*t/T*(H+50)+25)%(H+50)-25
        x=x0+.7*math.sin(math.tau*t/T+phase)
        fade=min(1,max(0,(y+10)/10),max(0,(H+10-y)/10))
        if cycle:
            d.line((x,y-3*r,x,y-r*.4),fill=(180,202,212,int(44*fade)),width=1)
        d.ellipse((x-r,y-r*.95,x+r,y+r*1.25),fill=(22,35,39,int(48*fade)),outline=(72,91,99,int(85*fade)),width=1)
        d.arc((x-r+.2,y-r,x+r-.2,y+r*1.15),190,285,fill=(235,242,244,int(145*fade)),width=1)
    im=Image.alpha_composite(im,wet)
    return Image.alpha_composite(im,frame).convert('RGB')
master=out/'720p.mp4'
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(FPS),'-i','pipe:0','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','2900k','-maxrate','3400k','-bufsize','5800k','-g','48','-pix_fmt','yuv420p','-movflags','+faststart',str(master)]
p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i in range(FPS*T):
    f=render(i/FPS)
    if i==0:f.save(out/'poster.webp',quality=91)
    p.stdin.write(f.tobytes())
p.stdin.close()
if p.wait():raise RuntimeError('ffmpeg encode failed')
subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(master),'-vf','scale=854:480:flags=lanczos','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','1250k','-maxrate','1600k','-bufsize','2500k','-g','48','-movflags','+faststart',str(out/'480p.mp4')],check=True)
