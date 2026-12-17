(() => {
  'use strict';
  const MAX = 20000;
  const catalog = [
    ['htmlmarkdown','HTML 转 Markdown','开发','▤','#608caa','转换常用安全 HTML 标签；拒绝脚本、样式及不支持的结构。'],
    ['jsontree','JSON 树形可视化','开发','⋔','#72956e','可展开查看 JSON 对象和数组，不执行输入。'],
    ['codecompress','CSS 压缩 / JS 边界空行处理','开发','⊟','#9a79a9','CSS 保守空白处理；JS 仅删除文件首尾空行。'],
    ['codeformat','HTML/CSS 格式化 / JS 边界空行处理','开发','≡','#ad835b','HTML 无文本节点结构及 CSS 格式化；JS 仅删除首尾空行。'],
    ['jsobfuscate','JS 字符串字面量混淆（有限模式）','开发','◇','#8a849f','仅支持单条 const name = "字符串"; 声明，字符串转等价 Unicode 转义；其他代码拒绝。']
  ];
  window.newDevFinalCatalog = catalog;
  const fail = message => { throw Error(message); };
  const check = value => { if (typeof value !== 'string' || !value.trim() || value.length > MAX) fail(`请输入 1–${MAX} 个字符。`); return value; };
  const entities = text => text.replace(/&(#(?:x[0-9a-f]+|[0-9]+)|amp|lt|gt|quot|apos|nbsp);/gi, (_, entity) => {
    const named = {amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '};
    if (entity[0] !== '#') return named[entity.toLowerCase()];
    const cp = entity[1].toLowerCase() === 'x' ? parseInt(entity.slice(2),16) : parseInt(entity.slice(1),10);
    return cp > 0 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff) ? String.fromCodePoint(cp) : '\ufffd';
  });
  const tags = new Set(['p','br','strong','b','em','i','code','pre','h1','h2','h3','h4','h5','h6','ul','ol','li','a','blockquote','hr']);
  const voidTags = new Set(['br','hr']);
  const tokenizeHtml = source => {
    if (/<!--[\s\S]*?-->|<!|<\?|\u0000/.test(source)) fail('仅支持无注释的常用 HTML 标签。');
    const pieces = source.match(/<[^>]*>|[^<]+/g) || [];
    if (pieces.join('') !== source) fail('HTML 标签不完整。');
    const stack = [];
    const tokens = [];
    for (const piece of pieces) {
      if (piece[0] !== '<') { tokens.push({type:'text',text:entities(piece)}); continue; }
      const match = /^<\s*(\/?)\s*([a-z][a-z0-9]*)\b([^<>]*)>$/i.exec(piece);
      if (!match) fail('HTML 标签格式无效。');
      const name = match[2].toLowerCase(), close = !!match[1], attrs = match[3];
      if (!tags.has(name)) fail(`不支持或不安全的 HTML 标签：${name}。`);
      if (close) { if (attrs.trim() || stack.pop() !== name) fail('HTML 标签未正确配对。'); }
      else {
        if (name === 'a') {
          const link = /^\s+href\s*=\s*(?:"([^"]*)"|'([^']*)')\s*$/i.exec(attrs);
          if (!link) fail('链接仅支持带引号的 href。');
          const href = entities(link[1] ?? link[2]);
          if (!/^(?:https?:\/\/|mailto:|\/|#)/i.test(href) || /[\s<>\[\]()]/.test(href)) fail('链接地址仅支持安全的 http(s)、mailto、站内路径和锚点。');
          tokens.push({type:'open',name,href}); stack.push(name); continue;
        }
        if (attrs.trim()) fail('不支持 HTML 属性。');
        if (!voidTags.has(name)) stack.push(name);
      }
      tokens.push({type:close?'close':voidTags.has(name)?'void':'open',name});
    }
    if (stack.length) fail('HTML 标签未正确配对。');
    return tokens;
  };
  const markdown = source => {
    const tokens = tokenizeHtml(check(source));
    let out = '', depth = 0, ordered = 0, code = false; const links=[]; const lists=[];
    for (const token of tokens) {
      if (token.type === 'text') { out += code ? token.text : token.text.replace(/([\\`*_{}\[\]<>])/g,'\\$1'); continue; }
      const {name,type} = token;
      if (type === 'void') { out += name === 'br' ? '  \n' : '\n\n---\n\n'; continue; }
      if (name === 'ul' || name === 'ol') { if (type === 'open') {out += '\n'; depth++; lists.push(name); if(name==='ol') ordered=0;} else {depth--; lists.pop(); out+='\n';} }
      else if (name === 'li') { if(type==='open') out += `${'  '.repeat(Math.max(0,depth-1))}${lists.at(-1)==='ol' ? `${++ordered}. ` : '- '}`; else out+='\n'; }
      else if (name === 'p' || name === 'blockquote') out += '\n\n' + (name==='blockquote' && type==='open' ? '> ' : '');
      else if (/^h[1-6]$/.test(name)) out += type==='open' ? `\n\n${'#'.repeat(Number(name[1]))} ` : '\n\n';
      else if (name==='pre') {out+=type==='open'?'\n\n```\n':'\n```\n\n'; code=type==='open';}
      else if(name==='code') {if(!code) out+='`';}
      else if(name==='strong'||name==='b') out+='**';
      else if(name==='em'||name==='i') out+='*';
      else if(name==='a') {if(type==='open'){links.push(token.href);out+='[';}else out+=`](${links.pop()})`;}
    }
    return out.replace(/\n{3,}/g,'\n\n').trim();
  };
  const htmlFormat = source => {
    const tokens=tokenizeHtml(check(source));
    if (tokens.some(t=>t.type==='text' && t.text.trim())) fail('HTML 格式化仅支持无文本节点的结构化标签；避免改动行内空白语义。');
    let depth=0;
    return tokens.filter(t=>t.type!=='text').map(t=>{
      if(t.type==='close') depth--;
      const row=`${'  '.repeat(depth)}<${t.type==='close'?'/':''}${t.name}${t.href ? ` href="${t.href.replace(/&/g,'&amp;').replace(/"/g,'&quot;')}"` : ''}>`;
      if(t.type==='open') depth++;
      return row;
    }).join('\n');
  };
  const cssTokens = source => {
    check(source);
    const parts=[]; let word='', state='normal', quote='', parens=0, depth=0, inValue=false;
    const push=()=>{if(word){parts.push({kind:'text',value:word}); word='';}};
    for(let i=0;i<source.length;i++){
      const c=source[i], next=source[i+1];
      if(state==='comment'){word+=c;if(c==='*'&&next==='/'){word+=next;state='normal'; i++;push();} continue;}
      if(state==='quote'){word+=c;if(c==='\\'){if(i+1>=source.length) fail('CSS 转义未结束。');word+=source[++i];}else if(c==='"'||c==="'"){if(c===quote) state='normal';}continue;}
      if(c==='"'||c==="'"){word+=c;state='quote';quote=c;continue;}
      if(c==='/'&&next==='*'){push();state='comment';word='/*';i++;continue;}
      if(c==='('){parens++;word+=c;continue;}
      if(c===')'){if(!parens)fail('CSS 括号未正确配对。');parens--;word+=c;continue;}
      if(parens){word+=c;continue;}
      if(/\s/.test(c)){push();parts.push({kind:'space',value:' '});continue;}
      if(/[{};]/.test(c)){push();parts.push({kind:'punct',value:c});if(c==='{'){depth++;inValue=false;}else if(c==='}'){depth=Math.max(0,depth-1);inValue=false;}else inValue=false;continue;}
      if(c===':' && depth>0 && !inValue){push();parts.push({kind:'punct',value:c});inValue=true;continue;}
      word+=c;
    }
    if(state!=='normal') fail('CSS 字符串或注释未结束。');
    if(parens) fail('CSS 括号未正确配对。');
    push();return parts;
  };
  // Retain whitespace around CSS values, selectors, combinators and custom properties.
  const cssCompact = source => cssTokens(source).map((p,i,all)=> p.kind==='space' && (i===0 || i===all.length-1 || all[i-1].kind==='space') ? '' : p.value).join('').trim();
  const cssFormat = source => {
    const parts=cssTokens(source);let depth=0,out='';
    for(const part of parts){const c=part.value;
      if(part.kind==='punct'&&c==='{'){out=out.trimEnd()+' {\n';depth++;out+='  '.repeat(depth);}
      else if(part.kind==='punct'&&c==='}'){depth=Math.max(0,depth-1);out=out.trimEnd()+'\n'+'  '.repeat(depth)+'}\n'+'  '.repeat(depth);}
      else if(part.kind==='punct'&&c===';'){out=out.trimEnd()+';\n'+'  '.repeat(depth);}
      else if(part.kind==='punct'&&c===':')out=out.trimEnd()+': ';
      else if(part.kind==='space') {if(!out.endsWith(' ') && !out.endsWith('\n')) out+=' ';}
      else out+=c;
    }
    return out.trim();
  };
  const jsLimited = source => check(source).replace(/^(?:[ \t]*\r?\n)+|(?:\r?\n[ \t]*)+$/g,'');
  const jsObfuscate = source => {
    const match=/^\s*const\s+([A-Za-z_$][\w$]*)\s*=\s*("(?:[^"\\\r\n]|\\(?:["\\/bfnrt]|u[0-9a-fA-F]{4}))*")\s*;\s*$/.exec(check(source));
    if(!match || /^(?:await|break|case|catch|class|const|continue|debugger|default|delete|do|else|export|extends|finally|for|function|if|import|in|instanceof|new|return|super|switch|this|throw|try|typeof|var|void|while|with|yield|enum|implements|interface|let|package|private|protected|public|static)$/.test(match[1])) fail('有限模式仅支持一条 const name = "JSON字符串"; 声明。');
    let value; try {value=JSON.parse(match[2]);} catch {fail('字符串转义无效。');}
    const escaped=Array.from(value).map(c=>[...c].map(ch=>'\\u'+ch.charCodeAt(0).toString(16).padStart(4,'0')).join('')).join('');
    return `const ${match[1]} = "${escaped}";`;
  };
  const makeTree = (value, parent, document, level=0, budget={count:0}) => {
    if(++budget.count>2000 || level>32) fail('JSON 节点超过 2000 个或嵌套超过 32 层。');
    if(value && typeof value==='object'){
      const details=document.createElement('details');details.open=level<2;
      const summary=document.createElement('summary');summary.textContent=Array.isArray(value)?`数组 [${value.length}]`:`对象 {${Object.keys(value).length}}`;
      details.appendChild(summary);parent.appendChild(details);
      for(const [key,item] of Object.entries(value)){
        const row=document.createElement('div');row.style.paddingLeft='1em';
        const label=document.createElement('span');label.textContent=`${key}: `;row.appendChild(label);details.appendChild(row);
        makeTree(item,row,document,level+1,budget);
      }
    } else {const span=document.createElement('span');span.textContent=JSON.stringify(value);parent.appendChild(span);}
  };
  window.newDevFinalTool = (id,root) => {
    if(!catalog.some(row=>row[0]===id)) return () => {};
    const doc=root.ownerDocument || document, panel=doc.createElement('div');panel.className='extra dev-final-tool';
    const title=doc.createElement('p');title.textContent=catalog.find(row=>row[0]===id)[5];panel.appendChild(title);
    const input=doc.createElement('textarea');input.rows=9;input.placeholder='在此输入内容（最多 20000 字符）';input.setAttribute('aria-label','输入代码或 JSON');panel.appendChild(input);
    let kind;
    if(id==='codecompress'||id==='codeformat'){
      kind=doc.createElement('select');kind.setAttribute('aria-label','代码语言');
      for(const type of id==='codeformat'?['HTML','CSS','JS']:['CSS','JS']){const option=doc.createElement('option');option.value=type;option.textContent=type;kind.appendChild(option);}
      panel.appendChild(kind);
    }
    const button=doc.createElement('button');button.type='button';button.textContent='处理';panel.appendChild(button);
    const output=doc.createElement('textarea');output.rows=9;output.readOnly=true;output.setAttribute('aria-label','处理结果');panel.appendChild(output);
    const tree=doc.createElement('div');tree.setAttribute('aria-label','JSON 树形结果');panel.appendChild(tree);
    const status=doc.createElement('output');status.setAttribute('aria-live','polite');panel.appendChild(status);
    button.addEventListener('click',()=>{output.value='';tree.replaceChildren();try{
      const source=check(input.value);
      if(id==='htmlmarkdown')output.value=markdown(source);
      else if(id==='jsontree')makeTree(JSON.parse(source),tree,doc);
      else if(id==='codecompress')output.value=kind.value==='CSS'?cssCompact(source):jsLimited(source);
      else if(id==='codeformat')output.value=kind.value==='HTML'?htmlFormat(source):kind.value==='CSS'?cssFormat(source):jsLimited(source);
      else output.value=jsObfuscate(source);
      status.textContent=id==='jsobfuscate'?'有限模式：仅将单条 const 声明的 JSON 字符串变为等价 Unicode 转义。':kind && kind.value==='JS'?'有限模式：仅去除文件首尾空行；不改动 JavaScript 内部内容。':'处理完成。';
    }catch(error){output.value='';tree.replaceChildren();status.textContent=error instanceof SyntaxError?'JSON 格式错误：'+error.message:error.message;}});
    input.addEventListener('input',()=>{output.value='';tree.replaceChildren();status.textContent='';});
    root.replaceChildren(panel);
    return ()=>panel.remove();
  };
  window.newDevFinalInternals=Object.freeze({markdown,htmlFormat,cssCompact,cssFormat,jsLimited,jsObfuscate,makeTree});
})();
