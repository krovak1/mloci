"""Run after studio.py with the original 1.4.0 assets as first argument."""
import json,sys,subprocess
from pathlib import Path
src=Path(sys.argv[1])/'dabing'
out=Path(__file__).resolve().parents[1]/'assets/dabing'
assert src.resolve()!=out
roles=[r for r in json.loads((src/'texty.json').read_text()) if r['kdo']=='Generál Rybář']
assert len(roles)==16
for r in roles:
 assert 'Antonin' in r['hlas']
 name=r['id']+'.mp3'
 # Source already uses a lower register (-14 Hz). Preserve its intonation.
 fx='highpass=f=70,equalizer=f=155:t=q:w=1:g=2.3,equalizer=f=2850:t=q:w=1:g=1.2,acompressor=threshold=0.16:ratio=1.65:attack=18:release=145:makeup=1.2,alimiter=limit=0.86:level=false:latency=true'
 subprocess.run(['ffmpeg','-v','error','-y','-i',src/name,'-af',fx,'-b:a','80k',out/name],check=True)
