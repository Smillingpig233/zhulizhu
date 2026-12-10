const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const src=fs.readFileSync(require('node:path').join(__dirname,'../tools-dev-math.js'),'utf8');
let panel;
const sandbox={window:{},crypto:require('node:crypto').webcrypto,URL,DOMParser:undefined,document:{createElement(){panel={innerHTML:'',removed:false,fields:{},querySelector(s){if(s==='[data-run]')return this.run||(this.run={});if(s==='[data-status]')return this.status||(this.status={textContent:''});const m=s.match(/^\[data-k="([^"]+)"\]$/);return m?(this.fields[m[1]] ||= {dataset:{k:m[1]},value:'',addEventListener(){}}):undefined;},querySelectorAll(s){return s==='[data-k]'?Object.values(this.fields):[];},remove(){this.removed=true;}};return panel;}}};
vm.runInNewContext(src,sandbox,{filename:'tools-dev-math.js'});
const catalog=sandbox.window.newDevMathCatalog;
assert.equal(catalog.length,35);
assert.equal(new Set(catalog.map(x=>x[0])).size,catalog.length);
const tests=[
 ['nd-ip',{a:'192.168.1.10/24'},/网络地址：192\.168\.1\.0/],
 ['nd-ip',{a:'10.0.0.1/31'},/可用地址数：2/],
 ['nd-ipv6',{a:'2001:db8::1'},/2001:db8::1/],
 ['nd-chmod',{a:'rwxr-xr-x'},/755 → rwxr-xr-x/],
 ['nd-jsort',{a:'{"z":1,"a":2}'},/"a": 2[\s\S]*"z": 1/],
 ['nd-jrename',{a:'{"old":{"old":1}}',b:'old',c:'new'},/重命名 2 处/],
 ['nd-jdiff',{a:'{"x":1}',b:'{"x":2}'},/1 → 2/],
 ['nd-jclass',{a:'{"age":20}',b:'cs'},/public long age/],
 ['nd-jcsv',{a:'[{"a":"hello, world"}]',b:'toCSV'},/"hello, world"/],
 ['nd-csv',{a:'a,b\n"x,y",2'},/"x,y" \| "2"/],
 ['nd-rem',{a:'32',b:'px',c:'16'},/2rem/],
 ['nd-complement',{a:'-5',b:'8'},/11111011/],
 ['nd-combo',{a:'10',b:'3'},/C\(10,3\) = 120/],
 ['nd-factorial',{a:'20'},/2432902008176640000/],
 ['nd-fibonacci',{a:'11'},/F10=55/],
 ['nd-game24',{a:'3 3 8 8'},/÷/],
 ['nd-roman',{a:'MCMXCIV'},/1994/],
 ['nd-gpa',{a:'A,3,4\nB,2,3'},/3\.6/],
 ['nd-factor',{a:'360'},/2\^3 × 3\^2 × 5/],
 ['nd-stats',{a:'1,2,2,3,4'},/中位数：2/],
 ['nd-matrix',{a:'1 2\n3 4',b:'',c:'det'},/行列式：-2/],
 ['nd-radix',{a:'FF',b:'1',c:'+',d:'16',e:'10'},/结果：256/],
 ['nd-csv',{a:'"unclosed'},/CSV 引号未闭合。/,'error'],
 ['nd-ip',{a:'999.2.3.4/24'},/合法 IPv4/,'error'],
 ['nd-roman',{a:'IIII'},/标准写法/,'error'],
 ['nd-matrix',{a:'1 2\n2 4',b:'',c:'inverse'},/不可逆/,'error'],
 ['nd-game24',{a:'1 2 3'},/恰好四个/,'error']
];
for(const [id,data,expected,kind] of tests){const root={replaceChildren(x){this.child=x;}};const cleanup=sandbox.window.newDevMathTool(id,root);for(const [k,v] of Object.entries(data))panel.fields[k]={dataset:{k},value:v,addEventListener(){}};panel.run.onclick();assert.match(kind==='error'?panel.status.textContent:panel.fields.result.value,expected,id);cleanup();assert.equal(panel.removed,true);}
for(const [id] of catalog){const root={replaceChildren(x){this.child=x;}};assert.equal(typeof sandbox.window.newDevMathTool(id,root),'function',id);}
console.log(`PASS ${catalog.length} catalog entries, ${tests.length} functional and boundary cases`);
