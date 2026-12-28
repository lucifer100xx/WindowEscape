#!/usr/bin/env python3
"""20-second silent 720p composites, preserving the original cinematic foreground.
Padma: Md. Tanvir Alam Limon (CC BY-SA 4.0) actual 2024 photo, animated water
and original fictional bow. Tea: Mar11 (CC BY-SA 4.0) actual 2017 Sreemangal
photo, simulated dawn haze and original fictional bamboo shelter.
Monsoon: original AI artwork, authored periodic roof drips, rain and pond ripples.
These are animated images, not recorded motion. Usage:
  python scripts/render-bengal-classics.py MODE original.webp outdir [photo.jpg]
"""
import math,random,subprocess,sys
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter,ImageEnhance,ImageOps
W,H,FPS,SEC=1280,720,24,20
mode=sys.argv[1];art=Image.open(sys.argv[2]).convert('RGB').resize((W,H),Image.Resampling.LANCZOS)
out=Path(sys.argv[3]);out.mkdir(parents=True,exist_ok=True)
pi2=2*math.pi
rng=random.Random(38201)
def mask_polygon(points,blur=1):
 mask=Image.new('L',(W,H));ImageDraw.Draw(mask).polygon(points,fill=255)
 return mask.filter(ImageFilter.GaussianBlur(blur))
def crop_photo(path,overscan=18):
 p=ImageOps.exif_transpose(Image.open(path)).convert('RGB')
 w,h=W+overscan*2,H+overscan*2
 return ImageOps.fit(p,(w,h),Image.Resampling.LANCZOS,centering=(.5,.56))
if mode=='padma':
 p=crop_photo(sys.argv[4]);p=ImageEnhance.Brightness(p).enhance(1.15);p=ImageEnhance.Color(p).enhance(1.06)
 # Only original bow/rope silhouette; the full golden river backdrop is real.
 bow=mask_polygon([(257,720),(327,686),(410,650),(479,625),(532,605),(556,586),(568,580),(579,570),(598,532),(615,529),(647,531),(666,572),(672,582),(707,590),(765,606),(842,638),(920,678),(1008,720)],.95)
 # At source's 16:9 scale, all real distant boats remain above the warped water band.
 def uv(x,y,f):
  taper=min(1,x/50,(W-x)/50,(H-y)/28)*max(0,min(1,(y-500)/120))
  phase=pi2*f
  return (x+taper*(8*math.sin(y*.094+x*.006+phase*4)+3.4*math.sin(y*.043-x*.007-phase*7)),
          y+taper*(2*math.sin(y*.094+x*.005+phase*3)))
 def frame(f):
  dx=round(5*math.sin(pi2*f));dy=round(3*math.sin(pi2*f*2))
  base=p.crop((18+dx,18+dy,18+dx+W,18+dy+H))
  mesh=[]
  for y in range(500,H,12):
   y1=min(H,y+12)
   for x in range(0,W,48):
    x1=min(W,x+48)
    mesh.append(((x,y,x1,y1),(*uv(x,y,f),*uv(x,y1,f),*uv(x1,y1,f),*uv(x1,y,f))))
  moved=base.transform((W,H),Image.Transform.MESH,mesh,Image.Resampling.BICUBIC)
  base.paste(moved.crop((0,500,W,H)),(0,500))
  # Warm foreground wood to the actual sun and preserve all rope detail.
  base.paste(art,(0,0),bow)
  return base
elif mode=='tea':
 p=crop_photo(sys.argv[4],24)
 # Simulated dawn: slightly cool the real midday photo, keep actual tree/tea geometry.
 p=ImageEnhance.Brightness(p).enhance(.89);p=ImageEnhance.Color(p).enhance(.9)
 p=Image.blend(p,Image.new('RGB',p.size,(177,197,190)),.04)
 # Original fictional bamboo hut roof, pillar, handrail and woven base only.
 matte=Image.new('L',(W,H));d=ImageDraw.Draw(matte)
 d.polygon([(0,0),(720,0),(700,13),(680,8),(670,30),(652,15),(640,21),(625,0),(610,18),(588,29),(570,16),(544,24),(530,12),(514,35),(499,25),(482,36),(458,37),(435,48),(420,39),(403,56),(375,58),(360,63),(332,69),(310,77),(291,77),(278,85),(247,87),(221,86),(201,92),(175,93),(151,82),(130,88),(102,83),(80,77),(59,81),(40,83),(16,87),(0,89)],fill=255)
 d.polygon([(70,0),(124,0),(126,720),(67,720),(68,412),(63,180)],fill=255)
 d.polygon([(0,503),(93,482),(111,491),(106,509),(0,542)],fill=255)
 d.polygon([(0,579),(94,570),(105,579),(103,595),(0,628),(0,720),(71,720),(76,610),(0,642)],fill=255)
 matte=matte.filter(ImageFilter.GaussianBlur(.9))
 # Small periodic mist bands over the garden (soft, tinted, never opaque).
 def frame(f):
  dx=round(7*math.sin(pi2*f));dy=round(3*math.sin(pi2*f*2))
  base=p.crop((24+dx,24+dy,24+dx+W,24+dy+H)).convert('RGBA')
  mist=Image.new('RGBA',(W,H));d=ImageDraw.Draw(mist)
  for k in range(5):
   x=160+k*220+55*math.sin(pi2*(f+k*.18))
   y=356+k*22+9*math.sin(pi2*(f*2+k*.11))
   a=int(22+5*math.sin(pi2*(f+k*.27)))
   d.ellipse((x-200,y-17,x+300,y+25),fill=(215,225,218,a))
  mist=mist.filter(ImageFilter.GaussianBlur(38))
  base=Image.alpha_composite(base,mist).convert('RGB');base.paste(art,(0,0),matte)
  return base
