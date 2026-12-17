(() => {
  'use strict';
  window.devPackCatalog = [
    ['uuid','UUID 生成器','开发','◈','#d9e1ed','生成随机 UUID，可批量复制。'],
    ['sha256','SHA-256 摘要','开发','⌗','#d9e1ed','计算文本的 SHA-256 摘要。'],
    ['urlparts','网址解析','开发','↗','#e5e7d4','查看网址组成与查询参数。'],
    ['querybuild','查询参数构造','开发','≔','#e5e7d4','把逐行键值对组成网址查询串。'],
    ['jsonmin','JSON 压缩','开发','{ }','#dcddef','验证并压缩 JSON 文本。'],
    ['jsonpath','JSON 路径读取','开发','⌁','#dcddef','按路径查看 JSON 中的值。'],
    ['cssshadow','CSS 阴影生成','设计','▣','#e9d9d4','调节阴影参数并复制 CSS。'],
    ['cssgradient','CSS 渐变生成','设计','◒','#e9d9d4','挑选双色并复制渐变 CSS。']
  ];
  const copy = async (text, status) => {try{await navigator.clipboard.writeText(text);status.textContent='已复制。';}catch{status.textContent='自动复制不可用，请选中结果手动复制。';}};
  const compactJson = source => {
    JSON.parse(source);
    let quoted=false, escaped=false, result='';
    for (const c of source) {
      if (quoted) {
        result+=c;
        if (escaped) escaped=false;
        else if (c==='\\') escaped=true;
        else if (c==='"') quoted=false;
      } else if (c==='"') {quoted=true;result+=c;}
      else if (!/\s/.test(c)) result+=c;
    }
    return result;
  };
  const template = (body) => `<div class="extra dev-pack">${body}<output data-status aria-live="polite"></output></div>`;
  const outArea='<label>结果<textarea data-output rows="6" readonly></textarea></label><button type="button" data-copy>复制结果</button>';
  const row=(label,attr)=>`<label>${label}<input ${attr}></label>`;
  window.devPackTool = (id, root) => {
    let html='';
    if(id==='uuid') html=`${row('生成数量（1–50）','data-count type="number" min="1" max="50" step="1" value="5"')}<button type="button" class="primary" data-run>生成 UUID</button>${outArea}`;
    else if(id==='sha256') html=`<label>输入文本<textarea data-input rows="6"></textarea></label><button type="button" class="primary" data-run>计算摘要</button>${outArea}`;
    else if(id==='urlparts') html=`${row('输入完整网址','data-input type="url" placeholder="https://example.com/page?a=1"')}<button type="button" class="primary" data-run>解析网址</button>${outArea}`;
    else if(id==='querybuild') html=`<label>每行一个键和值，用 = 分隔<textarea data-input rows="6" placeholder="name=助理猪&#10;page=1"></textarea></label><button type="button" class="primary" data-run>生成查询串</button>${outArea}`;
    else if(id==='jsonmin') html=`<label>输入 JSON<textarea data-input rows="7"></textarea></label><button type="button" class="primary" data-run>压缩 JSON</button>${outArea}`;
    else if(id==='jsonpath') html=`<label>输入 JSON<textarea data-input rows="6" placeholder='{"user":{"name":"助理猪"}}'></textarea></label>${row('读取路径（点分隔，数组用数字索引）','data-path type="text" placeholder="user.name"')}<button type="button" class="primary" data-run>读取值</button>${outArea}`;
    else if(id==='cssshadow') html=`${row('水平偏移 px','data-x type="number" value="0" min="-100" max="100"')}${row('垂直偏移 px','data-y type="number" value="8" min="-100" max="100"')}${row('模糊 px','data-blur type="number" value="24" min="0" max="100"')}${row('颜色','data-color type="color" value="#263e32"')}<div data-preview class="css-preview">阴影预览</div>${outArea}`;
    else if(id==='cssgradient') html=`${row('起点颜色','data-start type="color" value="#f4b9a7"')}${row('终点颜色','data-end type="color" value="#d9e8cb"')}${row('方向（角度）','data-angle type="number" value="120" min="0" max="360"')}<div data-preview class="css-preview">渐变预览</div>${outArea}`;
    else throw Error('未知工具');
    root.innerHTML=template(html);
    const q=s=>root.querySelector(s), status=q('[data-status]'), output=q('[data-output]');
    const run=async()=>{try{
      let text='';
      if(id==='uuid') {const n=Number(q('[data-count]').value);if(!Number.isInteger(n)||n<1||n>50)throw Error('数量须为 1 至 50 的整数。');text=Array.from({length:n},()=>crypto.randomUUID()).join('\n');}
      else if(id==='sha256'){const value=q('[data-input]').value;if(!value)throw Error('请输入需要计算的文字。');if(!crypto.subtle)throw Error('浏览器不支持当前页面的 SHA-256 运算。');const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));text=[...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('');}
      else if(id==='urlparts'){const value=q('[data-input]').value.trim();if(!/^https?:\/\//i.test(value))throw Error('请输入以 http:// 或 https:// 开头的完整网址。');const url=new URL(value);text=`协议：${url.protocol}\n域名：${url.hostname}\n端口：${url.port||'默认'}\n路径：${url.pathname}\n查询参数：\n${[...url.searchParams].map(([k,v])=>`  ${k} = ${v}`).join('\n')||'  无'}\n片段：${url.hash||'无'}`;}
      else if(id==='querybuild'){const lines=q('[data-input]').value.split(/\r?\n/).filter(x=>x.trim());if(!lines.length)throw Error('请至少输入一行键值对。');const params=new URLSearchParams();for(const line of lines){const p=line.indexOf('=');if(p<1)throw Error(`格式错误：「${line}」，请输入 键=值。`);params.append(line.slice(0,p).trim(),line.slice(p+1));}text='?'+params.toString();}
      else if(id==='jsonmin'){text=compactJson(q('[data-input]').value);}
      else if(id==='jsonpath'){let value=JSON.parse(q('[data-input]').value);const path=q('[data-path]').value.trim();if(path){for(const key of path.split('.')){if(!key||value===null||typeof value!=='object'||!Object.prototype.hasOwnProperty.call(value,key))throw Error(`路径不存在：${path}`);value=value[key];}}text=typeof value==='string'?value:JSON.stringify(value,null,2);}
      else if(id==='cssshadow'){const x=Number(q('[data-x]').value),y=Number(q('[data-y]').value),blur=Number(q('[data-blur]').value);if([x,y,blur].some(n=>!Number.isFinite(n))||blur<0)throw Error('请填写有效的阴影数值。');text=`box-shadow: ${x}px ${y}px ${blur}px ${q('[data-color]').value}55;`;q('[data-preview]').style.boxShadow=`${x}px ${y}px ${blur}px ${q('[data-color]').value}55`;}
      else if(id==='cssgradient'){const angle=Number(q('[data-angle]').value);if(!Number.isFinite(angle)||angle<0||angle>360)throw Error('请输入 0–360 度之间的角度。');text=`background: linear-gradient(${angle}deg, ${q('[data-start]').value}, ${q('[data-end]').value});`;q('[data-preview]').style.background=`linear-gradient(${angle}deg, ${q('[data-start]').value}, ${q('[data-end]').value})`;}
      output.value=text;status.textContent='已生成结果。';
    }catch(error){output.value='';status.textContent=error.message||'处理失败，请检查输入。';}};
    q('[data-run]')?.addEventListener('click',run);
    if(id==='cssshadow'||id==='cssgradient'){for(const input of root.querySelectorAll('input'))input.addEventListener('input',run);run();}
    else for(const input of root.querySelectorAll('input,textarea')) input.addEventListener('input',()=>{output.value='';status.textContent='内容已更新，请重新生成。';});
    q('[data-copy]').onclick=()=>{if(!output.value){status.textContent='请先生成结果。';return;}copy(output.value,status);};
    return()=>root.replaceChildren();
  };
})();
