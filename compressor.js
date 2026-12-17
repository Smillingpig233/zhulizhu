(() => {
  'use strict';
  const size = n => n < 1024 ? `${n} B` : `${(n / 1024).toLocaleString('zh-CN', {maximumFractionDigits: 2})} KB`;
  const maxFiles = 10, maxSide = 16384, maxArea = 16777216;
  const supported = file => file.type ? /^image\/(jpeg|png|webp)$/i.test(file.type) : /\.(jpe?g|png|webp)$/i.test(file.name);
  const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); t[n] = c >>> 0; } return t; })();
  const crc32 = bytes => { let c = 0xffffffff; for (const b of bytes) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const utf8 = value => { if (typeof TextEncoder === 'function') return new TextEncoder().encode(value); const out = unescape(encodeURIComponent(value)); const bytes = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i); return bytes; };
  async function zipStore(entries) {
    const chunks = [], central = []; let offset = 0;
    const add = bytes => { chunks.push(bytes); offset += bytes.length; };
    for (const entry of entries) {
      const name = utf8(entry.name), data = new Uint8Array(entry.blob.arrayBuffer ? await entry.blob.arrayBuffer() : entry.blob);
      const crc = crc32(data), local = new Uint8Array(30 + name.length), lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0x800, true); lv.setUint32(14, crc, true); lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true); lv.setUint16(26, name.length, true); local.set(name, 30);
      const start = offset; add(local); add(data);
      const record = new Uint8Array(46 + name.length), cv = new DataView(record.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x800, true); cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true); cv.setUint16(28, name.length, true); cv.setUint32(42, start, true); record.set(name, 46); central.push(record);
    }
    const centralOffset = offset; for (const record of central) add(record);
    const end = new Uint8Array(22), ev = new DataView(end.buffer); ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, entries.length, true); ev.setUint16(10, entries.length, true); ev.setUint32(12, offset - centralOffset, true); ev.setUint32(16, centralOffset, true); add(end);
    return new Blob(chunks, {type: 'application/zip'});
  }

  function loadImage(url, signal) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      function finish(error) {
        img.onload = img.onerror = null;
        signal.removeEventListener('abort', abort);
        if (error) reject(error); else resolve(img);
      }
      function abort() {
        finish(new Error('已取消'));
        img.removeAttribute('src');
      }
      if (signal.aborted) { abort(); return; }
      signal.addEventListener('abort', abort, {once: true});
      img.onload = () => finish();
      img.onerror = () => finish(new Error('图片读取失败，请检查原图。'));
      img.src = url;
    });
  }

  async function encodeImage(img, {target, margin, cap, mime, bg, shrink}, signal, report) {
    const canvas = document.createElement('canvas');
    async function encode(q) {
      const blob = await new Promise(resolve => canvas.toBlob(resolve, mime, q / 100));
      if (signal.aborted) throw new Error('已取消');
      if (!blob || !blob.size) throw new Error('浏览器编码失败，请尝试较小的图片。');
      if (blob.type !== mime) throw new Error('浏览器不支持所选格式，请切换输出格式。');
      return blob;
    }
    try {
      let scale = 1;
      for (;;) {
        const w = Math.max(1, Math.floor(img.naturalWidth * scale));
        const h = Math.max(1, Math.floor(img.naturalHeight * scale));
        const width = w + 2 * margin, height = h + 2 * margin;
        if (width > maxSide || height > maxSide || width * height > maxArea) {
          if (!shrink) throw new Error('成品尺寸超过画布限制，请允许等比缩小或减少留白。');
          scale *= Math.min(0.9, maxSide / width, maxSide / height, Math.sqrt(maxArea / (width * height)));
          continue;
        }
        report(`正在试算 ${width} × ${height} px 的文件大小…`);
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('浏览器无法创建画布，请换用较小的图片。');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);
        ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, margin, margin, w, h);
        let quality = cap, blob = await encode(cap);
        if (blob.size > target) {
          quality = 1; if (cap !== 1) blob = await encode(quality);
          if (blob.size > target) {
            if (!shrink || (w === 1 && h === 1)) throw new Error('当前设置无法达到目标大小。请增大目标、减少留白或允许等比缩小。');
            scale *= Math.min(0.8, Math.max(0.2, Math.sqrt(target / blob.size) * 0.94));
            continue;
          }
          let lo = 2, hi = cap - 1;
          while (lo <= hi) {
            const mid = Math.floor((lo + hi) / 2), candidate = await encode(mid);
            if (candidate.size <= target) { quality = mid; blob = candidate; lo = mid + 1; }
            else hi = mid - 1;
          }
        }
        return {blob, width, height, quality};
      }
    } finally { canvas.width = canvas.height = 1; }
  }

  window.compressTool = (id, root) => {
    root.innerHTML = `<section class="extra" data-compressor>
      <label>选择原图（最多 ${maxFiles} 张）<input data-file type="file" multiple accept="image/jpeg,image/png,image/webp"></label>
      <small>支持 JPEG、PNG、WebP。所有图片使用相同参数，按顺序在本机压缩。</small>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:12px">
        <label>目标上限（KB）<input data-target type="number" min="0.001" step="any" value="200" required></label>
        <label>输出格式<select data-format><option value="image/jpeg">JPEG</option><option value="image/webp">WebP</option></select></label>
        <label>四周留白（像素）<input data-margin type="number" min="0" max="2047" step="1" value="0" required></label>
        <label>背景颜色<input data-bg type="color" value="#ffffff" style="min-height:36px;width:100%"></label>
      </div>
      <label><span>画质上限 · <b data-value>85%</b></span><input data-quality type="range" min="1" max="100" step="1" value="85"></label>
      <label><input data-downscale type="checkbox" checked style="width:auto"> 必要时等比缩小图片</label>
      <small>优先保留原图尺寸。留白按成品像素计算，透明区域也会填充背景色。1 KB = 1024 字节。</small>
      <button type="button" class="primary" data-run disabled>开始压缩</button>
      <p data-status role="status" style="margin:0">请选择 1 至 ${maxFiles} 张图片。</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:12px">
      ${['before','after'].map((key,i) => `<figure data-${key}-box hidden style="margin:0;min-width:0"><figcaption><strong>${i ? '压缩后' : '原图'}</strong><small data-${key}-info style="display:block;margin:5px 0"></small></figcaption><img data-${key} alt="${i ? '压缩后图片' : '原图'}预览" style="display:block;width:100%;height:160px;object-fit:contain;background:#f5f5f2;border-radius:9px"></figure>`).join('')}
      </div><div data-result></div><ol data-queue hidden aria-label="图片压缩结果" style="margin:0;padding-inline-start:1.8em"></ol></section>`;
    const view = root.firstElementChild;
    const get = name => view.querySelector(`[data-${name}]`);
    const input = get('file'), run = get('run'), status = get('status'), queue = get('queue');
    const events = new AbortController();
    const outputURLs = new Set();
    let files = [], rows = [], image, sourceURL, selection, job, closed = false, zipURL = '';
    const ready = () => files.length > 1 || !!image;
    const updateRun = () => { run.disabled = closed || !!job || !ready(); };

    function clearResults() {
      get('result').replaceChildren();
      if (zipURL) { URL.revokeObjectURL(zipURL); zipURL = ''; }
      get('after-box').hidden = true;
      get('after').removeAttribute('src');
      for (const url of outputURLs) URL.revokeObjectURL(url);
      outputURLs.clear();
      for (const {state, result} of rows) {
        state.textContent = '等待压缩';
        result.replaceChildren();
      }
    }
    function clearSelection() {
      selection?.abort();
      selection = null;
      image = null;
      files = rows = [];
      queue.hidden = true;
      queue.replaceChildren();
      get('before-box').hidden = true;
      get('before').removeAttribute('src');
      if (sourceURL) URL.revokeObjectURL(sourceURL);
      sourceURL = '';
    }
    async function selectFiles() {
      job?.abort();
      clearResults(); clearSelection(); updateRun();
      if (!input.files.length) { status.textContent = `请选择 1 至 ${maxFiles} 张图片。`; return; }
      if (input.files.length > maxFiles) {
        input.value = '';
        status.textContent = `一次最多选择 ${maxFiles} 张图片，请重新选择。`;
        return;
      }
      files = Array.from(input.files);
      if (files.length > 1) {
        rows = files.map(file => {
          const row = document.createElement('li');
          row.style.cssText = 'padding-block:6px;overflow-wrap:anywhere';
          const name = document.createElement('strong');
          name.textContent = file.name;
          const state = document.createElement('small');
          state.style.cssText = 'display:block;margin-block:4px';
          state.textContent = '等待压缩';
          const result = document.createElement('div');
          row.append(name, state, result);
          queue.append(row);
          return {name, state, result};
        });
        queue.hidden = false;
        status.textContent = `已选择 ${files.length} 张图片，可调整参数后开始压缩。`;
        updateRun();
        return;
      }
      const [file] = files;
      if (!supported(file)) { status.textContent = '请选择 JPEG、PNG 或 WebP 图片。'; return; }
      status.textContent = '正在读取原图…';
      const {signal} = selection = new AbortController();
      try {
        sourceURL = URL.createObjectURL(file);
        const img = await loadImage(sourceURL, signal);
        if (signal.aborted) return;
        image = img;
        get('before').src = sourceURL;
        get('before-info').textContent = `${img.naturalWidth} × ${img.naturalHeight} px · ${size(file.size)}`;
        get('before-box').hidden = false;
        status.textContent = '原图已就绪，可调整参数后开始压缩。';
      } catch {
        if (!signal.aborted) { clearSelection(); status.textContent = '图片读取失败，请重新选择可打开的图片。'; }
      } finally { if (!closed) updateRun(); }
    }
    function settingsChanged(e) {
      if (e.target === input) return;
      get('value').textContent = `${get('quality').value}%`;
      job?.abort();
      clearResults(); updateRun();
      if (ready()) status.textContent = '参数已更新，请重新压缩。';
    }
    async function compress() {
      if (!ready() || run.disabled) return;
      clearResults();
      const target = Math.floor(get('target').valueAsNumber * 1024), margin = get('margin').valueAsNumber;
      const cap = Number(get('quality').value), mime = get('format').value, bg = get('bg').value;
      const shrink = get('downscale').checked;
      if (!Number.isSafeInteger(target) || target < 1) { status.textContent = '请输入有效的目标大小（至少 0.001 KB）。'; return; }
      if (!Number.isInteger(margin) || margin < 0 || margin > 2047) { status.textContent = '四周留白须为 0 至 2047 的整数。'; return; }
      if (!Number.isInteger(cap) || cap < 1 || cap > 100 || !['image/jpeg','image/webp'].includes(mime)) { status.textContent = '请检查输出格式和画质上限。'; return; }
      const {signal} = job = new AbortController();
      const selected = files, batch = selected.length > 1, usedNames = new Set();
      const extension = mime === 'image/jpeg' ? 'jpg' : 'webp';
       let success = 0;
       const zipEntries = [];
      updateRun();
      try {
        for (let i = 0; i < selected.length; i++) {
          const file = selected[i], row = rows[i];
          let tempURL;
          try {
            if (batch) status.textContent = `正在处理第 ${i + 1} / ${selected.length} 张图片…`;
            if (!supported(file)) throw new Error('仅支持 JPEG、PNG 和 WebP 图片。');
            let img = image;
            if (batch) {
              row.state.textContent = '正在读取原图…';
              tempURL = URL.createObjectURL(file);
              img = await loadImage(tempURL, signal);
              if (signal.aborted) return;
            }
            const {blob, width, height, quality} = await encodeImage(img, {target, margin, cap, mime, bg, shrink}, signal,
              message => { (batch ? row.state : status).textContent = message; });
            if (signal.aborted) return;
            const url = URL.createObjectURL(blob);
            outputURLs.add(url);
            const link = document.createElement('a');
            const base = `${file.name.replace(/\.[^.]+$/, '')}-压缩`;
            let filename = `${base}.${extension}`;
            for (let n = 2; usedNames.has(filename.toLowerCase()); n++) filename = `${base}-${n}.${extension}`;
            usedNames.add(filename.toLowerCase());
            link.href = url; link.download = filename;
            link.className = 'primary'; link.textContent = '下载压缩图片';
            if (batch) link.setAttribute('aria-label', `下载 ${row.name.textContent} 的压缩图片`);
            const info = `${width} × ${height} px · ${size(blob.size)} · 画质 ${quality}%`;
            const verified = `${blob.size.toLocaleString('zh-CN')} 字节 ≤ ${target.toLocaleString('zh-CN')} 字节`;
             if (batch) {
               row.result.replaceChildren(link);
               row.state.textContent = `压缩完成 · ${info} · ${verified}`;
               zipEntries.push({name: filename, blob});
            } else {
              get('result').replaceChildren(link);
              get('after').src = url; get('after-box').hidden = false;
              get('after-info').textContent = info;
              status.textContent = `压缩完成，已验证 ${verified}。`;
            }
            success++;
          } catch (err) {
            if (signal.aborted) return;
            const message = err?.message || '请检查图片后重试。';
            if (batch) row.state.textContent = `压缩失败：${message}`;
            else status.textContent = message;
          } finally { if (tempURL) URL.revokeObjectURL(tempURL); }
        }
         if (batch) {
           let zipFailed = false;
           if (zipEntries.length) {
             try {
               const zip = await zipStore(zipEntries);
               if (!signal.aborted) { zipURL = URL.createObjectURL(zip); const zipLink = document.createElement('a'); zipLink.href = zipURL; zipLink.download = '压缩图片.zip'; zipLink.className = 'primary'; zipLink.textContent = '下载全部压缩图片（ZIP）'; get('result').replaceChildren(zipLink); }
             } catch (err) { zipFailed = true; if (!signal.aborted) status.textContent = `批量 ZIP 生成失败：${err?.message || '请分别下载图片。'}`; }
           }
           if (!signal.aborted && !zipFailed) status.textContent = `批量处理完成：成功 ${success} 张，失败 ${selected.length - success} 张。`;
         }
      } finally { job = null; if (!closed) updateRun(); }
    }
    const options = {signal: events.signal};
    input.addEventListener('change', selectFiles, options);
    view.addEventListener('input', settingsChanged, options);
    view.addEventListener('change', settingsChanged, options);
    run.addEventListener('click', compress, options);
    return () => { closed = true; events.abort(); job?.abort(); clearResults(); clearSelection(); updateRun(); };
  };
})();
