(() => {
  'use strict';
  const catalog = [
    ['docpdfrotate','PDF 页面旋转','PDF','↻','#dfd8ee','将选中 PDF 页面顺时针旋转 90°、180° 或 270°。'],
    ['docpdfdelete','PDF 删除页面','PDF','✕','#e9d5d5','删除指定页面并保存剩余页面。'],
    ['docpdfreverse','PDF 页序倒转','PDF','⇅','#d8e6e4','将 PDF 所有页面按相反顺序排列。'],
    ['docpdfsplit','PDF 拆分单页','PDF','▤','#dbe3ef','将每一页分别导出为独立 PDF，最多 20 页。'],
    ['docpdfblank','PDF 插入空白页','PDF','⊕','#e8dfd0','在指定页前插入同尺寸空白页。'],
    ['docpdfinfo','PDF 文档信息','PDF','ⓘ','#d9e6ed','查看页数、标题、作者和文件大小。'],
    ['docpdfsizes','PDF 页面尺寸','PDF','▣','#e4ded5','列出每页宽高、旋转角度和尺寸（毫米）。'],
    ['docpdfnumber','PDF 添加页码','PDF','№','#e4ddeb','为每页底部添加阿拉伯数字页码。'],
    ['docimgcrop','图片裁剪','图片','⌗','#d8e5d7','拖动框选或按像素精确裁剪，导出 PNG。'],
    ['docimginvert','图片色彩反转','图片','◐','#ddd9ec','反转颜色并保留透明通道。'],
    ['docimgcontrast','图片对比度','图片','◒','#e8dfd0','调节图像对比度并导出 PNG。'],
    ['docimgsaturate','图片饱和度','图片','◉','#e8d6dd','调节颜色饱和度并导出 PNG。'],
    ['docimgborder','图片添加边框','图片','▣','#d7e2e9','在图片四周添加指定颜色和宽度的边框。'],
    ['docimgmirror','图片镜像对称','图片','◀▶','#dfd9eb','从左半边或右半边复制成水平对称图像。'],
    ['docimgcompress','图片 JPEG 质量调整','图片','⇣','#dce8d9','调节 JPEG 导出质量，实际大小取决于原图。']
  ];
  window.documentPackCatalog = catalog;
  const ids = new Set(catalog.map(row => row[0]));
  const pdfIds = new Set(catalog.slice(0, 8).map(row => row[0]));
  const scriptBase = new URL('.', document.currentScript?.src || document.baseURI);
  let loading;
  const pdfEngine = () => {
    if (window.PDFLib?.PDFDocument) return Promise.resolve(window.PDFLib);
    if (!loading) loading = new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      const timer = setTimeout(() => { tag.remove(); reject(Error('本地 PDF 组件加载超时。')); }, 15000);
      tag.onload = () => { clearTimeout(timer); window.PDFLib?.PDFDocument ? resolve(window.PDFLib) : reject(Error('PDF 组件不可用。')); };
      tag.onerror = () => { clearTimeout(timer); tag.remove(); reject(Error('无法加载本地 PDF 组件。')); };
      tag.src = new URL('vendor/pdf-lib-1.17.1.min.js', scriptBase).href;
      document.head.append(tag);
    }).catch(e => { loading = null; throw e; });
    return loading;
  };
  const fields = {
    docpdfrotate: '<label>页面（例如 1,3-5；留空表示全部）<input data-pages placeholder="留空旋转全部页面"></label><label>顺时针角度<select data-angle><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select></label>',
    docpdfdelete: '<label>删除页面（例如 1,3-5）<input data-pages value="1"></label>',
    docpdfblank: '<label>在第几页之前插入（末尾请填总页数 + 1）<input data-at type="number" min="1" step="1" value="1"></label>',
    docpdfnumber: '<label>起始页码（阿拉伯数字）<input data-start type="number" min="1" max="999999" step="1" value="1"></label><small>使用 PDF 标准字体；只添加数字，避免中文字体缺失。</small>',
    docpdfsplit: '<small>最多处理 20 页；每一页生成独立的下载链接。</small>',
    docimgcrop: `<div class="crop-editor" data-crop hidden>
      <div class="crop-heading"><span data-original-size></span><button type="button" data-reset>恢复整图</button></div>
      <div class="crop-frame"><div class="crop-stage" data-stage>
        <img data-source alt="原图预览" draggable="false">
        <div class="crop-selection" data-selection aria-hidden="true"></div>
      </div></div>
      <small>在图片上拖动框选，或输入像素值微调。宽高留空时选到图片边缘。</small>
      <div class="crop-fields">
        <label>左侧 X<input data-x type="number" min="0" step="1" value="0"></label>
        <label>顶部 Y<input data-y type="number" min="0" step="1" value="0"></label>
        <label>宽度<input data-w type="number" min="1" step="1"></label>
        <label>高度<input data-h type="number" min="1" step="1"></label>
      </div>
    </div>`,
    docimgcontrast: '<label>对比度（100% 为原图）<input data-level type="range" min="0" max="200" value="130"><output data-value>130%</output></label>',
    docimgsaturate: '<label>饱和度（100% 为原图）<input data-level type="range" min="0" max="200" value="140"><output data-value>140%</output></label>',
    docimgborder: '<label>边框宽度（像素）<input data-width type="number" min="1" max="200" step="1" value="20"></label><label>边框颜色<input data-color type="color" value="#ffffff"></label>',
    docimgmirror: '<label>保留哪一半<select data-side><option value="left">左半边</option><option value="right">右半边</option></select></label>',
    docimgcompress: '<label>JPEG 质量（低质量可能生成更小文件）<input data-level type="range" min="10" max="95" value="70"><output data-value>70%</output></label><small>JPEG 不支持透明；透明区域将填充白色。PNG 等格式转换时不能保证文件更小。</small>'
  };
  const int = (raw, label, min, max) => { const n = Number(raw); if (!/^\d+$/.test(String(raw)) || !Number.isSafeInteger(n) || n < min || n > max) throw Error(`${label}须为 ${min} 至 ${max} 的整数。`); return n; };
  function cropEditor(get, clearOutput) {
    const panel = get('crop'), stage = get('stage'), img = get('source'), box = get('selection');
    const run = get('run'), status = get('status'), reset = get('reset');
    const [left, top, width, height] = ['x', 'y', 'w', 'h'].map(get);
    let url = '', drag = null;

    function area() {
      const iw = img.naturalWidth, ih = img.naturalHeight;
      const x = int(left.value, '左侧 X', 0, iw - 1), y = int(top.value, '顶部 Y', 0, ih - 1);
      const w = width.value || width.validity.badInput ? int(width.value, '裁剪宽度', 1, iw - x) : iw - x;
      const h = height.value || height.validity.badInput ? int(height.value, '裁剪高度', 1, ih - y) : ih - y;
      if (w > 16384 || h > 16384) throw Error('裁剪结果的宽高不能超过 16384 像素，请缩小选区。');
      return {x, y, w, h};
    }
    function refresh() {
      clearOutput();
      const iw = img.naturalWidth, ih = img.naturalHeight;
      width.placeholder = String(Math.max(0, iw - Number(left.value)));
      height.placeholder = String(Math.max(0, ih - Number(top.value)));
      try {
        const {x, y, w, h} = area();
        Object.assign(box.style, {
          left: x / iw * 100 + '%', top: y / ih * 100 + '%',
          width: w / iw * 100 + '%', height: h / ih * 100 + '%'
        });
        box.hidden = false;
        run.disabled = false;
        status.textContent = `已选 ${w} × ${h} 像素，将按原图分辨率导出 PNG。`;
      } catch (error) {
        box.hidden = true;
        run.disabled = true;
        status.textContent = error.message;
      }
    }
    function selectAll() {
      left.value = top.value = '0';
      width.value = height.value = '';
      refresh();
    }
    for (const field of [left, top, width, height]) field.addEventListener('input', refresh);
    reset.onclick = selectAll;

    // Store the selection in original pixels, even if the preview is resized.
    function point(event) {
      const rect = img.getBoundingClientRect();
      const pixel = (value, size) => Math.max(0, Math.min(size, Math.round(value * size)));
      return {
        x: pixel((event.clientX - rect.left) / rect.width, img.naturalWidth),
        y: pixel((event.clientY - rect.top) / rect.height, img.naturalHeight)
      };
    }
    stage.onpointerdown = event => {
      if (reset.disabled || !event.isPrimary || event.button !== 0) return;
      stage.setPointerCapture(event.pointerId);
      drag = {id: event.pointerId, ...point(event)};
    };
    stage.onpointermove = event => {
      if (!drag || event.pointerId !== drag.id) return;
      const {x, y} = point(event);
      if (x === drag.x || y === drag.y) return;
      left.value = String(Math.min(x, drag.x));
      top.value = String(Math.min(y, drag.y));
      width.value = String(Math.abs(x - drag.x));
      height.value = String(Math.abs(y - drag.y));
      refresh();
    };
    stage.onpointerup = event => {
      if (drag?.id === event.pointerId) { stage.onpointermove(event); drag = null; }
    };
    stage.onpointercancel = stage.onlostpointercapture = event => {
      if (drag?.id === event.pointerId) drag = null;
    };
    function dispose() {
      drag = null;
      panel.hidden = run.disabled = true;
      img.removeAttribute('src');
      if (url) URL.revokeObjectURL(url);
      url = '';
    }
    async function load(file) {
      const current = url = URL.createObjectURL(file);
      img.src = url;
      try { await img.decode(); }
      catch {
        if (url !== current) return false;
        throw Error('无法解码图片，请检查文件格式。');
      }
      if (url !== current) return false;
      const iw = img.naturalWidth, ih = img.naturalHeight;
      if (!iw || !ih || iw * ih > 16000000) throw Error('图片为空或超过 1600 万像素，请先缩小图片。');
      get('original-size').textContent = `原图 ${iw} × ${ih} 像素`;
      panel.hidden = false;
      selectAll();
      return true;
    }
    function setBusy(value) {
      drag = null;
      for (const field of [reset, left, top, width, height]) field.disabled = value;
    }
    return {img, load, area, dispose, setBusy};
  }
  function pages(spec, count) {
    if (!spec.trim()) throw Error('请输入页码，例如 1,3-5。');
    const selected = new Set();
    for (const part of spec.split(/[,，、]/)) {
      const m = /^\s*(\d+)\s*(?:[-–]\s*(\d+))?\s*$/.exec(part);
      if (!m) throw Error('页码格式有误，请输入 1,3-5。');
      const a = int(m[1], '页码', 1, count), b = int(m[2] || m[1], '页码', 1, count);
      if (a > b) throw Error('页码范围必须从小到大。');
      for (let i = a; i <= b; i++) selected.add(i - 1);
    }
    return [...selected];
  }
  const blobCanvas = (canvas, mime, quality) => new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(Error('图片导出失败，请换用较小的图片。')), mime, quality));
  const stem = name => name.replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]/g, '_') || 'PDF';
  window.documentPackTool = (id, root) => {
    if (!ids.has(id)) throw Error('未知文档工具。');
    const isPdf = pdfIds.has(id);
    const isCrop = id === 'docimgcrop';
    const limit = isPdf ? 'PDF 最大 30 MB、100 页；拆页最多 20 页。加密文档不支持。' : `图片最大 20 MB、${isCrop ? 1600 : 1200} 万像素。`;
    root.innerHTML = `<div class="extra document-pack"><label>选择${isPdf ? ' PDF 文件' : ' JPG、PNG 或 WebP 图片'}<input data-file type="file" accept="${isPdf ? 'application/pdf,.pdf' : 'image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp'}"></label><small>文件仅在本机处理。${limit}</small>${fields[id] || ''}<button type="button" class="primary" data-run disabled>${id === 'docpdfinfo' || id === 'docpdfsizes' ? '查看结果' : isCrop ? '生成裁剪图片' : '生成文件'}</button><p role="status" data-status>请选择文件。</p><div data-result></div></div>`;
    const get = key => root.querySelector(`[data-${key}]`);
    const picker = get('file'), run = get('run'), status = get('status'), result = get('result');
    let selected = null, revision = 0, activeRunToken = 0, closed = false, busy = false;
    const urls = new Set();
    const clear = () => { revision++; result.replaceChildren(); for (const url of urls) URL.revokeObjectURL(url); urls.clear(); };
    const update = () => { clear(); if (get('level')) get('value').textContent = get('level').value + '%'; if (selected) status.textContent = '设置已更新，可以处理。'; };
    const crop = isCrop ? cropEditor(get, clear) : null;
    if (!isCrop) for (const control of root.querySelectorAll('input:not([type=file]),select')) { control.addEventListener('input', update); control.addEventListener('change', update); }
    picker.onchange = async () => {
      crop?.dispose();
      clear(); selected = null; const file = picker.files?.[0];
      if (!file) { status.textContent = '请选择文件。'; run.disabled = true; return; }
      const valid = isPdf ? (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) : (/^image\/(png|jpeg|webp)$/.test(file.type) || /\.(png|jpe?g|webp)$/i.test(file.name));
      const max = isPdf ? 30 * 1048576 : 20 * 1048576;
      if (!valid || !file.size || file.size > max) { status.textContent = `文件格式无效、为空或超过 ${isPdf ? 30 : 20} MB。`; run.disabled = true; return; }
      if (crop) {
        status.textContent = '正在读取原图…';
        try { if (await crop.load(file)) selected = file; }
        catch (error) { crop.dispose(); status.textContent = error.message; }
        return;
      }
      selected = file; run.disabled = busy; status.textContent = `已选择 ${file.name}（${(file.size / 1048576).toFixed(2)} MB）。`;
    };
    const addDownload = (blob, name, label) => { if (closed || revision !== activeRunToken) return; const url = URL.createObjectURL(blob), a = document.createElement('a'); urls.add(url); a.href = url; a.download = name; a.textContent = label || `下载 ${name}`; a.className = 'primary'; result.append(a, document.createElement('br')); };
    async function processPdf(file) {
      const lib = await pdfEngine();
      let doc;
      try { doc = await lib.PDFDocument.load(await file.arrayBuffer()); } catch { throw Error('PDF 无法读取：文件可能损坏、已加密或格式不受支持。'); }
      const count = doc.getPageCount();
      if (!count || count > 100) throw Error('仅支持 1 至 100 页的 PDF。');
      const base = stem(file.name), pg = doc.getPages();
      if (id === 'docpdfinfo' || id === 'docpdfsizes') {
        let text;
        if (id === 'docpdfinfo') text = `文件：${file.name}\n大小：${(file.size / 1048576).toFixed(2)} MB\n页数：${count}\n标题：${doc.getTitle() || '未设置'}\n作者：${doc.getAuthor() || '未设置'}\n主题：${doc.getSubject() || '未设置'}\n关键词：${doc.getKeywords() || '未设置'}\n创建日期：${doc.getCreationDate()?.toLocaleString() || '未设置'}\n修改日期：${doc.getModificationDate()?.toLocaleString() || '未设置'}`;
        else text = pg.map((page, i) => { const { width, height } = page.getSize(); return `第 ${i + 1} 页：${width.toFixed(1)} × ${height.toFixed(1)} pt / ${(width * 25.4 / 72).toFixed(1)} × ${(height * 25.4 / 72).toFixed(1)} mm；旋转 ${page.getRotation().angle}°`; }).join('\n');
        const pre = document.createElement('pre'); pre.style.cssText = 'white-space:pre-wrap;overflow-wrap:anywhere'; pre.textContent = text; result.append(pre);
        addDownload(new Blob(['\uFEFF', text], { type: 'text/plain;charset=utf-8' }), `${base}-${id}.txt`, '下载 TXT 信息');
        return `已读取 ${count} 页文档信息。`;
      }
      if (id === 'docpdfsplit') {
        if (count > 20) throw Error('单页拆分最多支持 20 页，请选用更小的 PDF。');
        for (let i = 0; i < count; i++) {
          const out = await lib.PDFDocument.create(); out.addPage((await out.copyPages(doc, [i]))[0]);
          addDownload(new Blob([await out.save()], { type: 'application/pdf' }), `${base}-第${i + 1}页.pdf`);
        }
        return `已拆分 ${count} 页，请逐个下载。`;
      }
      if (id === 'docpdfrotate') {
        const choice = get('pages').value.trim() ? pages(get('pages').value, count) : pg.map((_, i) => i);
        const angle = int(get('angle').value, '旋转角度', 90, 270);
        for (const i of choice) pg[i].setRotation(lib.degrees((pg[i].getRotation().angle + angle) % 360));
      } else if (id === 'docpdfdelete') {
        const choice = pages(get('pages').value, count);
        if (choice.length === count) throw Error('不能删除所有页面，请至少保留一页。');
        for (const i of choice.sort((a, b) => b - a)) doc.removePage(i);
      } else if (id === 'docpdfreverse') {
        const out = await lib.PDFDocument.create();
        for (const page of await out.copyPages(doc, pg.map((_, i) => count - i - 1))) out.addPage(page);
        doc = out;
      } else if (id === 'docpdfblank') {
        const at = int(get('at').value, '插入位置', 1, count + 1), reference = pg[Math.min(at - 1, count - 1)];
        doc.insertPage(at - 1, [reference.getWidth(), reference.getHeight()]);
      } else if (id === 'docpdfnumber') {
        const start = int(get('start').value, '起始页码', 1, 999999);
        const font = await doc.embedFont(lib.StandardFonts.Helvetica);
        for (const [i, page] of pg.entries()) {
          const text = String(start + i), size = 12, width = font.widthOfTextAtSize(text, size);
          page.drawText(text, { x: Math.max(4, (page.getWidth() - width) / 2), y: 18, size, font, color: lib.rgb(0.18, 0.18, 0.18) });
        }
      }
      addDownload(new Blob([await doc.save()], { type: 'application/pdf' }), `${base}-${id}.pdf`);
      return `已生成 PDF（${doc.getPageCount()} 页）。`;
    }
    async function processImage(file) {
      const img = crop?.img || new Image();
      if (!crop) {
        const sourceUrl = URL.createObjectURL(file); urls.add(sourceUrl);
        img.src = sourceUrl;
        try { await img.decode(); } catch { throw Error('无法解码图片，请检查文件格式。'); }
        if (!img.naturalWidth || !img.naturalHeight || img.naturalWidth * img.naturalHeight > 12000000) throw Error('图片为空或超过 1200 万像素。');
      }
      const iw = img.naturalWidth, ih = img.naturalHeight;
      let {x, y, w: width, h: height} = crop ? crop.area() : {x: 0, y: 0, w: iw, h: ih};
      let border = 0;
      if (id === 'docimgborder') { border = int(get('width').value, '边框宽度', 1, 200); width += border * 2; height += border * 2; if (width * height > 16000000) throw Error('添加边框后超过 1600 万像素。'); }
      const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
      try {
        const ctx = canvas.getContext('2d'); if (!ctx) throw Error('浏览器无法创建画布。');
        if (id === 'docimgborder') { ctx.fillStyle = get('color').value; ctx.fillRect(0, 0, width, height); ctx.drawImage(img, border, border); }
        else if (id === 'docimgcrop') ctx.drawImage(img, x, y, width, height, 0, 0, width, height);
        else if (id === 'docimgmirror') {
          const left = get('side').value === 'left', half = Math.ceil(width / 2);
          // Source half is mirrored around the vertical center; odd widths share the middle column.
          if (left) { ctx.drawImage(img, 0, 0, half, height, 0, 0, half, height); ctx.translate(width, 0); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, Math.floor(width / 2), height, 0, 0, Math.floor(width / 2), height); }
          else { const rightWidth = half, other = Math.floor(width / 2); ctx.drawImage(img, width - rightWidth, 0, rightWidth, height, width - rightWidth, 0, rightWidth, height); ctx.translate(width, 0); ctx.scale(-1, 1); ctx.drawImage(img, width - other, 0, other, height, width - other, 0, other, height); }
        }
        else {
          if (id === 'docimgcompress') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, width, height); }
          if (id === 'docimgcontrast') ctx.filter = `contrast(${get('level').value}%)`;
          if (id === 'docimgsaturate') ctx.filter = `saturate(${get('level').value}%)`;
          ctx.drawImage(img, 0, 0); ctx.filter = 'none';
          if (id === 'docimginvert') { const data = ctx.getImageData(0, 0, width, height); for (let i = 0; i < data.data.length; i += 4) { data.data[i] = 255 - data.data[i]; data.data[i + 1] = 255 - data.data[i + 1]; data.data[i + 2] = 255 - data.data[i + 2]; } ctx.putImageData(data, 0, 0); }
        }
        const jpg = id === 'docimgcompress', blob = await blobCanvas(canvas, jpg ? 'image/jpeg' : 'image/png', jpg ? Number(get('level').value) / 100 : undefined);
        addDownload(blob, `${stem(file.name)}-${id}.${jpg ? 'jpg' : 'png'}`);
        return `已生成 ${width} × ${height} 像素图片，${(blob.size / 1024).toFixed(1)} KB${jpg ? `（原文件 ${(file.size / 1024).toFixed(1)} KB；不保证体积缩小）` : ''}。`;
      } finally { canvas.width = canvas.height = 1; }
    }
    run.onclick = async () => {
      if (busy || !selected || run.disabled) return;
      const file = selected; clear(); const token = revision; activeRunToken = token;
      busy = true; run.disabled = true; picker.disabled = true; crop?.setBusy(true); status.textContent = '正在处理…';
      try { const message = isPdf ? await processPdf(file) : await processImage(file); if (closed || token !== revision) { clear(); return; } status.textContent = message; }
      catch (e) { if (!closed) { clear(); status.textContent = e.message || '处理失败，请换文件重试。'; } }
      finally { busy = false; if (!closed) { picker.disabled = false; crop?.setBusy(false); run.disabled = !selected; } }
    };
    return () => { closed = true; clear(); crop?.dispose(); picker.onchange = null; run.onclick = null; selected = null; };
  };
})();
