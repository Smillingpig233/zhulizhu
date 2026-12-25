(() => {
  'use strict';
  const base = new URL('.', document.currentScript?.src || document.baseURI);
  const cdn = 'https://cdn.jsdelivr.net/npm/';
  const readerPackage = 'pdfjs-dist@3.11.174/';
  const components = {
    writer: ['pdf-lib-1.17.1.min.js', 'pdf-lib@1.17.1/dist/pdf-lib.min.js', () => window.PDFLib?.PDFDocument && window.PDFLib],
    reader: ['pdf-3.11.174.min.js', readerPackage + 'build/pdf.min.js', () => window.pdfjsLib?.version === '3.11.174' && window.pdfjsLib],
    worker: ['pdf.worker-3.11.174.min.js', readerPackage + 'build/pdf.worker.min.js', () => window.pdfjsWorker?.WorkerMessageHandler]
  };
  const pending = new Map();
  function script(url, check) {
    return new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      const finish = ok => {
        clearTimeout(timer);
        tag.onload = tag.onerror = null;
        if (ok) resolve(ok);
        else { tag.remove(); reject(new Error('PDF 组件加载失败。请检查网络，或安装本地组件后重试。')); }
      };
      const timer = setTimeout(() => finish(false), 15000);
      tag.onload = () => finish(check());
      tag.onerror = () => finish(false);
      tag.referrerPolicy = 'no-referrer';
      tag.src = url;
      document.head.append(tag);
    });
  }
  function engine(key) {
    const [name, path, check] = components[key];
    if (check()) return Promise.resolve(check());
    if (!pending.has(key)) {
      pending.set(key, script(new URL('vendor/' + name, base), check)
        .catch(() => script(cdn + path, check)).finally(() => pending.delete(key)));
    }
    return pending.get(key);
  }
  function pageNumbers(input, count) {
    const selected = new Set();
    for (const term of input.split(/[,，、]/)) {
      const match = /^\s*(\d+)\s*(?:[-–]\s*(\d+))?\s*$/.exec(term);
      if (!match) throw new Error('页码格式有误，请按示例输入：1,3-5。');
      const first = Number(match[1]), last = Number(match[2] || match[1]);
      if (first < 1 || last > count || first > last) throw new Error(`页码须在 1 至 ${count} 之间，范围从小到大填写。`);
      for (let n = first; n <= last; n++) selected.add(n - 1);
    }
    return [...selected];
  }
  async function imageDocument(files, progress) {
    const { PDFDocument } = await engine('writer');
    const doc = await PDFDocument.create();
    for (const [i, file] of files.entries()) {
      progress(`正在添加第 ${i + 1}/${files.length} 张图片…`);
      const bytes = new Uint8Array(await file.arrayBuffer());
      let image;
      try {
        if (bytes[0] === 255 && bytes[1] === 216) image = await doc.embedJpg(bytes);
        else if (bytes[0] === 137 && bytes[1] === 80) image = await doc.embedPng(bytes);
        else throw new Error();
      } catch { throw new Error(`无法读取「${file.name}」，请选择有效的 JPG 或 PNG。`); }
      const ratio = Math.min(0.75, 14400 / Math.max(image.width, image.height));
      const { width, height } = image.scale(ratio);
      doc.addPage([width, height]).drawImage(image, { x: 0, y: 0, width, height });
    }
    return { blob: new Blob([await doc.save()], { type: 'application/pdf' }), name: '图片合集.pdf', message: `已生成 ${files.length} 页 PDF。` };
  }
  async function extractPages(file, stem, spec) {
    const { PDFDocument } = await engine('writer');
    let src;
    try { src = await PDFDocument.load(await file.arrayBuffer()); }
    catch { throw new Error('无法读取 PDF，请检查文件是否损坏或已加密。'); }
    const indices = pageNumbers(spec, src.getPageCount());
    const dst = await PDFDocument.create();
    for (const page of await dst.copyPages(src, indices)) dst.addPage(page);
    return { blob: new Blob([await dst.save()], { type: 'application/pdf' }), name: stem + '-选页.pdf', message: `已提取 ${indices.length} 页。` };
  }
  async function renderPage(doc, number, stem) {
    if (!Number.isInteger(number) || number < 1 || number > doc.numPages) throw new Error(`请输入 1 至 ${doc.numPages} 之间的整数页码。`);
    const page = await doc.getPage(number);
    const canvas = document.createElement('canvas');
    try {
      const normal = page.getViewport({ scale: 1 });
      const scale = Math.min(1.5, 8192 / Math.max(normal.width, normal.height), Math.sqrt(16000000 / (normal.width * normal.height)));
      const viewport = page.getViewport({ scale });
      canvas.width = Math.max(1, Math.ceil(viewport.width));
      canvas.height = Math.max(1, Math.ceil(viewport.height));
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('无法生成 PNG，请尝试其他页面。');
      return { blob, name: `${stem}-第${number}页.png`, message: `已生成第 ${number} 页 PNG（共 ${doc.numPages} 页）。` };
    } finally { canvas.width = canvas.height = 1; page.cleanup(); }
  }
  async function extractText(doc, stem, progress) {
    const pages = [], emptyPages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      progress(`正在提取文字：${i}/${doc.numPages} 页…`);
      const page = await doc.getPage(i);
      try {
        const { items } = await page.getTextContent();
        const text = items.filter(item => typeof item.str === 'string').map(item => item.str + (item.hasEOL ? '\n' : ' ')).join('').trim();
        pages.push(text);
        if (!text) emptyPages.push(i);
      } finally { page.cleanup(); }
    }
    if (!pages.some(Boolean)) throw new Error('未找到可提取的文字。扫描件或图片页需要 OCR。');
    const warning = emptyPages.length ? `第 ${emptyPages.join('、')} 页未提取到文字，可能是空白页或扫描件。请核对原件，必要时使用 OCR。` : '';
    return {
      blob: new Blob(['\uFEFF', pages.join('\n\n')], { type: 'text/plain;charset=utf-8' }),
      name: stem + '.txt',
      message: `已提取 ${pages.length - emptyPages.length}/${doc.numPages} 页的文字。${warning}`
    };
  }
  const size = bytes => bytes < 1024 ? `${bytes} B` : bytes < 1048576 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1048576).toFixed(1)} MB`;
  const actions = { imgpdf: '生成 PDF', pdfimg: '生成 PNG', pdftext: '提取文字', pdfpages: '提取选中页' };
  window.pdfTool = (id, root) => {
    if (!Object.hasOwn(actions, id)) throw new Error('未知 PDF 工具。');
    const images = id === 'imgpdf';
    const pickLabel = images ? '选择图片（可多选，按顺序分页）' : '选择 PDF 文件';
    root.innerHTML = `<div class="dropzone" data-zone>
        <label class="pdf-picker"><strong data-zone-title>${pickLabel}</strong><input data-file type="file" ${images ? 'accept="image/jpeg,image/png,.jpg,.jpeg,.png" multiple' : 'accept="application/pdf,.pdf"'}></label>
        <small data-zone-hint>也可以把文件拖到这里 · 文件仅在本机处理</small>
        <span data-picked hidden></span>
      </div>
      ${images ? '<ol data-list></ol>' : ''}
      ${id === 'pdfimg' ? '<label>导出第几页<input data-page type="number" value="1" min="1" step="1"></label>' : ''}
      ${id === 'pdfpages' ? '<label>提取页码（示例：1,3-5）<input data-pages value="1"></label><small>按输入顺序提取，重复页只保留一次。</small>' : ''}
      ${id === 'pdftext' ? '<small>提取可选中的文字，扫描件需另行 OCR。</small>' : ''}
      <button data-run class="primary" type="button" disabled>${actions[id]}</button><p data-status role="status"></p><div data-result></div>`;
    const get = key => root.querySelector(`[data-${key}]`);
    const file = get('file'), run = get('run'), status = get('status'), result = get('result');
    const zone = get('zone'), picked = get('picked'), zoneTitle = get('zone-title');
    const option = get('page') || get('pages');
    let url, activeTask, closed = false, files = [], busy = false;
    function clearResult() {
      result.replaceChildren();
      if (url) URL.revokeObjectURL(url);
      url = null;
    }
    function refresh() {
      clearResult();
      run.disabled = busy || !files.length;
      if (files.length) {
        zoneTitle.textContent = images ? `已选择 ${files.length} 张图片，点击可重新选择` : '已选择文件，点击可重新选择';
        picked.textContent = files.map(f => `${f.name}（${size(f.size)}）`).join('、');
        picked.hidden = false;
        status.textContent = '已就绪，可开始处理。';
      } else {
        zoneTitle.textContent = pickLabel;
        picked.hidden = true; picked.textContent = '';
        status.textContent = '请选择文件。';
      }
      if (images) get('list').replaceChildren(...files.map(f => {
        const li = document.createElement('li'); li.textContent = `${f.name}（${size(f.size)}）`; return li;
      }));
    }
    function acceptNewFiles(next) {
      files = [...next];
      file.value = '';            // 清空后仍可再次选择同一个文件
      refresh();
    }
    ['dragenter', 'dragover'].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.remove('over'); }));
    zone.addEventListener('drop', e => {
      if (closed || busy || !e.dataTransfer?.files?.length) return;
      if (!images && e.dataTransfer.files.length !== 1) {
        status.textContent = '此工具每次只处理一份 PDF，请拖入一个文件。';
        return;
      }
      acceptNewFiles(e.dataTransfer.files);
    });
    file.onchange = () => acceptNewFiles(file.files);
    if (option) option.oninput = refresh;
    refresh();
    const progress = message => {
      if (closed) throw new Error('已关闭。');
      status.textContent = message;
    };
    run.onclick = async () => {
      if (busy || run.disabled || closed) return;
      clearResult();
      const stem = files[0].name.replace(/\.pdf$/i, '') || '文档';
      busy = true; file.disabled = run.disabled = true; zone.classList.add('busy');
      if (option) option.disabled = true;
      try {
        progress('正在加载 PDF 组件…');
        let output;
        if (images) output = await imageDocument(files, progress);
        else if (id === 'pdfpages') output = await extractPages(files[0], stem, option.value);
        else {
          // A classic script installs the matching fake-worker handler without a cross-origin Worker URL on file://.
          const [reader] = await Promise.all([engine('reader'), engine('worker')]);
          const data = new Uint8Array(await files[0].arrayBuffer());
          progress('正在读取 PDF…');
          activeTask = reader.getDocument({ data, isEvalSupported: false, useSystemFonts: true,
            cMapUrl: cdn + readerPackage + 'cmaps/', cMapPacked: true,
            standardFontDataUrl: cdn + readerPackage + 'standard_fonts/' });
          const doc = await activeTask.promise;
          output = id === 'pdfimg' ? await renderPage(doc, option.valueAsNumber, stem) : await extractText(doc, stem, progress);
        }
        if (closed) return;
        url = URL.createObjectURL(output.blob);
        const link = document.createElement('a');
        link.href = url; link.download = output.name; link.rel = 'noopener';
        link.className = 'primary'; link.textContent = '下载 ' + output.name;
        const meta = document.createElement('small'); meta.textContent = `（${size(output.blob.size)}）`;
        result.append(link, meta);
        status.textContent = output.message;
      } catch (error) {
        if (!closed) status.textContent = ({ PasswordException: 'PDF 已加密，请先解锁。', InvalidPDFException: 'PDF 无效或已损坏。' })[error.name] || error.message || '处理失败，请重试。';
      } finally {
        const task = activeTask; activeTask = null;
        if (task) await task.destroy().catch(() => {});
        if (!closed) { busy = false; file.disabled = run.disabled = false; zone.classList.remove('busy'); if (option) option.disabled = false; }
      }
    };
    return () => {
      closed = true; clearResult(); files = [];
      const task = activeTask; activeTask = null;
      if (task) task.destroy().catch(() => {});
    };
  };
})();
