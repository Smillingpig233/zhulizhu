(() => {
  'use strict';
  const pdfCDN = 'vendor/pdf-lib-1.17.1.min.js';
  let loading;
  function pdfEngine() {
    if (window.PDFLib) return Promise.resolve(window.PDFLib);
    if (!loading) loading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const fail = () => {
        clearTimeout(timer); script.remove(); loading = null;
        reject(new Error('PDF 组件未加载，请确认 vendor 文件夹与网页放在同一目录后重试。'));
      };
      const timer = setTimeout(fail, 20000);
      script.src = pdfCDN;
      script.onerror = fail;
      script.onload = () => {
        if (!window.PDFLib) return fail();
        clearTimeout(timer); resolve(window.PDFLib);
      };
      document.head.append(script);
    });
    return loading;
  }
  const size = bytes => bytes < 1024 ? `${bytes} B` : bytes < 1048576 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1048576).toFixed(1)} MB`;
  window.fileTool = (id, root) => {
    const pdf = id === 'pdf', resize = id === 'resize';
    root.innerHTML = `${pdf
      ? `<div class="dropzone" data-zone><label class="pdf-picker"><strong data-zone-title>添加 PDF 文件（可多选）</strong><input data-file type="file" accept=".pdf,application/pdf" multiple></label><small data-zone-hint>也可以把文件拖到这里 · 文件仅在本机处理</small></div>`
      : `<label>选择图片（JPEG、PNG、WebP）<input data-file type="file" accept="image/jpeg,image/png,image/webp"></label>`}
      ${pdf ? '<ol data-list></ol><small>添加至少两份 PDF → 用“上移／下移”排好顺序 → 合并并下载。文件不会上传；加密 PDF 请先依法解锁。</small>' : `
      ${resize ? '<label>宽度（像素）<input data-width type="number" min="1" max="16384" step="1"></label><label>高度（像素）<input data-height type="number" min="1" max="16384" step="1"></label><label><input data-lock type="checkbox" checked style="width:auto"> 锁定原图比例</label><small>导出为 PNG，可保留透明背景。</small>' : '<label>JPEG 画质 <output data-value>75%</output><input data-quality type="range" min="1" max="100" value="75"></label><small>较低画质通常会减小文件。透明区域将填充为白色。</small>'}
      <img data-preview hidden alt="图片预览" style="max-width:100%;max-height:180px;object-fit:contain;margin:auto">`}
      <button type="button" class="primary" data-run disabled>${pdf ? '合并 PDF' : resize ? '生成新尺寸图片' : '压缩图片'}</button>
      <p data-status role="status"></p><div data-result></div>`;
    const get = name => root.querySelector(`[data-${name}]`);
    const file = get('file'), run = get('run'), status = get('status'), result = get('result');
    const preview = get('preview'), width = get('width'), height = get('height'), lock = get('lock'), quality = get('quality');
    let queue = [], original, picture, sourceURL, outputURL, revision = 0, busy = false, closed = false;
    function clearOutput() {
      revision++;
      if (outputURL) URL.revokeObjectURL(outputURL);
      outputURL = null; result.replaceChildren();
      if (picture) preview.src = sourceURL;
    }
    function releaseSource() {
      if (sourceURL) URL.revokeObjectURL(sourceURL);
      sourceURL = null; picture = null;
    }
    function publish(blob, name) {
      outputURL = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = outputURL; a.download = name; a.className = 'primary'; a.rel = 'noopener';
      a.textContent = pdf ? '下载合并后的 PDF' : '下载图片';
      const meta = document.createElement('small'); meta.textContent = `（${size(blob.size)}）`;
      result.replaceChildren(a, meta);
      if (preview) preview.src = outputURL;
    }
    function drawQueue() {
      const list = get('list'); list.replaceChildren();
      queue.forEach((item, index) => {
        const row = document.createElement('li');
        row.style.overflowWrap = 'anywhere'; row.append(`${item.name}（${size(item.size)}） `);
        for (const [text, delta] of [['上移', -1], ['下移', 1], ['移除', 0]]) {
          const button = document.createElement('button');
          button.type = 'button'; button.textContent = text; button.setAttribute('aria-label', `${text}第 ${index + 1} 项 ${item.name}`);
          const next = index + delta;
          button.disabled = busy || next < 0 || next >= queue.length;
          button.onclick = () => {
            clearOutput();
            if (delta) [queue[index], queue[next]] = [queue[next], queue[index]];
            else queue.splice(index, 1);
            drawQueue();
          };
          row.append(button);
        }
        list.append(row);
      });
      run.disabled = busy || queue.length < 2;
      const zoneTitle = get('zone-title');
      if (zoneTitle) zoneTitle.textContent = queue.length ? `已添加 ${queue.length} 份 PDF，点击继续添加` : '点击添加 PDF 文件（可多选）';
      if (!busy) status.textContent = queue.length < 2 ? '请至少添加两份 PDF。' : `已添加 ${queue.length} 份 PDF。`;
    }
    if (pdf) {
      const zone = get('zone');
      ['dragenter', 'dragover'].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.add('over'); }));
      ['dragleave', 'drop'].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.remove('over'); }));
      zone.addEventListener('drop', e => {
        if (busy || closed || !e.dataTransfer?.files?.length) return;
        const dt = new DataTransfer();
        for (const f of e.dataTransfer.files) dt.items.add(f);
        file.files = dt.files;
        file.onchange();
      });
      drawQueue();
      file.onchange = () => { clearOutput(); queue.push(...file.files); file.value = ''; drawQueue(); };
    } else {
      status.textContent = '请选择一张图片。';
      file.onchange = () => {
        clearOutput(); releaseSource(); preview.hidden = true; preview.removeAttribute('src');
        run.disabled = true; original = file.files[0];
        if (!original) { status.textContent = '请选择一张图片。'; return; }
        status.textContent = '正在读取图片…';
        const img = new Image();
        const url = sourceURL = URL.createObjectURL(original);
        img.onload = () => {
          if (closed || url !== sourceURL) return;
          picture = img; preview.src = url; preview.hidden = false; run.disabled = false;
          if (resize) { width.value = img.naturalWidth; height.value = img.naturalHeight; }
          status.textContent = `原图 ${img.naturalWidth} × ${img.naturalHeight} 像素，${size(original.size)}。`;
        };
        img.onerror = () => { if (url === sourceURL) { releaseSource(); status.textContent = '无法读取图片，请选择有效的 JPEG、PNG 或 WebP 文件。'; } };
        img.src = url;
      };
      const change = from => {
        clearOutput();
        if (quality) get('value').textContent = `${quality.value}%`;
        if (!picture) return;
        if (resize && lock.checked && from.valueAsNumber > 0) {
          const ratio = picture.naturalWidth / picture.naturalHeight;
          if (from === width) height.value = Math.max(1, Math.round(width.valueAsNumber / ratio));
          else width.value = Math.max(1, Math.round(height.valueAsNumber * ratio));
        }
        status.textContent = '设置已更新，可生成图片。';
      };
      if (resize) { width.oninput = () => change(width); height.oninput = () => change(height); lock.onchange = () => change(width); }
      else quality.oninput = () => change(quality);
    }
    run.onclick = async () => {
      if (busy || run.disabled) return;
      clearOutput(); const token = revision;
      busy = true; run.disabled = true; file.disabled = true;
      const zone = get('zone'); if (zone) zone.classList.add('busy');
      for (const el of [width, height, lock, quality]) if (el) el.disabled = true;
      let message;
      try {
        if (pdf) {
          drawQueue(); status.textContent = window.PDFLib ? '正在准备合并…' : '正在加载本地 PDF 组件…';
          const { PDFDocument } = await pdfEngine();
          if (closed) return;
          const merged = await PDFDocument.create();
          for (const [i, item] of queue.entries()) {
            if (closed) return;
            status.textContent = `正在读取第 ${i + 1} 份：${item.name}`;
            try {
              const doc = await PDFDocument.load(await item.arrayBuffer());
              const pages = await merged.copyPages(doc, doc.getPageIndices());
              for (const page of pages) merged.addPage(page);
            } catch { throw new Error(`无法合并「${item.name}」，请检查文件是否损坏或已加密。`); }
          }
          const blob = new Blob([await merged.save()], { type: 'application/pdf' });
          if (closed) return;
          publish(blob, '合并文档.pdf'); message = `已合并 ${queue.length} 份文件，共 ${merged.getPageCount()} 页，${size(blob.size)}。`;
        } else {
          const w = resize ? width.valueAsNumber : picture.naturalWidth, h = resize ? height.valueAsNumber : picture.naturalHeight;
          if (![w, h].every(n => Number.isInteger(n) && n >= 1 && n <= 16384) || w * h > 40000000) throw new Error('宽高须为 1 至 16384 的整数，且总像素不能超过 4000 万。');
          status.textContent = '正在生成图片…';
          const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) throw new Error('浏览器无法创建画布，请减小尺寸后重试。');
          if (!resize) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); }
          ctx.imageSmoothingQuality = 'high'; ctx.drawImage(picture, 0, 0, w, h);
          const blob = await new Promise(resolve => canvas.toBlob(resolve, resize ? 'image/png' : 'image/jpeg', quality ? Number(quality.value) / 100 : undefined));
          canvas.width = canvas.height = 1;
          if (closed || token !== revision) return;
          if (!blob) throw new Error('图片导出失败，请尝试较小的图片。');
          const base = original.name.replace(/\.[^.]+$/, '') || '图片';
          publish(blob, resize ? `${base}-${w}x${h}.png` : `${base}-压缩.jpg`);
          const delta = Math.round((1 - blob.size / original.size) * 100);
          message = resize ? `已生成 ${w} × ${h} 像素的 PNG，${size(blob.size)}。` : `原图 ${size(original.size)}，JPEG ${size(blob.size)}。${delta > 0 ? `节省 ${delta}%。` : '体积未明显减小，可调低画质再试。'}`;
        }
      } catch (err) { message = err.message || '处理失败，请更换文件后重试。'; }
      finally {
        busy = false;
        if (!closed) {
          file.disabled = false; run.disabled = pdf ? queue.length < 2 : !picture;
          const zone = get('zone'); if (zone) zone.classList.remove('busy');
          for (const el of [width, height, lock, quality]) if (el) el.disabled = false;
          if (pdf) drawQueue();
          if (message) status.textContent = message;
        }
      }
    };
    return () => { closed = true; clearOutput(); releaseSource(); queue = []; };
  };
})();
