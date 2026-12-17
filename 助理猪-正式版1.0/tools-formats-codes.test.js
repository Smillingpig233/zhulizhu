const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(__dirname+'/tools-formats-codes.js','utf8').replace('window.newFormatsCodesCatalog=catalog;','window.newFormatsCodesCatalog=catalog;globalThis.__api=()=>({parseYaml,serializeYaml,convert,qr,ean13,svg,barcodeSvg});');
const context={window:{},TextEncoder,console};vm.runInNewContext(source,context);const {parseYaml,serializeYaml,convert,qr,ean13,svg,barcodeSvg}=context.__api();
const plain=value=>JSON.parse(JSON.stringify(value));
test('catalog exports standard six-tuples and real tools',()=>{const entries=context.window.newFormatsCodesCatalog;assert.equal(entries.length,3);assert.equal(new Set(entries.map(e=>e[0])).size,3);assert.ok(entries.every(e=>e.length===6&&e.every(Boolean)));assert.equal(typeof context.window.newFormatsCodesTool,'function')});
test('JSON and YAML round trips preserve nested values and hostile keys as data',()=>{
 const source={__proto__:null,a:[1,true,null,{'__proto__':'value',inner:['你好','a: # b','<script>']}],'-':{},'quote"':[]};Object.defineProperty(source,'__proto__',{value:'safe',enumerable:true});
 const yaml=serializeYaml(source);assert.deepEqual(plain(parseYaml(yaml)),plain(source));assert.deepEqual(JSON.parse(convert('yaml-json',yaml)),plain(source));assert.deepEqual(plain(parseYaml(convert('json-yaml',JSON.stringify(source)))),plain(source));
 assert.equal(convert('json-yaml','null'),'null');assert.equal(convert('yaml-json','null'),'null');assert.deepEqual(plain(parseYaml('# allowed\n"value": "# literal"\n"list":\n  - "a:b"\n  - false')), {value:'# literal',list:['a:b',false]});
});
test('YAML subset rejects unsafe or ambiguous constructs and empty input',()=>{
 for(const text of ['', '  ', '# only', 'key: unquoted', 'key: 2025-01-01', 'key: !inject hi','key: &anchor 1','key: *anchor','key: true # comment','key:\n   - 1','a: 1\na: 2','a:\n  - 1\n  bad: 2','a: 1\n b: 2','a:\n  - \n'])assert.throws(()=>parseYaml(text),/./,text);
 assert.throws(()=>convert('yaml-json',' '),/请输入/);assert.throws(()=>convert('json-yaml',''),/请输入/);assert.throws(()=>convert('json-yaml','{broken'),/JSON/);assert.throws(()=>parseYaml('a: 1e999'),/有限/);
});
test('EAN-13 uses ISO parity and checksum known vectors',()=>{
 assert.deepEqual(plain(ean13('400638133393')),{digits:'4006381333931',bits:'101'+'0001101'+'0100111'+'0101111'+'0111101'+'0001001'+'0110011'+'01010'+'1000010'+'1000010'+'1000010'+'1110100'+'1000010'+'1100110'+'101'});
 assert.equal(ean13('4006381333931').digits,'4006381333931');assert.equal(ean13('590123412345').digits,'5901234123457');assert.throws(()=>ean13('4006381333932'),/校验位/);for(const x of ['', 'abc','1234','12345678901234','12345678901a'])assert.throws(()=>ean13(x),/EAN-13/);
 assert.equal((barcodeSvg(ean13('400638133393').bits,'4006381333931').match(/<rect x=/g)||[]).length,[...ean13('400638133393').bits].filter(x=>x==='1').length)
});
test('QR version capacity, reserved structures, and known data bits',()=>{
 for(const [len,version] of [[1,1],[17,1],[18,2],[32,2],[33,3],[53,3],[54,4],[78,4]]){const code=qr('A'.repeat(len));assert.equal(code.version,version);assert.equal(code.matrix.length,17+4*version);assert.ok(code.matrix.every(row=>row.length===code.matrix.length&&row.every(v=>v===0||v===1)))}
 const one=qr('A');assert.equal(one.bytes,1);assert.equal(one.matrix[0].slice(0,8).join(''),'11111110');assert.equal(one.matrix[6].slice(0,8).join(''),'11111110');assert.equal(one.matrix[one.matrix.length-8][8],1);assert.equal(svg(one.matrix,'QR Code').includes('<script>'),false);
 assert.equal(qr('你').bytes,3);assert.throws(()=>qr(''),/请输入/);assert.throws(()=>qr('A'.repeat(79)),/容量/);assert.throws(()=>qr('你'.repeat(27)),/容量/);
});
// Decode the generated QR via independent traversal of the published matrix, removing
// mask 0 and checking the byte-mode header and payload (including UTF-8).
test('QR codewords carry the complete byte payload in scanner traversal order',()=>{
 for(const text of ['A','HELLO WORLD','你好 🌏','X'.repeat(17),'X'.repeat(32),'X'.repeat(53),'X'.repeat(78)]){
  const {matrix,version,bytes}=qr(text),n=matrix.length,used=Array.from({length:n},()=>Array(n).fill(false));const mark=(x,y)=>{if(x>=0&&y>=0&&x<n&&y<n)used[y][x]=true};
  for(const [cx,cy] of [[0,0],[n-7,0],[0,n-7]])for(let dy=-1;dy<=7;dy++)for(let dx=-1;dx<=7;dx++)mark(cx+dx,cy+dy);
  for(let i=8;i<n-8;i++){mark(i,6);mark(6,i)}if(version>=2)for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)mark(n-7+dx,n-7+dy);
  for(let i=0;i<9;i++){mark(8,i);mark(i,8)}for(let i=0;i<8;i++){mark(n-1-i,8);mark(8,n-1-i)}
  const bits=[];let upwards=true;for(let x=n-1;x>=1;x-=2){if(x===6)x=5;for(let k=0;k<n;k++){const y=upwards?n-1-k:k;for(let dx=0;dx<2;dx++)if(!used[y][x-dx])bits.push(matrix[y][x-dx]^((x-dx+y)%2===0?1:0))}upwards=!upwards}
  const read=(start,size)=>parseInt(bits.slice(start,start+size).join(''),2);assert.equal(read(0,4),4,text);assert.equal(read(4,8),bytes,text);const actual=Uint8Array.from({length:bytes},(_,i)=>read(12+i*8,8));assert.equal(new TextDecoder().decode(actual),text);
 }
});
