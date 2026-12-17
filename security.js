(() => {
  'use strict';
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*_-+=';
  const randomChar = chars => {
    const limit = Math.floor(256 / chars.length) * chars.length;
    const buffer = new Uint8Array(16);
    while (true) {
      crypto.getRandomValues(buffer);
      for (const value of buffer) if (value < limit) return chars[value % chars.length];
    }
  };
  const utf8ToBase64 = text => { const bytes = new TextEncoder().encode(text); let binary=''; for (const b of bytes) binary += String.fromCharCode(b); return btoa(binary); };
  const base64ToUtf8 = value => { const binary = atob(value.replace(/\s/g,'')); const bytes = Uint8Array.from(binary, c => c.charCodeAt(0)); return new TextDecoder().decode(bytes); };
  const urlEncode = value => encodeURIComponent(value);
  const urlDecode = value => decodeURIComponent(value);
  window.securityTool = (id, root) => {
    root.innerHTML = id === 'password' ? `<div class="extra security-tool"><label>密码长度 <output data-len>16</output><input data-length type="range" min="8" max="64" value="16"></label><label><input data-symbols type="checkbox" checked> 使用符号</label><div class="password-output" data-password aria-live="polite"></div><button type="button" class="primary" data-copy>复制密码</button><button type="button" data-new>重新生成</button><output data-status></output></div>` : `<div class="extra security-tool"><label>输入内容<textarea data-input rows="7" placeholder="输入要处理的内容"></textarea></label><div class="security-actions"><button type="button" class="primary" data-encode>${id === 'base64' ? '编码为 Base64' : '编码 URL'}</button><button type="button" data-decode>${id === 'base64' ? '解码 Base64' : '解码 URL'}</button></div><label>处理结果<textarea data-output rows="7" readonly></textarea></label><output data-status aria-live="polite"></output></div>`;
    const q = s => root.querySelector(s);
    if (id === 'password') {
      const len=q('[data-length]'), out=q('[data-password]'), status=q('[data-status]'), symbols=q('[data-symbols]');
      const generate=()=>{ let chars=symbols.checked?alphabet:alphabet.replace(/[!@#$%^&*_+=-]/g,''); out.textContent=Array.from({length:Number(len.value)},()=>randomChar(chars)).join(''); q('[data-len]').textContent=len.value; status.textContent='密码只在当前页面生成。'; };
      len.oninput=generate; symbols.onchange=generate; q('[data-new]').onclick=generate; q('[data-copy]').onclick=async()=>{try{await navigator.clipboard.writeText(out.textContent);status.textContent='密码已复制。';}catch{status.textContent='复制失败，请手动选中密码。';}}; generate();
    } else {
      const input=q('[data-input]'), output=q('[data-output]'), status=q('[data-status]');
      const run=(mode)=>{try{output.value=id==='base64'?(mode==='encode'?utf8ToBase64(input.value):base64ToUtf8(input.value)):(mode==='encode'?urlEncode(input.value):urlDecode(input.value));status.textContent='处理完成。';}catch{output.value='';status.textContent='输入格式无法解码，请检查内容。';}};
      q('[data-encode]').onclick=()=>run('encode'); q('[data-decode]').onclick=()=>run('decode');
    }
    return ()=>root.replaceChildren();
  };
})();
