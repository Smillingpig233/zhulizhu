(() => {
  const groups = {长度:{米:1,厘米:0.01,千米:1000,英寸:0.0254,英尺:0.3048},重量:{千克:1,克:0.001,磅:0.45359237},温度:{摄氏度:1,华氏度:1},文件大小:{B:1,KiB:1024,MiB:1024**2,GiB:1024**3}};
  window.extraTool = (id,root) => {
    const panel = document.createElement('div'); panel.className='extra'; root.replaceChildren(panel);
    const get = selector => panel.querySelector(selector);
    if(id === 'lines') {
      panel.innerHTML='<div class="tool-editors"><label>原文 · 每行一项<textarea rows="8" placeholder="粘贴需要整理的文本"></textarea></label><label>去重结果<textarea rows="8" readonly placeholder="处理后的文本会显示在这里"></textarea></label></div><label><input type="checkbox" checked> 忽略每行首尾空格</label><div class="tool-actions"><button class="primary" type="button">逐行去重</button><button type="button" data-example>填入示例</button><button type="button" data-copy disabled>复制结果</button></div><output aria-live="polite"></output>';
      get('button').onclick=()=>{const [input,output]=panel.querySelectorAll('textarea'); const lines=input.value ? input.value.split(/\r?\n/):[]; const seen=new Set(); const kept=lines.filter(line=>{const key=get('input').checked?line.trim():line;if(seen.has(key))return false; seen.add(key);return true;});output.value=kept.join('\n');get('output').textContent=`保留 ${kept.length} 行，移除 ${lines.length-kept.length} 行。`;};
      const [input,result]=panel.querySelectorAll('textarea'), run=get('button'), copy=get('[data-copy]'), render=run.onclick;
      run.onclick=()=>{render();copy.disabled=!result.value;};
       input.oninput=get('input').onchange=()=>{result.value='';copy.disabled=true;get('output').textContent='输入或设置有更新，请重新去重。';};
      get('[data-example]').onclick=()=>{input.value='项目计划\n会议记录\n项目计划\n交付清单';run.onclick();};
       copy.onclick=async()=>{try{await navigator.clipboard.writeText(result.value);get('output').textContent='已复制结果。';}catch{result.focus();result.select();get('output').textContent='结果已选中，可使用系统的复制功能。';}};
    } else if(id === 'dates') {
      panel.innerHTML='<div class="tool-editors"><label>开始日期 <input type="date"></label><label>结束日期 <input type="date"></label></div><label><input type="checkbox"> 包含首尾两天</label><output aria-live="polite"></output><small>默认计算相隔天数；勾选后首尾两天都计入。</small>';
      const [start,end,include]=panel.querySelectorAll('input');const local=new Date();local.setMinutes(local.getMinutes()-local.getTimezoneOffset());start.value=end.value=local.toISOString().slice(0,10);
      const update=()=>{const delta=(end.valueAsNumber-start.valueAsNumber)/86400000;get('output').textContent=!Number.isFinite(delta)?'请补全两个日期。':delta<0?'结束日期须在开始日期当天或之后。':`共 ${delta+Number(include.checked)} 天`;};panel.oninput=update;update();
    } else {
      panel.innerHTML='<div class="tool-editors"><label>类别 <select id="kind"></select></label><label>数值 <input type="number" value="1" step="any"></label><label>原单位 <select id="from"></select></label><label>目标单位 <select id="to"></select></label></div><div class="tool-actions"><button type="button" data-swap>交换单位</button></div><output aria-live="polite"></output><small>文件大小采用二进制单位：1 KiB = 1024 B。</small>';
      const kind=get('#kind'),from=get('#from'),to=get('#to'),input=get('input');const opts=(select,keys)=>select.replaceChildren(...keys.map(k=>new Option(k,k)));opts(kind,Object.keys(groups));
      const update=()=>{const n=input.valueAsNumber;const units=groups[kind.value];let v=n*units[from.value]/units[to.value];if(kind.value==='温度' && from.value!==to.value)v=from.value==='摄氏度'?n*9/5+32:(n-32)*5/9;get('output').textContent=Number.isFinite(v)?`${Number(v.toPrecision(12))} ${to.value}`:'请输入有效数值。';};
      const refresh=()=>{const keys=Object.keys(groups[kind.value]);opts(from,keys);opts(to,keys);to.selectedIndex=1;update();};kind.onchange=refresh;from.onchange=to.onchange=input.oninput=update;refresh();
      get('[data-swap]').onclick=()=>{const previous=from.value;from.value=to.value;to.value=previous;update();};
    }
    return ()=>panel.remove();
  };
})();
