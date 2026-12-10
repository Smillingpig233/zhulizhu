from pathlib import Path
import urllib.request, tarfile, io, json, hashlib, base64
from concurrent.futures import ThreadPoolExecutor
out=Path(__file__).resolve().parents[1]/'工具箱测试版'/'vendor'
out.mkdir(exist_ok=True)
def get(job):
    name,version,files=job
    meta=json.load(urllib.request.urlopen(f'https://registry.npmjs.org/{name}/{version}',timeout=15))['dist']
    data=urllib.request.urlopen(meta['tarball'],timeout=45).read()
    algo,want=meta['integrity'].split('-',1)
    assert base64.b64encode(hashlib.new(algo,data).digest()).decode()==want
    with tarfile.open(fileobj=io.BytesIO(data),mode='r:gz') as pack:
        for member,path in files.items():
            (out/path).write_bytes(pack.extractfile('package/'+member).read())
    return name+' verified'
jobs=[('pdf-lib','1.17.1',{'dist/pdf-lib.min.js':'pdf-lib-1.17.1.min.js','LICENSE.md':'pdf-lib-LICENSE.txt'}),('pdfjs-dist','3.11.174',{'build/pdf.min.js':'pdf-3.11.174.min.js','build/pdf.worker.min.js':'pdf.worker-3.11.174.min.js','LICENSE':'pdfjs-LICENSE.txt'}),('lamejs','1.2.1',{'lame.all.js':'lame-1.2.1.js','LICENSE':'lame-LICENSE.txt'})]
with ThreadPoolExecutor(2) as pool:
    for report in pool.map(get,jobs): print(report)
