#!/usr/bin/env python3
"""Cox's Bazar photograph + fictional AI sunset sky; Dhaka photograph + original
AI window foreground. Periodic authored motion, not recorded video. Source
licenses/credits and exact original SHA are in each scene's CREDITS.txt.
Usage: python scripts/render-cox-dhaka.py cox|dhaka original.webp source.jpg outdir
"""
import math,random,subprocess,sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance,ImageOps,ImageChops
import numpy as np
W,H,FPS,SEC=1280,720,24,20
mode=sys.argv[1]
art=Image.open(sys.argv[2]).convert('RGB').resize((W,H),Image.Resampling.LANCZOS)
photo=ImageOps.exif_transpose(Image.open(sys.argv[3])).convert('RGB')
out=Path(sys.argv[4]);out.mkdir(parents=True,exist_ok=True)
tau=math.tau
rng=random.Random(32819)
def crop(p,size,center=(.5,.5)):
 return ImageOps.fit(p,size,Image.Resampling.LANCZOS,centering=center)
def meshwarp(img,region,step_x,step_y,uv):
 l,t,r,b=region;mesh=[]
 for y in range(t,b,step_y):
  y1=min(b,y+step_y)
  for x in range(l,r,step_x):
   x1=min(r,x+step_x)
   mesh.append(((x,y,x1,y1),(*uv(x,y),*uv(x,y1),*uv(x1,y1),*uv(x1,y))))
 warped=img.transform(img.size,Image.Transform.MESH,mesh,Image.Resampling.BICUBIC)
 img=img.copy();img.paste(warped.crop(region),(l,t));return img
if mode=='cox':
 # Preserve the real breakers and sand. Color grade the actual sea to match
 # the separate original (fictional) warm sky; only sky pixels are composited.
 p=crop(photo,(W+36,H+36),(.5,.56))
 p=ImageEnhance.Brightness(p).enhance(1.14);p=ImageEnhance.Color(p).enhance(1.12)
 rgb=np.asarray(p,dtype=np.float32)
 rgb=np.clip(rgb*np.array([1.13,1.016,.91],dtype=np.float32)+np.array([7,3,0],dtype=np.float32),0,255).astype(np.uint8)
 p=Image.fromarray(rgb)
 # Upper sky from the original art only, excluding its fictional sea/land.
 sky=art.crop((0,0,W,356)).resize((W,207),Image.Resampling.LANCZOS)
 sky=ImageEnhance.Color(sky).enhance(.72);sky=ImageEnhance.Brightness(sky).enhance(.91)
 skyfull=Image.new('RGB',(W,H));skyfull.paste(sky,(0,0))
 edge=sky.crop((0,204,W,207)).resize((W,40),Image.Resampling.BICUBIC);skyfull.paste(edge,(0,207))
 mask=Image.new('L',(W,H));d=ImageDraw.Draw(mask)
 for y in range(247):
  a=255 if y<180 else round(255*max(0,(247-y)/67)**1.8)
  if a:d.line((0,y,W,y),fill=a)
 def frame(f):
  ph=tau*f
  dx=4*math.sin(ph);dy=2.0*math.sin(ph*2)
  base=p.transform((W,H),Image.Transform.AFFINE,(1,0,18+dx,0,1,18+dy),Image.Resampling.BICUBIC)
  # Perpendicular travel with an increasing amplitude towards the shore,
  # attenuated around the horizon/edges; real wave texture is never redrawn.
  def uv(x,y):
   envelope=min(1,x/42,(W-x)/42,(H-y)/32)*min(1,max(0,(y-257)/85))
   dist=(y-252)/(H-252)
   v=math.sin(ph*4-y*.016+x*.003)+.3*math.sin(ph*7-y*.028-x*.005)
   u=math.sin(ph*5+y*.033+x*.004)
   return (x+envelope*(2+4*dist)*u, y+envelope*(4+8*dist)*v)
  base=meshwarp(base,(0,250,W,H),40,14,uv)
  base.paste(skyfull,(0,0),mask)
  return base
