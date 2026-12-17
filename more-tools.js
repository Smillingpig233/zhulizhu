(() => {
  'use strict';
  const inputs = (root, selector) => root.querySelector(selector);
  const copy = async (value, status) => {
    try { await navigator.clipboard.writeText(value); status.textContent = '已复制结果。'; }
    catch { status.textContent = '自动复制不可用，请选中结果手动复制。'; }
  };
  const hexToRgb = hex => {
    const text = hex.trim().replace(/^#/, '');
    if (!/^(?:[\da-f]{3}|[\da-f]{6})$/i.test(text)) return null;
    const full = text.length === 3 ? [...text].map(c => c + c).join('') : text;
    return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16));
  };
  window.moreTool = (id, root) => {
    const panel = document.createElement('div'); panel.className = 'extra more-tool'; root.replaceChildren(panel);
    const get = selector => inputs(panel, selector);
    if (id === 'sortlines') {
      panel.innerHTML = '<label>输入文本（每行一项）<textarea data-input rows="7" placeholder="每行输入一项"></textarea></label><label>排序方式<select data-order><option value="asc">中文、字母或数字升序</option><option value="desc">中文、字母或数字降序</option><option value="length">按文字长度升序</option><option value="original">反转行顺序</option></select></label><label><input data-ignore type="checkbox"> 忽略空行</label><div class="more-actions"><button type="button" class="primary" data-run>整理行顺序</button><button type="button" data-copy>复制结果</button></div><label>结果<textarea data-output rows="7" readonly></textarea></label><output data-status aria-live="polite"></output>';
      const input=get('[data-input]'), output=get('[data-output]'), status=get('[data-status]');
      get('[data-run]').onclick=()=>{
        if (!input.value) { output.value=''; status.textContent='请先输入文本。'; return; }
        const collator = new Intl.Collator('zh-CN',{numeric:true,sensitivity:'base'});
        const lines = input.value.split(/\r?\n/).map((text,index)=>({text,index}));
        const items = get('[data-ignore]').checked ? lines.filter(item=>item.text.trim()) : lines;
        const order = get('[data-order]').value;
        if (order === 'original') items.reverse();
        else items.sort((a,b) => (order === 'length' ? [...a.text].length - [...b.text].length : (order === 'desc' ? -1 : 1) * collator.compare(a.text,b.text)) || a.index - b.index);
        output.value=items.map(item=>item.text).join('\n');status.textContent=`已整理 ${items.length} 行。`;
      };
      const invalidate=()=>{output.value=''; status.textContent='设置或内容已更改，请重新整理。';};
      input.oninput=invalidate; get('[data-order]').onchange=invalidate; get('[data-ignore]').onchange=invalidate;
      get('[data-copy]').onclick=()=>{if (!output.value) {status.textContent='请先整理文本，再复制结果。';return;}copy(output.value,status);};
    } else if (id === 'replace') {
      panel.innerHTML = '<div class="tool-editors"><label>原文<textarea data-input rows="7" placeholder="输入需要替换的文本"></textarea></label><label>结果<textarea data-output rows="7" readonly placeholder="处理后的文本会显示在这里"></textarea></label></div><div class="tool-editors"><label>查找内容<input data-find type="text" placeholder="输入要查找的文字"></label><label>替换为<input data-with type="text" placeholder="留空代表删除匹配文字"></label></div><label><input data-case type="checkbox"> 区分大小写</label><div class="more-actions"><button type="button" class="primary" data-run>全部替换</button><button type="button" data-example>填入示例</button><button type="button" data-copy>复制结果</button></div><output data-status aria-live="polite"></output>';
      const input=get('[data-input]'), output=get('[data-output]'), status=get('[data-status]');
      get('[data-run]').onclick=()=>{
        const needle=get('[data-find]').value;
        if (!needle) { status.textContent='请填写查找内容。'; output.value=''; return; }
        const pattern=new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),get('[data-case]').checked?'g':'gi');
        let count=0;
        output.value=input.value.replace(pattern,()=>{count++;return get('[data-with]').value;});
        status.textContent=`已替换 ${count} 处。`;
      };
      const invalidate=()=>{output.value='';status.textContent='设置或内容已更改，请重新替换。';};
      for (const el of panel.querySelectorAll('textarea:not([readonly]),input')) { el.oninput=invalidate; el.onchange=invalidate; }
      get('[data-example]').onclick=()=>{input.value='项目甲：待确认\n项目乙：待确认';get('[data-find]').value='待确认';get('[data-with]').value='已确认';get('[data-run]').onclick();};
      get('[data-copy]').onclick=()=>{if (!output.value) {status.textContent='请先替换文本，再复制结果。';return;}copy(output.value,status);};
    } else if (id === 'colors') {
      panel.innerHTML='<label>选择颜色<input type="color" data-color value="#f3a4a8"></label><label>输入 HEX 颜色<input type="text" data-hex value="#f3a4a8" placeholder="#RRGGBB"></label><div data-swatch class="color-swatch"></div><output data-status aria-live="polite"></output><button type="button" class="primary" data-copy>复制 HEX</button>';
      const color=get('[data-color]'), hex=get('[data-hex]'), swatch=get('[data-swatch]'), status=get('[data-status]');
      const update = value => {
        const rgb=hexToRgb(value);
        if (!rgb) { status.textContent='请输入三位或六位 HEX 颜色，例如 #f3a4a8。';swatch.hidden=true;return; }
        const normalized='#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join('');
        color.value=normalized;swatch.style.background=normalized;swatch.hidden=false;
        status.textContent=`HEX ${normalized.toUpperCase()} · RGB ${rgb.join(', ')}`;
      };
      color.oninput=()=>{hex.value=color.value;update(hex.value);};
      hex.oninput=()=>update(hex.value);
      get('[data-copy]').onclick=()=>{if (!hexToRgb(hex.value)) return;copy(color.value.toUpperCase(),status);};
      update(hex.value);
    }
    return ()=>panel.remove();
  };
})();
