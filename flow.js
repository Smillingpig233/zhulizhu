/* A file stays in this tab. Only read a generated blob after a user picks a next step. */
(() => {
  'use strict';
  const destinations = {
    image: [['docimgcrop','裁剪'], ['resize','改尺寸'], ['imgformat','转格式'], ['compress','压缩'], ['imgpdf','转 PDF']],
    pdf: [['pdfpages','提取页面'], ['docpdfrotate','旋转'], ['pdf','合并'], ['pdfimg','转图片'], ['office-pdf-word','转 Word']],
    docx: [['office-word-pdf','转 PDF'], ['office-word-excel','转 Excel']],
    xlsx: [['office-xlsx-pdf','转 PDF'], ['office-excel-word','转 Word']],
    audio: [['medtrim','裁剪音频'], ['medformat','转换格式'], ['medmerge','拼接音频']]
  };
  function kind(name) {
    const ext = name.toLowerCase().split('.').pop();
    if (['png','jpg','jpeg','webp'].includes(ext)) return 'image';
    if (['wav','mp3','opus'].includes(ext)) return 'audio';
    return ['xlsx','docx','pdf'].includes(ext) ? ext : '';
  }
  function accepts(input, file) {
    return !input.accept || input.accept.toLowerCase().split(',').some(item => {
      const token = item.trim();
      if (token.startsWith('.')) return file.name.toLowerCase().endsWith(token);
      if (token.endsWith('/*')) return file.type.startsWith(token.slice(0,-1));
      return file.type ? file.type === token : ({
        'image/jpeg':/\.jpe?g$/i, 'image/png':/\.png$/i, 'image/webp':/\.webp$/i
      })[token]?.test(file.name);
    });
  }
  function transfer(input, files) {
    if (!input || input.disabled) throw Error('正在处理，请稍后再试。');
    if (!input.multiple && files.length > 1) throw Error('此处每次只接受一个文件。');
    if (!files.every(file => accepts(input, file))) throw Error('文件格式不匹配，请按下方要求选择。');
    const payload = new DataTransfer();
    for (const file of files) payload.items.add(file);
    input.files = payload.files;
    input.dispatchEvent(new Event('change', {bubbles:true}));
  }

  let cleanup, recoveryUrl;
  function detach() {
    cleanup?.();
    cleanup = null;
    if (recoveryUrl) URL.revokeObjectURL(recoveryUrl);
    recoveryUrl = null;
  }
  function attach(id, work, open, available = () => true) {
    detach();
    const inputs = [...work.querySelectorAll('input[type=file]')];
    if (!inputs.length || typeof DataTransfer !== 'function') return;
    const abort = new AbortController();
    const {signal} = abort;
    const hint = document.createElement('div');
    hint.className = 'flowHint';
    hint.setAttribute('role','status');
    const original = inputs.length > 1 ? '将文件拖到对应的选择框，或点选文件。' : '可拖入文件，也可按 Ctrl / ⌘ + V 粘贴文件。';
    hint.textContent = original;
    work.prepend(hint);
    const show = (text, error = false) => {
      hint.textContent = text;
      hint.classList.toggle('problem',error);
    };
    const dropTarget = el => inputs.find(input => el === input || input.closest('label')?.contains(el)) ||
      (inputs.length === 1 ? inputs[0] : null);
    function receive(input, list) {
      if (!list?.length) return;
      if (!input) { show('请把文件拖到要替换的选择框。',true); return; }
      try { transfer(input,[...list]); }
      catch (error) { show(error.message,true); }
    }
    work.addEventListener('change', event => {
      if (inputs.includes(event.target)) show(original);
    }, {signal});
    work.addEventListener('dragover', event => {
      if (!event.dataTransfer?.types.includes('Files')) return;
      event.preventDefault();
      work.classList.add('dropReady');
    }, {signal});
    work.addEventListener('dragleave', event => {
      if (!work.contains(event.relatedTarget)) work.classList.remove('dropReady');
    }, {signal});
    work.addEventListener('drop', event => {
      work.classList.remove('dropReady');
      if (event.defaultPrevented || !event.dataTransfer?.files.length) return;
      event.preventDefault();
      receive(dropTarget(event.target), event.dataTransfer.files);
    }, {signal});
    document.addEventListener('paste', event => {
      if (event.defaultPrevented || !event.clipboardData?.files.length ||
          event.target.closest?.('textarea, [contenteditable=true], input:not([type=file])')) return;
      event.preventDefault();
      receive(dropTarget(event.target),event.clipboardData.files);
    }, {signal});

    const panel = document.createElement('section');
    panel.className = 'flowSteps';
    const message = document.createElement('span');
    message.setAttribute('role','status');
    let previous = [], busy = false;
    function render() {
      const links = [...work.querySelectorAll('a[download][href^="blob:"]')]
        .filter(a => kind(a.download) && !a.closest('[hidden]') && a.href !== recoveryUrl);
      if (links.length === previous.length && links.every((a,i) => a === previous[i].node &&
          a.href === previous[i].url && a.download === previous[i].name)) return;
      previous = links.map(node => ({node,url:node.href,name:node.download}));
      panel.remove();
      panel.replaceChildren();
      if (!links.length) return;
      const heading = document.createElement('strong');
      heading.textContent = '继续处理';
      panel.append(heading);
      const select = document.createElement('select');
      if (links.length > 1) {
        select.setAttribute('aria-label','选择要继续处理的文件');
        links.forEach((a,index) => select.add(new Option(a.download,String(index))));
        panel.append(select);
      }
      const actions = document.createElement('div');
      actions.className = 'tool-actions';
      const drawButtons = () => {
        actions.replaceChildren();
        const a = links[Number(select.value) || 0];
        for (const [next,label] of destinations[kind(a.download)]) {
          if (next === id || !available(next) || (next === 'imgpdf' && /\.webp$/i.test(a.download))) continue;
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = label + ' →';
          button.onclick = async () => {
            if (busy) return;
            busy = true;
            select.disabled = true;
            message.textContent = '正在读取本机结果…';
            try {
              const url = a.href;
              const blob = await (await fetch(url, {signal})).blob();
              if (signal.aborted) return;
              if (!work.contains(a) || a.href !== url || !blob.size) throw Error();
              const file = new File([blob],a.download,{type:blob.type});
              if (!open(next)) throw Error();
              const target = document.getElementById('work');
              try {
                transfer(target.querySelector('input[type=file]'),[file]);
                const notice = target.querySelector('.flowHint');
                if (notice) notice.textContent = '已带入上一步结果 · ' + file.name;
              } catch (error) {
                const notice = target.querySelector('.flowHint');
                if (notice) {
                  notice.textContent = '无法自动带入。可先保存上一步结果，再手动选择。';
                  const fallback = document.createElement('a');
                  const recovery = recoveryUrl = URL.createObjectURL(file);
                  fallback.href = recovery; fallback.download = file.name; fallback.textContent = '保存文件';
                  fallback.className = 'primary'; notice.append(fallback);
                  // The next detach releases this recovery URL.
                }
              }
            } catch {
              if (!signal.aborted) message.textContent = '无法带入结果，请下载后手动选择。';
            } finally { busy = false; select.disabled = false; }
          };
          actions.append(button);
        }
      };
      select.onchange = drawButtons;
      drawButtons();
      message.textContent = '直接带入所选结果。切换后将关闭当前工具，请先保存其他结果。';
      panel.append(actions,message);
      if (actions.childElementCount) work.append(panel);
    }
    const observer = new MutationObserver(render);
    observer.observe(work,{subtree:true,childList:true,attributes:true,attributeFilter:['href','hidden','download']});
    cleanup = () => { observer.disconnect(); abort.abort(); work.classList.remove('dropReady'); panel.remove(); hint.remove(); };
    render();
  }
  window.deskFlow = {attach,detach};
})();
