(() => {
  'use strict';
  const rows = [
    ['te-markdown','Markdown 实时预览','文本','Md','支持标题、强调、链接、列表和代码的安全预览'],
    ['te-chinese-number','中文数字互转','文本','壹','整数与中文数字互转（至万亿）'],
    ['te-typography','中文标点排版','文本','「」','整理中文标点与重复空格'],
    ['te-cjk-space','中英文加空格','文本','间','在汉字与英文数字之间添加空格'],
    ['te-width','全角半角转换','文本','Ａ','英数、标点及空格全半角互转'],
    ['te-newline','换行空格互转','文本','↵','换行合并为空格或按空格分行'],
    ['te-rmb','人民币金额大写','文本','￥','金额精确到分，支持负数'],
    ['te-vertical','文字竖排','文本','竖','按列竖排，可从右向左阅读'],
    ['te-shuffle','文本行乱序','文本','⤨','使用安全随机数洗牌文本行'],
    ['te-extract-url','文本提取 URL','文本','🔗','从文本提取 HTTP 与 HTTPS 链接'],
    ['te-extract-date','文本日期提取','文本','日','提取并验证公历年月日'],
    ['te-speech','浏览器朗读','文本','▶','语音朗读、暂停、继续、停止'],
    ['te-fancy','花体英文转换','文本','𝒜','英文数字转换为 Unicode 数学粗体'],
    ['te-random-sentence','随机句子生成','文本','✎','本地词组随机组合句子'],
    ['te-ascii','ASCII 码对照','开发','A','查看 ASCII 字符十进制和十六进制'],
    ['te-base32','Base32 编解码','开发','B32','RFC 4648 Base32 与 UTF-8 文本互转'],
    ['te-base58','Base58 编解码','开发','B58','比特币字母表 Base58 与 UTF-8 互转'],
    ['te-crc32','CRC32 校验','开发','#','计算 UTF-8 文本 CRC32 校验值'],
    ['te-hmac','HMAC 计算','开发','H','用 Web Crypto 计算 HMAC SHA 系列'],
    ['te-jwt','JWT 解码','开发','JWT','解析 JWT 头、载荷及签名；不验证签名'],
    ['te-utf8','UTF-8 字节查看','开发','8','逐字符显示 UTF-8 字节与码点'],
    ['te-unicode','Unicode 转义','开发','\\u','文字与 JavaScript Unicode 转义互转'],
    ['te-hash','SHA 哈希计算','开发','#','计算 SHA-1、SHA-256、SHA-384、SHA-512'],
    ['te-bytes','字符串字节互转','开发','0x','文本 UTF-8 与十六进制字节互转'],
    ['te-bcc','异或校验 BCC','开发','⊕','UTF-8 文本或十六进制字节的异或值'],
    ['te-morse','摩斯电码转换','开发','·−','英文数字标点与摩斯电码互转']
  ];
  window.newTextEncodeCatalog = rows.map(([id,name,group,icon,description]) => [id,name,group,icon,group === '文本' ? '#dcddef' : '#d7e8e4',description]);
  const A32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', A58='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  const encoder=new TextEncoder(), decoder=new TextDecoder('utf-8',{fatal:true});
  const bytes=s=>encoder.encode(s), hex=b=>Array.from(b,x=>x.toString(16).padStart(2,'0')).join('').toUpperCase();
  const unhex=s=>{ const clean=s.trim().replace(/(?:0x|\s|[:,;-])/gi,''); if(!clean || clean.length%2 || /[^\da-f]/i.test(clean)) throw Error('请输入偶数位有效十六进制字节。'); return Uint8Array.from(clean.match(/../g),v=>parseInt(v,16)); };
  const b64url=s=>{if(!/^[A-Za-z0-9_-]+$/.test(s)||s.length%4===1)throw Error('JWT Base64URL 字段无效。');const raw=atob(s.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-s.length%4)%4));const data=Uint8Array.from(raw,x=>x.charCodeAt(0));if((s.length%4===2&&data[data.length-1]&15)||(s.length%4===3&&data[data.length-1]&3))throw Error('JWT Base64URL 填充位无效。');return decoder.decode(data);};
  const digit='零一二三四五六七八九', finance='零壹贰叁肆伍陆柒捌玖';
  function chineseInteger(n, upper=false) {
    if(n===0n)return upper?'零':'零';
    if(n<0n)return '负'+chineseInteger(-n,upper);
    if(n>=10000000000000000n)throw Error('数字须小于一京。');
    const d=upper?finance:digit, units=upper?['','拾','佰','仟']:['','十','百','千'];
    const blocks=['','万','亿','万亿'];let out='', pending=false, index=0;
    while(n>0n){const part=Number(n%10000n);n/=10000n;
      if(part){let seg='', zero=false;for(let k=3;k>=0;k--){const v=Math.floor(part/10**k)%10;if(v){if(zero&&seg)seg+=d[0];seg+=d[v]+units[k];zero=false;}else if(seg)zero=true;}
        if(out&&(pending||part<1000)&&!out.startsWith(d[0]))out=d[0]+out;
        out=seg+blocks[index]+out;pending=false;
      }else if(out)pending=true;
      index++;
    }
    return !upper?out.replace(/^一十/,'十'):out;
  }
  function parseChinese(s){
    s=s.trim().replace(/^负/,'-').replace(/[〇○]/g,'零').replace(/两/g,'二');
    let neg=s.startsWith('-');if(neg)s=s.slice(1);
    if(neg&&s==='零')throw Error('零不需要负号。');
    if(!s||s.length>80||!/^[零一二三四五六七八九十百千万亿]+$/.test(s))throw Error('仅支持规范的中文整数（零至万亿）。');
    let total=0n, section=0n, digitValue=null, lastSmall=10000, lastBig=10000000000000000n;
    for(const c of s){const d=digit.indexOf(c);if(d>=0){if(digitValue!==null&&digitValue!==0n)throw Error('中文数字格式无效。');digitValue=BigInt(d);continue;}
      const small={'十':10,'百':100,'千':1000}[c];if(small){if(small>=lastSmall)throw Error('中文数字单位顺序无效。');section+=(digitValue===null?1n:digitValue)*BigInt(small);digitValue=null;lastSmall=small;continue;}
      const big=c==='万'?10000n:100000000n;if(big>=lastBig||(!section&&!digitValue))throw Error('中文数字单位顺序无效。');section+=digitValue||0n;total+=section*big;section=0n;digitValue=null;lastSmall=10000;lastBig=big;
    }
    const result=(total+section+(digitValue||0n))*(neg?-1n:1n);
    if(chineseInteger(result)!==(neg?'负':'')+s)throw Error('请输入完整规范的中文数字，例如一百零二。');
    return result.toString();
  }
  function rmb(s){if(!/^-?(?:0|[1-9]\d{0,15})(?:\.\d{1,2})?$/.test(s))throw Error('请输入小于一京、最多两位小数的金额。');let neg=s.startsWith('-');if(neg)s=s.slice(1);const [whole,frac='']=s.split('.');let out=chineseInteger(BigInt(whole),true)+'元';const j=+(frac[0]||0),f=+(frac[1]||0);if(j)out+=finance[j]+'角';else if(f&&BigInt(whole)>0n)out+='零';if(f)out+=finance[f]+'分';if(!j&&!f)out+='整';return (neg?'负':'')+out;}
  function base32Encode(b){let bit=0,value=0,out='';for(const x of b){value=(value<<8)|x;bit+=8;while(bit>=5){out+=A32[(value>>>(bit-=5))&31];}}if(bit)out+=A32[(value<<(5-bit))&31];return out.padEnd(Math.ceil(out.length/8)*8,'=');}
  function base32Decode(s){s=s.trim().toUpperCase();if(!/^(?:[A-Z2-7]{8})*(?:[A-Z2-7]{2}======|[A-Z2-7]{4}====|[A-Z2-7]{5}===|[A-Z2-7]{7}=)?$/.test(s))throw Error('Base32 格式或填充无效。');let bit=0,value=0,out=[];for(const c of s.replace(/=+$/,'')){value=(value<<5)|A32.indexOf(c);bit+=5;if(bit>=8)out.push((value>>>(bit-=8))&255);}if(bit&&(value&((1<<bit)-1)))throw Error('Base32 末尾填充位无效。');return new Uint8Array(out);}
  function base58Encode(b){let n=0n;for(const x of b)n=n*256n+BigInt(x);let out='';while(n){out=A58[Number(n%58n)]+out;n/=58n;}const first=b.findIndex(x=>x!==0);return A58[0].repeat(first<0?b.length:first)+out;}
  function base58Decode(s){if(!s||[...s].some(c=>!A58.includes(c)))throw Error('Base58 含非法字符或为空。');let n=0n;for(const c of s)n=n*58n+BigInt(A58.indexOf(c));let out=[];while(n){out.unshift(Number(n&255n));n>>=8n;}return Uint8Array.from([...Array((s.match(/^1*/)||[''])[0].length).fill(0),...out]);}
  const crcTable=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;return c>>>0;});
  function crc32(b){let c=0xFFFFFFFF;for(const x of b)c=crcTable[(c^x)&255]^(c>>>8);return ((c^0xFFFFFFFF)>>>0).toString(16).toUpperCase().padStart(8,'0');}
  const morseCodes=['.-','-...','-.-.','-..','.','..-.','--.','....','..','.---','-.-','.-..','--','-.','---','.--.','--.-','.-.','...','-','..-','...-','.--','-..-','-.--','--..','-----','.----','..---','...--','....-','.....','-....','--...','---..','----.','.-.-.-','--..--','..--..','-.-.--','-..-.','-.--.','-.--.-','.-...','---...','-.-.-.','-...-','.-.-.','-....-','..--.-','.----.','.-..-.','.--.-.'];
  const morseChars='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,?!/()&:;=+-_\'"@';const morseMap=new Map([...morseChars].map((c,i)=>[c,morseCodes[i]]));const reverseMorse=new Map([...morseMap].map(([k,v])=>[v,k]));
  const options={
    'te-chinese-number':[['数字 → 中文','forward'],['中文 → 数字','reverse']], 'te-width':[['半角 → 全角','forward'],['全角 → 半角','reverse']], 'te-newline':[['换行 → 空格','forward'],['空格 → 换行','reverse']],
    'te-vertical':[['从右往左','forward'],['从左往右','reverse']], 'te-base32':[['编码','forward'],['解码','reverse']], 'te-base58':[['编码','forward'],['解码','reverse']],
    'te-unicode':[['转义','forward'],['还原','reverse']], 'te-bytes':[['文本 → 字节','forward'],['字节 → 文本','reverse']], 'te-bcc':[['UTF-8 文本','forward'],['十六进制字节','reverse']], 'te-morse':[['文字 → 摩斯','forward'],['摩斯 → 文字','reverse']]
  };
  const escapeHTML=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function markdown(s){let html=escapeHTML(s), code=[];html=html.replace(/```([^\n`]*)\n([\s\S]*?)```/g,(_,lang,body)=>{code.push('<pre><code>'+body+'</code></pre>');return `\u0000${code.length-1}\u0000`;});html=html.replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g,(_,label,url)=>`<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`).replace(/\*\*([^*\n]+)\*\*/g,'<strong>$1</strong>').replace(/\*([^*\n]+)\*/g,'<em>$1</em>');html=html.split(/\r?\n/).map(line=>{const m=/^(#{1,6})\s+(.+)$/.exec(line);if(m)return `<h${m[1].length}>${m[2]}</h${m[1].length}>`;return /^[-*] /.test(line)?'<div>• '+line.slice(2)+'</div>':line;}).join('<br>');return html.replace(/\u0000(\d+)\u0000/g,(_,i)=>code[+i]);}
  function randomIndex(size){const a=new Uint32Array(1),limit=Math.floor(4294967296/size)*size;do{crypto.getRandomValues(a);}while(a[0]>=limit);return a[0]%size;}
  function dateExtract(s){const found=[];const re=/(\d{4})([-/.年])(\d{1,2})(?:[-/.月])(\d{1,2})日?(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/g;for(const m of s.matchAll(re)){const [year,month,day]=[+m[1],+m[3],+m[4]];if(year<1||month<1||month>12||day<1||day>(month===2?((year%4===0&&year%100!==0)||year%400===0?29:28):[4,6,9,11].includes(month)?30:31)||m[5]!==undefined&&(+m[5]>23||+m[6]>59||m[7]!==undefined&&+m[7]>59))continue;found.push(m[0]);}return found.join('\n');}
  async function transform(id,s,mode,extra){switch(id){
    case 'te-markdown':return markdown(s);
    case 'te-chinese-number':return mode==='reverse'?parseChinese(s):(/^[-+]?\d+$/.test(s.trim())?chineseInteger(BigInt(s.trim())):(()=>{throw Error('请输入阿拉伯整数。');})());
    case 'te-typography':return s.replace(/[\u3000]/g,' ').replace(/\.{3,}/g,'……').replace(/--+/g,'——').replace(/\s+([，。！？；：、])/g,'$1').replace(/([，。！？；：、])\s+/g,'$1').replace(/([，。！？；：、])\1+/g,'$1').replace(/[ \t]{2,}/g,' ');
    case 'te-cjk-space':return s.replace(/([\p{Script=Han}])([A-Za-z0-9])/gu,'$1 $2').replace(/([A-Za-z0-9])([\p{Script=Han}])/gu,'$1 $2');
    case 'te-width':return mode==='reverse'?s.replace(/[！-～]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248)).replace(/　/g,' '):s.replace(/[!-~]/g,c=>String.fromCharCode(c.charCodeAt(0)+65248)).replace(/ /g,'　');
    case 'te-newline':return mode==='reverse'?s.trim().split(/[ \t]+/).join('\n'):s.replace(/\r?\n/g,' ');
    case 'te-rmb':return rmb(s.trim());
    case 'te-vertical':{const lines=s.split(/\r?\n/).map(x=>[...x]);const h=Math.max(...lines.map(x=>x.length)),order=mode==='reverse'?lines:lines.reverse();return Array.from({length:h},(_,i)=>order.map(x=>x[i]||'　').join('').trimEnd()).join('\n');}
    case 'te-shuffle':{const a=s.split(/\r?\n/);for(let i=a.length-1;i>0;i--){let j=randomIndex(i+1);[a[i],a[j]]=[a[j],a[i]];}return a.join('\n');}
    case 'te-extract-url':return [...s.matchAll(/https?:\/\/[^\s<>"'，。！？；、）】]+/gi)].map(m=>m[0].replace(/[.,;!?]+$/,'')).filter(x=>{try{const u=new URL(x);return /^https?:$/.test(u.protocol)&&!!u.hostname;}catch{return false;}}).join('\n');
    case 'te-extract-date':return dateExtract(s);
    case 'te-fancy':return [...s].map(c=>{let n=c.codePointAt(0);if(n>=65&&n<=90)return String.fromCodePoint(0x1D400+n-65);if(n>=97&&n<=122)return String.fromCodePoint(0x1D41A+n-97);if(n>=48&&n<=57)return String.fromCodePoint(0x1D7CE+n-48);return c;}).join('');
    case 'te-random-sentence':{const count=Number(s.trim()||'1');if(!Number.isInteger(count)||count<1||count>30)throw Error('请输入 1～30 的句子数量。');const actors=['清晨的风','远处的灯','窗边的猫','一位旅人','雨后的城市'],actions=['悄悄照亮','正在寻找','轻轻穿过','缓缓拥抱','忽然记起'],objects=['安静的街道','一封旧信','新的方向','漫长的夏天','温柔的梦'];return Array.from({length:count},()=>actors[randomIndex(actors.length)]+actions[randomIndex(actions.length)]+objects[randomIndex(objects.length)]+'。').join('\n');}
    case 'te-ascii':return [...s].map(c=>{const n=c.charCodeAt(0);if(n>127)throw Error('ASCII 仅接受码值 0～127 的字符。');return `${c===' '?'<SPACE>':n<32||n===127?'<CONTROL>':c}\t${n}\t0x${n.toString(16).toUpperCase().padStart(2,'0')}`;}).join('\n');
    case 'te-base32':return mode==='reverse'?decoder.decode(base32Decode(s)):base32Encode(bytes(s));
    case 'te-base58':if(s.length>8192)throw Error('Base58 输入不能超过 8192 字符。');return mode==='reverse'?decoder.decode(base58Decode(s.trim())):base58Encode(bytes(s));
    case 'te-crc32':return crc32(bytes(s));
    case 'te-hmac':{if(!extra.key.value)throw Error('请输入 HMAC 密钥。');const key=await crypto.subtle.importKey('raw',bytes(extra.key.value),{name:'HMAC',hash:extra.algorithm.value},false,['sign']);return hex(new Uint8Array(await crypto.subtle.sign('HMAC',key,bytes(s))));}
    case 'te-jwt':{const parts=s.trim().split('.');if(parts.length!==3||!parts[2]||!/^[A-Za-z0-9_-]+$/.test(parts[2]))throw Error('JWT 应有三个有效的 Base64URL 部分。');const head=JSON.parse(b64url(parts[0])),payload=JSON.parse(b64url(parts[1]));if(!head||typeof head!=='object'||Array.isArray(head)||!payload||typeof payload!=='object')throw Error('JWT 的头与载荷须为 JSON 对象。');return `Header:\n${JSON.stringify(head,null,2)}\n\nPayload:\n${JSON.stringify(payload,null,2)}\n\nSignature (Base64URL):\n${parts[2]}\n\n注意：仅解码，未验证签名。`;}
    case 'te-utf8':return [...s].map(c=>`${c==='\n'?'\\n':c===' '?'[空格]':c}\tU+${c.codePointAt(0).toString(16).toUpperCase().padStart(4,'0')}\t${hex(bytes(c)).match(/../g).join(' ')}`).join('\n');
    case 'te-unicode':if(mode==='reverse'){if(/\\u(?!\{[0-9a-fA-F]{1,6}\}|[0-9a-fA-F]{4})/.test(s))throw Error('Unicode 转义格式无效。');const restored=s.replace(/\\u(?:\{([0-9a-fA-F]{1,6})\}|([0-9a-fA-F]{4}))/g,(_,cp,u)=>{const n=parseInt(cp||u,16);if(n>0x10FFFF)throw Error('Unicode 码点超出范围。');return String.fromCodePoint(n);});if(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(restored))throw Error('Unicode 代理对不完整。');return restored;}return [...s].map(c=>{const p=c.codePointAt(0);return p<=0xFFFF?'\\u'+p.toString(16).toUpperCase().padStart(4,'0'):[...Array(c.length)].map((_,i)=>'\\u'+c.charCodeAt(i).toString(16).toUpperCase().padStart(4,'0')).join('');}).join('');
    case 'te-hash':return hex(new Uint8Array(await crypto.subtle.digest(extra.algorithm.value,bytes(s))));
    case 'te-bytes':return mode==='reverse'?decoder.decode(unhex(s)):hex(bytes(s)).match(/../g)?.join(' ')||'';
    case 'te-bcc':return (Array.from(mode==='reverse'?unhex(s):bytes(s)).reduce((x,y)=>x^y,0)).toString(16).toUpperCase().padStart(2,'0');
    case 'te-morse':return mode==='reverse'?s.trim().split(/\s*\/\s*/).map(word=>word.split(/\s+/).map(x=>{if(!reverseMorse.has(x))throw Error('未知摩斯码：'+x);return reverseMorse.get(x);}).join('')).join(' '):[...s.toUpperCase()].map(c=>{if(c===' ')return '/';if(!morseMap.has(c))throw Error('仅支持英文、数字及常见英文标点：'+c);return morseMap.get(c);}).join(' ');
    default:throw Error('未知工具。');
  }}
  window.newTextEncodeTool=(id,root)=>{
    if(!window.newTextEncodeCatalog.some(x=>x[0]===id))throw Error('未知工具：'+id);
    const panel=document.createElement('div');panel.className='extra text-encode-tool';root.replaceChildren(panel);
    const make=(tag,label,attrs={})=>{const wrap=document.createElement('label');wrap.textContent=label;const field=document.createElement(tag);Object.assign(field,attrs);wrap.append(field);panel.append(wrap);return field;};
    const input=make('textarea',id==='te-random-sentence'?'句子数量（1～30）':'输入',{rows:7,placeholder:id==='te-rmb'?'例如 1234.56':id==='te-random-sentence'?'1':'请输入内容'});
    let mode;if(options[id]){mode=make('select','操作');for(const [name,value] of options[id])mode.add(new Option(name,value));}
    const extra={};if(id==='te-hmac')extra.key=make('input','密钥',{type:'password'});
    if(['te-hmac','te-hash'].includes(id)){extra.algorithm=make('select','算法');for(const name of id==='te-hmac'?['SHA-256','SHA-384','SHA-512','SHA-1']:['SHA-256','SHA-384','SHA-512','SHA-1'])extra.algorithm.add(new Option(name,name));}
    if(id==='te-speech'){const voice=make('select','语言 / 声音'),rate=make('input','语速',{type:'range',min:'0.5',max:'2',step:'0.1',value:'1'}),pitch=make('input','音调',{type:'range',min:'0',max:'2',step:'0.1',value:'1'});const controls=document.createElement('div');controls.className='more-actions';panel.append(controls);const status=document.createElement('output');status.setAttribute('aria-live','polite');panel.append(status);const synth=window.speechSynthesis;let active=false, disposed=false;const refresh=()=>{if(disposed)return;const selected=voice.value;voice.replaceChildren();if(synth)for(const v of synth.getVoices()){const option=new Option(`${v.name} (${v.lang})`,v.voiceURI);voice.add(option);}if(selected)voice.value=selected;};if(synth){refresh();synth.addEventListener?.('voiceschanged',refresh);}const button=(label,action)=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=action;controls.append(b);};button('朗读',()=>{if(!synth){status.textContent='当前浏览器不支持语音朗读。';return;}if(!input.value.trim()){status.textContent='请输入朗读文本。';return;}synth.cancel();const u=new SpeechSynthesisUtterance(input.value);u.rate=+rate.value;u.pitch=+pitch.value;const selected=synth.getVoices().find(v=>v.voiceURI===voice.value);if(selected){u.voice=selected;u.lang=selected.lang;}u.onend=()=>{active=false;if(!disposed)status.textContent='朗读结束。';};u.onerror=()=>{active=false;if(!disposed)status.textContent='朗读失败，请检查系统语音服务。';};active=true;synth.speak(u);status.textContent='正在朗读。';});button('暂停',()=>{if(active&&synth){synth.pause();status.textContent='已暂停。';}});button('继续',()=>{if(active&&synth){synth.resume();status.textContent='继续朗读。';}});button('停止',()=>{if(synth){synth.cancel();active=false;status.textContent='已停止。';}});return ()=>{disposed=true;synth?.removeEventListener?.('voiceschanged',refresh);if(active)synth?.cancel();root.replaceChildren();};}
    const output=make('textarea',id==='te-markdown'?'安全 HTML 结果':'结果',{rows:8,readOnly:true});
    if(id==='te-markdown'){const preview=document.createElement('div');preview.setAttribute('aria-label','Markdown 预览');panel.append(preview);input.addEventListener('input',()=>{preview.innerHTML=markdown(input.value);});}
    const actions=document.createElement('div');actions.className='more-actions';panel.append(actions);const run=document.createElement('button');run.type='button';run.className='primary';run.textContent='处理';actions.append(run);const copy=document.createElement('button');copy.type='button';copy.textContent='复制结果';actions.append(copy);const status=document.createElement('output');status.setAttribute('aria-live','polite');panel.append(status);
    let disposed=false,token=0;const clear=()=>{output.value='';status.textContent='';token++;};input.addEventListener('input',clear);mode?.addEventListener('change',clear);extra.key?.addEventListener('input',clear);extra.algorithm?.addEventListener('change',clear);
    run.onclick=async()=>{const seq=++token;output.value='';if(!input.value.trim()&&id!=='te-random-sentence'){status.textContent='请输入内容。';return;}if(input.value.length>200000){status.textContent='输入不能超过 20 万字符。';return;}try{const result=await transform(id,input.value,mode?.value||'forward',extra);if(disposed||seq!==token)return;output.value=result;status.textContent=result?'处理完成。':'没有匹配结果。';}catch(e){if(disposed||seq!==token)return;output.value='';status.textContent=e instanceof TypeError&&/encoded data|decode|UTF-8/i.test(e.message)?'字节内容不是有效的 UTF-8。':'处理失败：'+e.message;}};
    copy.onclick=async()=>{if(!output.value){status.textContent='请先生成结果。';return;}try{await navigator.clipboard.writeText(output.value);if(!disposed)status.textContent='已复制。';}catch{if(!disposed)status.textContent='复制失败，请手动选择结果。';}};
    return ()=>{disposed=true;token++;root.replaceChildren();};
  };
})();
