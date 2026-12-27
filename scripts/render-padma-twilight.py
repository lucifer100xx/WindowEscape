"""Animate the lower river water in Nazmulasha's licensed Padma twilight photo.
No camera footage is simulated or claimed. Source/derivative CC BY-SA 4.0.
Usage: python scripts/render-padma-twilight.py lake.jpg output-dir
"""
from pathlib import Path
from PIL import Image
import math, subprocess, sys
src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)
W,H,FPS,SECONDS=1920,1080,24,20
photo=Image.open(src).convert("RGB").resize((W,H),Image.Resampling.LANCZOS)
# Keep the real boat and boatman fixed: only lower water below hull is affected.
# Field is periodic and tapered at sides and the top, avoiding spurious sky/boat warp.
top=640
def uv(x,y,t):
    depth=max(0,min(1,(y-top)/(H-top)))
    taper=min(1,x/96,(W-x)/96,(H-y)/36)*depth
    phase=2*math.pi*t/SECONDS
    return (x+taper*(5.2*math.sin(y*.106+x*.005+phase*4)+2.6*math.sin(y*.058-x*.009-phase*7)),
            y+taper*(1.25*math.sin(y*.087+x*.005+phase*3)))
def render(t):
    mesh=[]
    for y in range(top,H,16):
        y1=min(H,y+16)
        for x in range(0,W,64):
            x1=min(W,x+64)
            quad=(*uv(x,y,t),*uv(x,y1,t),*uv(x1,y1,t),*uv(x1,y,t))
            mesh.append(((x,y,x1,y1),quad))
    frame=photo.copy()
    moved=photo.transform((W,H),Image.Transform.MESH,mesh,Image.Resampling.BICUBIC)
    frame.paste(moved.crop((0,top,W,H)),(0,top))
    return frame
master=out/'1080p.mp4'
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(FPS),'-i','pipe:0','-an','-c:v','libx264','-threads','2','-preset','fast','-b:v','3750k','-maxrate','4150k','-bufsize','7500k','-g','48','-pix_fmt','yuv420p','-movflags','+faststart',str(master)]
p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for i in range(FPS*SECONDS):
    frame=render(i/FPS)
    if i==0:frame.save(out/'poster.webp',quality=89)
    p.stdin.write(frame.tobytes())
p.stdin.close()
if p.wait():raise SystemExit('ffmpeg encode failed')
for h,w in ((720,1280),(480,854)):
    subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(master),'-vf',f'scale={w}:{h}:flags=lanczos','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','21','-g','48','-movflags','+faststart',str(out/f'{h}p.mp4')],check=True)
