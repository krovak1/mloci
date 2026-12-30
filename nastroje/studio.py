"""Render from a clean Mloci 1.4 assets directory to a separate output directory."""
import json,subprocess,concurrent.futures,sys
from pathlib import Path
src,out,voices=map(Path,sys.argv[1:])
assert src.resolve()!=out.resolve()
rows=json.loads((src/'dabing/texty.json').read_text())
water={'Andrias','Král Atlantidy','Vrchní Mlok','Jikernačka Mů'}
metal={'Sadař','Štěpnice'}
def render(row,data):
 k=row['kdo']; unit=k.split()[-1]
 wet=k in water or 'mloci' in k
 robot=k in metal or 'zahr' in k
 heavy=unit in {'tank','titan','art'} or k in {'Vrchní Mlok','Sadař'}
 female='Vlasta' in row['hlas']
 pitch={'Kpt. Hana Povondrová':.961,'Dr. Ida Prokopová':1.037,'Generál Rybář':.933,'Vysílačka':1.023,'Kapitán van Toch':.945,'Štáb lide':.985}.get(k,.95 if heavy else 1)
 chain='aresample=24000,highpass=f=68,apad=pad_dur=0.11'
 if wet or robot:
  # Lower formants on the parallel layer only. Keep consonants on the lead.
  pitch=.90 if heavy else .953 if wet else .985
  sub=(.64 if heavy else .72 if female else .69) if wet else .78
  rate=34 if heavy else 48 if wet else 73
  chain+=f',asplit=2[lead][body];[lead]rubberband=pitch={pitch}:transients=crisp[clean];[body]rubberband=pitch={sub},lowpass=f={1700 if wet else 2900},volume=5,asoftclip=type=tanh,tremolo=f={rate}:d=0.86,adelay={13 if wet else 24}:all=1'
  if robot:chain+=',chorus=0.68:0.87:33|46:0.4|0.28:0.53|0.78:1.6|1.1'
  chain+=f'[fx];[clean][fx]amix=inputs=2:weights=1 {0.26 if heavy else 0.21}:normalize=0'
 else:
  if pitch!=1:chain+=f',rubberband=pitch={pitch}'
  if k=='Vysílačka':chain+=',highpass=f=230,lowpass=f=4200'
 chain+=',equalizer=f=2600:t=q:w=1:g=1.5,alimiter=limit=0.84:level=false:latency=true'
 return subprocess.run(['ffmpeg','-loglevel','error','-threads','1','-filter_complex_threads','1','-i','pipe:0','-filter_complex',chain,'-ac','1','-ar','24000','-b:a','64k','-f','mp3','pipe:1'],input=data,stdout=subprocess.PIPE,check=True).stdout
def cs(row):
 name=row['id']
 wave=voices/(name+'.wav')
 source=wave if wave.exists() else src/'dabing'/(name+'.mp3')
 (out/'dabing'/(name+'.mp3')).write_bytes(render(row,source.read_bytes()))
with concurrent.futures.ThreadPoolExecutor(5) as pool:
 index=json.loads((src/'english/index.json').read_text())
 lookup={r['id']:r for r in rows}
 for i,b in enumerate(index):
  path='english/'+str(i)+'.bin'
  raw=(src/path).read_bytes()
  def en(line):
   key,a,z=line
   return render(lookup[key],raw[a:z])
  buf=bytearray()
  for line,mp3 in zip(b['lines'],pool.map(en,b['lines'])):
   line[1]=len(buf);buf.extend(mp3);line[2]=len(buf)
  b['bytes']=len(buf)
  (out/path).write_bytes(buf)
  print(path,flush=True)
 (out/'english/index.json').write_text(json.dumps(index,indent=1))
 list(pool.map(cs,rows))
