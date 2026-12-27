"""Real duck footage with generated transparent window foreground.
Source footage Tanvir Rahat (CC BY-SA 4.0), independent AI foreground.
The combined adapted clips and posters are CC BY-SA 4.0. No source audio.
Usage: python scripts/render-pond-window.py silent.webm overlay.png out-dir
"""
from pathlib import Path
from PIL import Image
import subprocess,sys
import cv2, numpy as np
src, art, out = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
out.mkdir(parents=True,exist_ok=True)
W,H,FPS=1280,720,24
# Crop the littered shore from the source instead of inventing scenery.
# A slow compensating pan keeps the genuinely swimming ducks in frame.
vf="fps=24,crop=1600:900:x='160-5*t':y='220-6.5*t',scale=1280:720:flags=lanczos,eq=saturation=0.93:contrast=1.045:brightness=-0.016"
def decode(selection):
    return subprocess.Popen(['ffmpeg','-v','error','-threads','2','-i',str(src),'-filter_threads','1','-vf',vf+','+selection,'-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','pipe:1'],stdout=subprocess.PIPE)
def read(p):
    b=p.stdout.read(W*H*3)
    if not b:return None
    if len(b)!=W*H*3:raise RuntimeError('Incomplete decoded frame')
    return Image.frombytes('RGB',(W,H),b)
p=decode("select='lt(n,8)+between(n,156,163)'")
ends=[]
while (f:=read(p)) is not None:ends.append(f)
if p.wait()!=0 or len(ends)!=16:raise RuntimeError(f'Unexpected head/tail frames: {len(ends)}')
overlay=Image.open(art).convert('RGBA').resize((W,H),Image.Resampling.LANCZOS)
master=out/'720p.mp4'
enc=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pixel_format','rgb24','-video_size',f'{W}x{H}','-framerate',str(FPS),'-i','pipe:0','-an','-c:v','libx264','-threads','2','-preset','fast','-crf','22','-maxrate','6000k','-bufsize','12000k','-g','48','-pix_fmt','yuv420p','-movflags','+faststart',str(master)],stdin=subprocess.PIPE)
def write(f):
    f.paste(overlay,(0,0),overlay.getchannel('A'))
    enc.stdin.write(f.tobytes())
    return f
# One-third-second motion-aligned dissolve: warp the actual head/tail frames
# toward each other using optical flow, limiting double-images of the ducks.
gridx,gridy=np.meshgrid(np.arange(W,dtype=np.float32),np.arange(H,dtype=np.float32))
def motion_blend(a,b,t):
    a,b=np.asarray(a),np.asarray(b)
    def flow(x,y):
        g=lambda v:cv2.cvtColor(cv2.resize(v,(W//2,H//2)),cv2.COLOR_RGB2GRAY)
        f=cv2.calcOpticalFlowFarneback(g(x),g(y),None,.5,5,25,5,7,1.5,0)
        return cv2.resize(f,(W,H),interpolation=cv2.INTER_LINEAR)*2
    ab,ba=flow(a,b),flow(b,a)
    wa=cv2.remap(a,gridx-t*ab[:,:,0],gridy-t*ab[:,:,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT_101)
    wb=cv2.remap(b,gridx-(1-t)*ba[:,:,0],gridy-(1-t)*ba[:,:,1],cv2.INTER_LINEAR,borderMode=cv2.BORDER_REFLECT_101)
    return Image.fromarray(cv2.addWeighted(wa,1-t,wb,t,0))
# The stationary window foreground is composited AFTER the motion transition.
for i in range(8):
    write(motion_blend(ends[i+8],ends[i],i/8))
p=decode("select='between(n,8,155)'")
count=0
while (f:=read(p)) is not None:
    frame=write(f)
    if count==30:frame.save(out/'poster.webp',quality=90)
    count+=1
if p.wait() or count!=148:raise RuntimeError(f'Unexpected center frames: {count}')
enc.stdin.close()
if enc.wait():raise RuntimeError('Encode failed')
subprocess.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(master),'-vf','scale=854:480:flags=lanczos','-an','-c:v','libx264','-threads','2','-preset','slow','-b:v','2700k','-maxrate','3200k','-bufsize','5400k','-g','48','-movflags','+faststart',str(out/'480p.mp4')],check=True)
