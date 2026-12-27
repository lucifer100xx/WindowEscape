#!/usr/bin/env python3
"""Render the original fictional Bengal veranda still into a periodic rain loop.
The artwork is AI-generated, not recorded footage. No audio is embedded.
Usage: python scripts/render-monsoon-veranda.py input.webp output.mp4
"""
import math, random, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter
W,H,FPS,SEC=1280,720,24,20
rng=random.Random(70913)
base=Image.open(sys.argv[1]).convert('RGB').resize((W,H),Image.Resampling.LANCZOS).convert('RGBA')
# Rain passes beyond the fixed veranda post/eaves; depth controls density,
# speed, defocus and opacity. Every particle travels an integer number of
# periods in 20s, so frame 480 matches frame 0 without a fade or jump.
rain=[]
for layer,count in enumerate((230,150,65)):
    for _ in range(count):
        x=rng.uniform(.105,1.04)*W
        cycle=rng.choice((12,15,20,24) if layer==0 else (18,20,24,30) if layer==1 else (30,36,40))
        yphase=rng.random()
        length=rng.uniform(7,14) if layer==0 else rng.uniform(13,28) if layer==1 else rng.uniform(24,46)
        opacity=rng.randint(16,32) if layer==0 else rng.randint(25,60) if layer==1 else rng.randint(36,84)
        rain.append((layer,x,cycle,yphase,length,opacity,rng.uniform(1.8,5.0)))
drips=[(rng.uniform(.12,.99)*W,rng.randint(11,20),rng.random(),rng.uniform(8,18)) for _ in range(29)]
ripples=[(rng.uniform(.53,.99)*W,rng.uniform(.88,.999)*H,rng.choice((14,16,20,25)),rng.random(),rng.uniform(5,16)) for _ in range(44)]
# Mask roof and post using a conservative, photographed edge approximation.
def eave(x): return H*(.145+.07*(x/W))
ffmpeg=subprocess.Popen(['ffmpeg','-y','-hide_banner','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-framerate',str(FPS),'-i','-','-an','-c:v','libx264','-threads','2','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-g','48','-movflags','+faststart',sys.argv[2]],stdin=subprocess.PIPE)
for i in range(SEC*FPS):
    f=i/(SEC*FPS); t=i/FPS
    layer_images=[Image.new('RGBA',(W,H)) for _ in range(3)]
    ds=[ImageDraw.Draw(a) for a in layer_images]
    for dep,x,cy,phase,l,alpha,sway in rain:
        x0=x+math.sin(2*math.pi*(f*2+phase))*sway
        top=eave(x0)+4
        y0=top+((phase+f*cy)%1)*(H+l-top)
        x1=x0-l*.075
        if x0<.113*W or y0-l<top:continue
        ds[dep].line((x1,y0-l,x0,y0),fill=(202,218,216,alpha),width=1 if dep<2 else 2)
    drops=Image.new('RGBA',(W,H));d=ImageDraw.Draw(drops)
    for x,cy,phase,l in drips:
        u=(phase+f*cy)%1
        y=eave(x)+u*u*H*.8
        if y>H:continue
        a=int(105*min(1,u*10,(1-u)*12))
        if a>0:d.line((x,y-l*u,x+1,y),fill=(205,221,213,a),width=2)
    for x,y,cy,phase,r in ripples:
        u=(phase+f*cy)%1
        radius=1+r*u
        a=int(65*(1-u)*min(1,u*8))
        if a>0:d.ellipse((x-radius,y-radius*.24,x+radius,y+radius*.24),outline=(213,224,218,a),width=1)
    frame=base.copy()
    for k,li in enumerate(layer_images):
        if k==2:li=li.filter(ImageFilter.GaussianBlur(.65))
        frame=Image.alpha_composite(frame,li)
    frame=Image.alpha_composite(frame,drops)
    try:ffmpeg.stdin.write(frame.convert('RGB').tobytes())
    except BrokenPipeError:break
    if i%120==0:print(f"frames {i}/{SEC*FPS}",flush=True)
ffmpeg.stdin.close()
if ffmpeg.wait():raise SystemExit('ffmpeg failed')