elif mode=='dhaka':
 # Actual 2016 rain-streaked night window photo. Real glass/beads and blurred
 # lights stay visible, with the original fictional warm curtain, plant and
 # wooden frame kept. The opening is intentionally not an actual apartment.
 L,T,R,B=277,0,1176,668;ww,hh=R-L,B-T
 p=crop(photo,(ww+36,hh+36),(.5,.55))
 p=ImageEnhance.Brightness(p).enhance(1.12);p=ImageEnhance.Color(p).enhance(.92)
 mask=Image.new('L',(W,H));ImageDraw.Draw(mask).polygon([(278,0),(1175,0),(1175,666),(278,666)],fill=255);mask=mask.filter(ImageFilter.GaussianBlur(.8))
 drops=[(rng.uniform(285,1164),rng.uniform(-60,600),rng.randrange(2,7),rng.random(),rng.uniform(1.1,2.7),rng.uniform(70,165)) for _ in range(69)]
 def frame(f):
  ph=tau*f
  dx=3*math.sin(ph);dy=1.8*math.sin(ph*2)
  glass=p.transform((ww,hh),Image.Transform.AFFINE,(1,0,18+dx,0,1,18+dy),Image.Resampling.BICUBIC)
  def uv(x,y):
   taper=min(1,x/20,(ww-x)/20,y/20,(hh-y)/20)
   # Slow local refraction on the original actual glass, not flashing lights.
   return(x+taper*2.7*math.sin(y*.069+ph*2+x*.012),y+taper*2.2*math.sin(x*.034+ph*3+y*.011))
  glass=meshwarp(glass,(0,0,ww,hh),45,20,uv)
  base=art.copy();layer=Image.new('RGB',(W,H));layer.paste(glass,(L,T));base.paste(layer,(0,0),mask)
  rain=Image.new('RGBA',(W,H));d=ImageDraw.Draw(rain)
  for x,y,cycles,phase,radius,alpha in drops:
   u=(f*cycles+phase)%1;yy=y+u*u*292;xx=x+math.sin(u*3.1)*2.4
   fade=min(1,u*11,(1-u)*11)*max(0,min(1,(B-yy)/20,yy/20))
   a=round(alpha*.55*fade)
   if a<2:continue
   # A transparent shadow and narrow reflective edge, rather than opaque white dots.
   d.line((xx+.8,yy-11*u,xx+.8,yy+1.2),fill=(9,18,29,round(a*.7)),width=2)
   d.line((xx,yy-11*u,xx-.4,yy),fill=(163,191,213,a),width=1)
   d.ellipse((xx-radius*.58,yy-radius,xx+radius*.58,yy+radius),fill=(56,77,95,round(a*.35)),outline=(183,204,217,round(a*.65)),width=1)
  rain=rain.filter(ImageFilter.GaussianBlur(.30));rain.putalpha(ImageChops.multiply(rain.getchannel('A'),mask))
  return Image.alpha_composite(base.convert('RGBA'),rain).convert('RGB')
else:raise ValueError(mode)
master=out/'720p.mp4'
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(FPS),'-i','pipe:0','-an','-vf','setsar=1','-c:v','libx264','-threads','2','-preset','fast','-profile:v','high','-level:v','3.1','-b:v','2800k','-maxrate','3300k','-bufsize','5600k','-g','48','-pix_fmt','yuv420p','-movflags','+faststart',str(master)]
proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i in range(FPS*SEC):
 fr=frame(i/(FPS*SEC))
 if i==72:fr.save(out/'poster.webp',quality=90)
 proc.stdin.write(fr.tobytes())
 if i%120==0:print(mode,i,flush=True)
proc.stdin.close()
if proc.wait():raise SystemExit('encode failed')
subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(master),'-vf','scale=854:480:flags=lanczos,setsar=1','-an','-c:v','libx264','-threads','2','-preset','fast','-profile:v','high','-level:v','3.0','-b:v','1200k','-maxrate','1500k','-bufsize','2400k','-g','48','-pix_fmt','yuv420p','-movflags','+faststart',str(out/'480p.mp4')],check=True)
