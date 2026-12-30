"""Pack or unpack Czech speech without recoding."""
from pathlib import Path
import json,sys
d=Path('assets/dabing')
if sys.argv[1]=='unpack':
    for i,b in enumerate(json.loads((d/'index.json').read_text())):
        buf=(d/f'{i}.bin').read_bytes()
        assert len(buf)==b['bytes']
        for key,a,z in b['lines']:
            assert len(key)==16 and key.isalnum()
            target=d/(key+'.mp3')
            if not target.exists():
                target.write_bytes(buf[a:z])
elif sys.argv[1]=='pack':
    blocks=[]
    for key in sorted(json.loads((d/'seznam.json').read_text())):
        data=(d/(key+'.mp3')).read_bytes()
        if not blocks or len(buf)+len(data)>1700000:
            blocks.append(dict(bytes=0,lines=[]))
            buf=bytearray()
        start=len(buf)
        buf.extend(data)
        blocks[-1]['lines'].append([key,start,len(buf)])
        blocks[-1]['bytes']=len(buf)
        (d/f'{len(blocks)-1}.bin').write_bytes(buf)
    (d/'index.json').write_text(json.dumps(blocks,indent=1))
else:
    raise SystemExit('pack | unpack')
