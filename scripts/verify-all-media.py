#!/usr/bin/env python3
"""Verify every declared video file, not just newly rendered clips.
Metadata verification is independent of real browser decode/seek tests.
"""
import hashlib,json,re,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
manifest=json.loads((ROOT/'src/data/media-index.json').read_text())
scenes=[(name,e) for name,e in manifest.items() if e.get('video')]
assert len(scenes)==28, len(scenes)
count=0
for name,entry in scenes:
 for variant in entry['video']:
  for source in variant['sources']:
   file=ROOT/'public'/source['src'].lstrip('/')
   raw=file.read_bytes()
   assert len(raw)==source['bytes'],file
   assert hashlib.sha256(raw).hexdigest()==source['sha256'],file
   p=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-show_format','-show_data','-of','json',str(file)]))
   streams=p['streams']
   assert len(streams)==1 and streams[0]['codec_type']=='video',f'{file}: not silent video-only'
   s=streams[0];expected=int(source['quality'][:-1])
   assert s['height']==expected, (file,s['height'])
   assert abs(float(p['format']['duration'])-variant['durationSec'])<.12,(file,p['format']['duration'])
   if source['src'].endswith('.mp4'):
    assert s['codec_name']=='h264',file
    a=re.search(r'00000000:\s+([0-9a-f]{4})\s+([0-9a-f]{4})',s.get('extradata',''),re.I)
    assert a and a[1].startswith('01'),file
    assert 'avc1.'+(a[1]+a[2])[2:].lower() in source['type'],(file,a.groups(),source['type'])
   else:
    assert s['codec_name']=='vp9' and 'vp9' in source['type'],file
   if source.get('origin'):
    o=source['origin'];assert o['description']
    if o['kind']!='artwork':
     c=o['credit'];assert all(c.get(k) for k in ('author','sourceUrl','licenseUrl','licenseLabel'))
   count+=1
 print(name, sum(len(v['sources']) for v in entry['video']),flush=True)
print(f'PASS: {len(scenes)} scenes, {count} silent media variants with exact SHA-256, codec, size and duration.')