elif mode=='monsoon':
 # Pole/eave and sheltered wall are not rained on. Separate pond and floor.
 opening=Image.new('L',(W,H));d=ImageDraw.Draw(opening)
 d.polygon([(115,152),(160,146),(192,141),(192,565),(115,540)],fill=255)
 d.polygon([(245,144),(373,130),(495,120),(630,106),(760,103),(890,90),(1010,75),(1144,62),(1144,636),(950,610),(700,606),(480,600),(245,572)],fill=255)
 d.polygon([(1204,48),(1280,45),(1280,657),(1204,632)],fill=255)
 opening=opening.filter(ImageFilter.GaussianBlur(.7))
 pond=Image.new('L',(W,H));d=ImageDraw.Draw(pond)
 d.polygon([(405,422),(575,415),(765,399),(1000,388),(1144,388),(1144,555),(1030,558),(925,557),(843,576),(627,550),(503,516),(448,493)],fill=255)
 d.polygon([(1202,386),(1280,387),(1280,518),(1202,516)],fill=255)
 pond=pond.filter(ImageFilter.GaussianBlur(2))
 # Layered falling rain, longer nearer streaks; fixed seed & integer periods.
 rain=[]
 for layer,count in enumerate((255,145,70)):
  for _ in range(count):
   rain.append((layer,rng.uniform(110,1290),rng.choice([16,20,24,30,36])+layer*4,rng.random(),rng.uniform(8+layer*7,16+layer*12),rng.randint(18+layer*8,34+layer*17),rng.uniform(2,7)))
 rings=[]
 for _ in range(95):
  x=rng.uniform(390,1280);y=rng.uniform(386,585)
  if pond.getpixel((min(W-1,int(x)),int(y)))>220:
   rings.append((x,y,rng.choice((12,15,20,24)),rng.random(),rng.uniform(4,12)))
 drips=[(x, max(60,144-(x-240)*.092),rng.choice((9,12,15,20)),rng.random()) for x in [258,312,385,462,535,612,692,784,861,931,1024,1092,1124,1230,1268]]
 def frame(f):
  layers=[Image.new('RGBA',(W,H)) for _ in range(3)];draw=[ImageDraw.Draw(a) for a in layers]
  for layer,x,cy,ph,l,a,sway in rain:
   x0=x+math.sin(pi2*(f*2+ph))*sway;y0=(ph+f*cy)%1*(H+l)
   draw[layer].line((x0-2-layer*2,y0-l,x0,y0),fill=(215,232,229,a),width=1 if layer<2 else 2)
  base=art.convert('RGBA')
  for k,l in enumerate(layers):
   if k==2:l=l.filter(ImageFilter.GaussianBlur(.5))
   # Mask opacity rather than erasing artwork under the veranda.
   from PIL import ImageChops
   l.putalpha(ImageChops.multiply(l.getchannel('A'),opening));base=Image.alpha_composite(base,l)
  drops=Image.new('RGBA',(W,H));d=ImageDraw.Draw(drops)
  for x,y,cy,ph in drips:
   u=(f*cy+ph)%1;yy=y+u*u*560
   alpha=int(100*min(1,u*10,(1-u)*9))
   if yy<H and alpha>0:d.line((x,yy-10*u,x+.8,yy),fill=(204,232,228,alpha),width=2)
  base=Image.alpha_composite(base,drops)
  rip=Image.new('RGBA',(W,H));d=ImageDraw.Draw(rip)
  for x,y,cy,ph,r in rings:
   u=(f*cy+ph)%1;rr=1+u*r;aa=int(82*(1-u)*min(1,u*7))
   if aa:d.ellipse((x-rr,y-rr*.23,x+rr,y+rr*.23),outline=(224,238,233,aa),width=1)
  from PIL import ImageChops
  rip.putalpha(ImageChops.multiply(rip.getchannel('A'),pond))
  return Image.alpha_composite(base,rip).convert('RGB')
else:raise ValueError(mode)
master=out/'720p.mp4'
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(FPS),'-i','pipe:0','-an','-vf','setsar=1','-c:v','libx264','-threads','2','-preset','fast','-b:v','2800k','-maxrate','3300k','-bufsize','5600k','-g','48','-pix_fmt','yuv420p','-movflags','+faststart',str(master)]
proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i in range(FPS*SEC):
 fr=frame(i/(FPS*SEC))
 if i==72:fr.save(out/'poster.webp',quality=90)
 proc.stdin.write(fr.tobytes())
 if i%120==0:print(mode,i,flush=True)
proc.stdin.close()
if proc.wait():raise SystemExit('encode failed')
subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(master),'-vf','scale=854:480:flags=lanczos,setsar=1','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','1200k','-maxrate','1500k','-bufsize','2400k','-g','48','-pix_fmt','yuv420p','-movflags','+faststart',str(out/'480p.mp4')],check=True)
