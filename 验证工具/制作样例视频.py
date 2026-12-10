import urllib.request,json,base64,hashlib,tarfile,io
from pathlib import Path
out=Path(__file__).resolve().parent
meta=json.load(urllib.request.urlopen('https://registry.npmjs.org/@ffmpeg-installer/win32-x64/4.1.0',timeout=20))['dist']
data=urllib.request.urlopen(meta['tarball'],timeout=90).read()
alg,want=meta['integrity'].split('-',1)
assert base64.b64encode(hashlib.new(alg,data).digest()).decode()==want
with tarfile.open(fileobj=io.BytesIO(data),mode='r:gz') as bundle:
    (out/'ffmpeg-test.exe').write_bytes(bundle.extractfile('package/ffmpeg.exe').read())
print('ffmpeg verified')
