import os,sys,io,wave,subprocess,json,glob,pathlib,onnxruntime as ort
ort.disable_telemetry_events()
from piper_tts import PiperVoice,SynthesisConfig
orig=ort.InferenceSession
def session(*args,**kw):
 s=ort.SessionOptions();s.intra_op_num_threads=2;s.inter_op_num_threads=1
 kw['sess_options']=s
 return orig(*args,**kw)
ort.InferenceSession=session
voice=PiperVoice.load('voices/cs_CZ-jirka-medium.onnx')
for i in json.load(open('assets/dabing/texty.json')):
 if i['kdo'] in ['Sadař','Král Atlantidy','lide tank','mloci tank','zahr titan','Štáb mloci','lide art','mloci art']:
  print(i['kdo'],flush=True)
  with wave.open('nove/'+i['id']+'.wav','wb') as w:voice.synthesize_wav(i['text'],w,SynthesisConfig(length_scale=.98 if i['text'].endswith('!') else 1.04,noise_scale=.52,noise_w_scale=.47,sentence_silence=.15))
