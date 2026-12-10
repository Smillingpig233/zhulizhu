(() => {
'use strict';
const catalog = [
 ['si-htpasswd','htpasswd SHA-1 生成','密码安全','🔐','#dce8f4','Apache {SHA} 格式；仅兼容旧系统，优先使用 bcrypt 或 Argon2'],
 ['si-rsa-pem','RSA PEM 密钥导出','密码安全','🔑','#dce8f4','WebCrypto RSA-OAEP 2048/3072 位，导出 SPKI 公钥与 PKCS8 私钥'],
 ['si-ico','多尺寸 ICO 生成','图片生成','🖼️','#e5e8f3','将本地图片编码为含 16、32、48、64、128、256 像素 PNG 帧的 ICO'],
 ['si-passphrase','随机密码短语','密码安全','🎲','#dce8f4','密码学安全随机组合，建议使用可信密码管理器'],
 ['si-weak-check','弱密码自查','密码安全','🛡️','#dce8f4','本地提示常见弱密码特征，不保存或发送密码'],
 ['si-security-checklist','账号安全清单','密码安全','☑️','#dce8f4','本地账号防护检查建议'],
 ['si-svg-check','SVG 安全校验','图片生成','🔎','#e5e8f3','检查 SVG XML 格式与常见活动内容；不作为安全净化器']
];
window.newSecurityImageCatalog = catalog;
const fail = text => { throw Error(text); };
const fields = {
 'htpasswd':'<label>用户名（不含冒号或控制字符）<input data-k="user" autocomplete="off"></label><label>密码<input data-k="password" type="password" autocomplete="new-password"></label>',
 'rsa-pem':'<label>RSA 密钥位数<select data-k="bits"><option value="2048">2048 位</option><option value="3072">3072 位</option></select></label>',
 ico:'<label>选择本地图片<input data-k="image" type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp"></label>',
 passphrase:'<label>词语数量（4–12）<input data-k="count" type="number" min="4" max="12" value="6"></label>',
 'weak-check':'<label>输入待检查密码（仅在本机分析）<input data-k="password" type="password" autocomplete="off"></label>',
 'security-checklist':'<div data-checklist></div><output data-progress role="status" aria-live="polite"></output><button type="button" data-reset>清空勾选</button>',
 'svg-check':'<label>SVG 源代码<textarea data-k="svg" rows="9" maxlength="200000" placeholder="<svg xmlns=...></svg>"></textarea></label>'
};
const notes = {
 'htpasswd':'Apache htpasswd 的 {SHA} 是对 UTF-8 密码直接计算 SHA-1，再以 Base64 编码摘要；没有盐，也没有工作因子。仅用于兼容旧配置，新的密码存储优先选 Argon2id 或 bcrypt。',
 'rsa-pem':'WebCrypto RSA-OAEP / SHA-256。公钥是 SPKI PEM，私钥是未加密 PKCS8 PEM。请将私钥离线妥善保管；不要把它发送给他人。',
 ico:'包含 16、32、48、64、128、256 像素 PNG 帧；透明图片可保留透明背景。',
 passphrase:'使用 WebCrypto 从内置中文词表独立抽取；词表有限，重要账号建议使用可信密码管理器生成并保存密码。',
 'weak-check':'只检查本地常见模式，不查询泄露数据库；未发现弱点也不代表密码安全。',
 'security-checklist':'按账号逐项勾选，进度只在当前页面保留；关闭页面后请重新检查。',
 'svg-check':'只做本地静态检查，不净化 SVG；禁止将未经信任的 SVG 原样插入页面 DOM。'
};
const bytesToBase64 = bytes => { let result=''; for(let i=0;i<bytes.length;i+=8192) result+=String.fromCharCode(...bytes.subarray(i,i+8192)); return btoa(result); };
const pem = (label, data) => `-----BEGIN ${label}-----\n${bytesToBase64(new Uint8Array(data)).match(/.{1,64}/g).join('\n')}\n-----END ${label}-----`;
const randomIndex = limit => { const values=new Uint32Array(1), ceiling=Math.floor(4294967296/limit)*limit; do { crypto.getRandomValues(values); } while(values[0]>=ceiling); return values[0]%limit; };
const words='山川 星河 清风 明月 晨光 暮色 竹影 松涛 云海 海棠 春雨 秋叶 夏花 冬雪 飞鸟 小鹿 森林 溪流 茶香 书页 笔墨 灯火 远帆 晴空 朝霞 晚霞 青石 玉兰 桥畔 星辰 枫林 微光 碧水 花园 初夏 岸边 田野 暖阳 雪松 岩石 银杏 露珠 蓝天 白云 草地 麦田 稻穗 青苔 石榴 桃花 桂花 荷叶 莲蓬 兰花 梅枝 栀子 茉莉 紫藤 芦苇 蒲公英 梧桐 榕树 柏树 橡树 桦林 竹林 山谷 山峰 山路 岩洞 峡谷 平原 草原 沙丘 海湾 海浪 沙滩 岛屿 湖泊 水岸 泉水 瀑布 河流 小桥 渔船 灯塔 风车 木屋 石阶 小径 篱笆 庭院 屋檐 窗台 书房 纸张 墨水 铅笔 画笔 画册 地图 罗盘 时钟 风铃 雨伞 背包 陶杯 瓷碗 茶壶 棉布 丝带 纽扣 木箱 铜铃 纸鸢 萤火 晨雾 夜空 月光 星光 日出 日落 彩虹 云朵 微风 细雨 雪花 霜叶 晚风 初晴 晴雨 远山 近水 翠竹 红枫 青瓦 白墙 石桥 木桥 渡口 港湾 车站 街角 广场 公园 花坛 果园 菜园 蘑菇 松果 橘子 柠檬 苹果 梨花 樱桃 葡萄 栗子 花生 小麦 玉米 南瓜 番茄 薄荷 罗勒 鼠尾草 海盐 琥珀 珍珠 水晶 雨燕 海鸥 白鹭 燕子 麻雀 蜜蜂 蝴蝶 蜻蜓 松鼠 野兔 小熊 小羊 羚羊 海豚 鲸鱼 珊瑚 贝壳 海星'.split(' ');
const checklist=[['账号与登录','每个重要账号使用独立密码；避免在不同网站复用。','优先在支持的账号开启通行密钥，或选择身份验证器、硬件密钥等双因素方式。','恢复码存放在与账号不同的位置，并确认自己能找回。'],['恢复与设备','核对恢复邮箱和手机号仍由本人控制，并为恢复邮箱单独加固。','检查账号已登录设备与第三方授权，移除不认识或不再使用的项目。','开启系统和浏览器安全更新，设备启用锁屏与磁盘加密（如可用）。'],['防骗与后续','从自己保存的书签或官方应用进入登录页，核对域名后再输入密码。','不要向来电、聊天或邮件索取者提供验证码、恢复码或私钥。','若怀疑账号泄露，从可信设备修改密码、撤销会话并检查恢复方式。']];
function checkPassword(value) {
 if(!value) fail('请输入密码。');
 const issues=[];
 if([...value].length<12) issues.push('少于 12 个字符');
 if(/^(?:123456|password|qwerty|admin|letmein|111111|000000|iloveyou|abc123|password1|12345678|123456789|1234567890)$/i.test(value)) issues.push('属于常见弱密码');
 if(/(.)\1{3,}/u.test(value)) issues.push('存在连续重复字符');
 if(/(?:1234|abcd|qwer|asdf|zxcv|4321)/i.test(value)) issues.push('包含常见顺序或键盘模式');
 if(/^(\d{6,8}|[a-z]{1,8}\d{1,4})$/i.test(value)) issues.push('容易猜测的数字或短词组合');
 return issues.length ? `发现 ${issues.length} 项风险：\n${issues.map(s=>'• '+s).join('\n')}\n建议使用密码管理器生成独立的随机密码，并开启双因素认证。` : '未发现已知的简单弱点。仍需确保账号间不复用，检查是否泄露并开启双因素认证。';
}
function inspectSvg(source) {
 if(!source.trim()) fail('请输入 SVG 源代码。');
 if(source.length>200000) fail('SVG 源代码最多 200000 字符。');
 if(typeof DOMParser!=='function') fail('当前浏览器不支持 XML 校验。');
 const doc=new DOMParser().parseFromString(source,'image/svg+xml');
 if(doc.querySelector('parsererror') || doc.documentElement.localName!=='svg' || doc.documentElement.namespaceURI!=='http://www.w3.org/2000/svg') fail('不是有效的 SVG XML 文档。');
 const risky=[];
 for(const el of doc.getElementsByTagName('*')) {
  const name=el.localName.toLowerCase();
  if(['script','foreignobject','iframe','object','embed','animate','animatetransform','animatemotion','set'].includes(name)) risky.push(`<${name}>`);
  for(const attr of el.attributes) {
   const attrName=attr.name.toLowerCase(), value=attr.value.trim();
   if(attrName.startsWith('on') || /(?:^|:)href$/.test(attrName) && !value.startsWith('#') || /url\s*\(|@import|expression\s*\(/i.test(value) || /(?:javascript|data|vbscript):/i.test(value)) risky.push(`${name}[${attr.name}]`);
  }
 }
 return risky.length ? `XML 格式有效，但发现潜在活动内容：${[...new Set(risky)].slice(0,20).join('、')}。请勿直接插入页面。` : 'SVG XML 格式有效；未发现本工具覆盖的常见活动内容。静态检查不能证明 SVG 安全。';
}
async function makeIco(file) {
 if(!file || !/^image\/(?:png|jpeg|webp|gif|bmp)$/.test(file.type)) fail('请选择 PNG、JPEG、WebP、GIF 或 BMP 图片。');
 if(file.size>10*1024*1024) fail('图片最大 10 MB。');
 const url=URL.createObjectURL(file);
 try {
  const image=new Image(); image.src=url;
  await image.decode();
  if(!image.naturalWidth || !image.naturalHeight || image.naturalWidth*image.naturalHeight>25000000) fail('图片尺寸无效或像素数超过 2500 万。');
  const sizes=[16,32,48,64,128,256], frames=[];
  for(const size of sizes) {
   const canvas=document.createElement('canvas'); canvas.width=canvas.height=size;
   const ctx=canvas.getContext('2d'); if(!ctx) fail('无法创建 Canvas。');
   const side=Math.min(image.naturalWidth,image.naturalHeight);
   ctx.drawImage(image,(image.naturalWidth-side)/2,(image.naturalHeight-side)/2,side,side,0,0,size,size);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   if(!blob || blob.type!=='image/png') fail('PNG 编码失败。');
   frames.push(new Uint8Array(await blob.arrayBuffer()));
  }
  const headerSize=6+sizes.length*16, total=headerSize+frames.reduce((sum,x)=>sum+x.length,0), buffer=new ArrayBuffer(total), view=new DataView(buffer), out=new Uint8Array(buffer);
  view.setUint16(2,1,true);view.setUint16(4,sizes.length,true);
  let offset=headerSize;
  frames.forEach((frame,i)=>{const entry=6+i*16;out[entry]=sizes[i]===256?0:sizes[i];out[entry+1]=out[entry];view.setUint16(entry+4,1,true);view.setUint16(entry+6,32,true);view.setUint32(entry+8,frame.length,true);view.setUint32(entry+12,offset,true);out.set(frame,offset);offset+=frame.length;});
  return new Blob([buffer],{type:'image/x-icon'});
 } finally { URL.revokeObjectURL(url); }
}
window.newSecurityImageTool = (fullId,root) => {
 const id=fullId.replace(/^si-/,'');
 if(!Object.hasOwn(fields,id)) throw Error('未知工具：'+id);
 const box=document.createElement('div');box.className='extra security-image';root.replaceChildren(box);
 box.innerHTML=`<p>${notes[id]}</p>${fields[id]}${id==='security-checklist'?'':'<button type="button" data-run>生成结果</button><label>结果<textarea data-result rows="11" readonly></textarea></label><output data-status role="status" aria-live="polite"></output>'}`;
 if(id==='security-checklist') {
   const container=box.querySelector('[data-checklist]'),progress=box.querySelector('[data-progress]'),checks=[];
   for(const [group,...items] of checklist){const section=document.createElement('fieldset'),legend=document.createElement('legend');legend.textContent=group;section.append(legend);for(const text of items){const label=document.createElement('label'),input=document.createElement('input'),span=document.createElement('span');input.type='checkbox';span.textContent=text;label.append(input,span);section.append(label,document.createElement('br'));checks.push(input)}container.append(section)}
   const update=()=>{progress.textContent=`已检查 ${checks.filter(input=>input.checked).length}/${checks.length} 项。勾选仅代表您已核对，不保证账号安全。`};
   container.addEventListener('change',update);box.querySelector('[data-reset]').onclick=()=>{for(const input of checks)input.checked=false;update()};update();
  }
  const button=box.querySelector('[data-run]');
 if(button) button.onclick=async()=>{
  const result=box.querySelector('[data-result]'),status=box.querySelector('[data-status]');result.value='';status.textContent='';
  try {
   const value=k=>box.querySelector(`[data-k="${k}"]`).value;
   switch(id) {
    case 'htpasswd': {
     const user=value('user'), password=value('password');
     if(!user || /[:\x00-\x1f\x7f]/.test(user)) fail('请输入不含冒号或控制字符的用户名。');
     if(!password) fail('请输入密码。');
     const digest=await crypto.subtle.digest('SHA-1',new TextEncoder().encode(password));
     result.value=`${user}:{SHA}${bytesToBase64(new Uint8Array(digest))}`;break;
    }
    case 'rsa-pem': {
     const bits=Number(value('bits'));if(![2048,3072].includes(bits)) fail('密钥位数仅支持 2048 或 3072。');
     const pair=await crypto.subtle.generateKey({name:'RSA-OAEP',modulusLength:bits,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['encrypt','decrypt']);
     const pub=await crypto.subtle.exportKey('spki',pair.publicKey),privateKey=await crypto.subtle.exportKey('pkcs8',pair.privateKey);
     result.value=`${pem('PUBLIC KEY',pub)}\n\n${pem('PRIVATE KEY',privateKey)}`;break;
    }
    case 'ico': {
     const blob=await makeIco(box.querySelector('[data-k="image"]').files[0]);
     const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='favicon.ico';a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
     result.value='favicon.ico 已下载：包含 16、32、48、64、128、256 像素 PNG 帧。';break;
    }
    case 'passphrase': {
     const count=Number(value('count'));if(!Number.isInteger(count)||count<4||count>12) fail('词语数量须为 4–12。');
     result.value=Array.from({length:count},()=>words[randomIndex(words.length)]).join('-');break;
    }
    case 'weak-check': result.value=checkPassword(value('password'));break;
    case 'svg-check': result.value=inspectSvg(value('svg'));break;
   }
   status.textContent='已在本机生成结果。';
  } catch(error) { result.value='';status.textContent=error.message||String(error);status.style.color='#b42318'; }
 };
 return()=>box.remove();
};
})();
