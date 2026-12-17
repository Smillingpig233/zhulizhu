(() => {
  'use strict';
  const size = n => n < 1024 ? `${n} B` : `${(n / 1024).toLocaleString('zh-CN', {maximumFractionDigits: 2})} KB`;
  const maxSide = 16384, maxArea = 16777216;

  window.compressTool = (id, root) => {
    root.innerHTML = `<section class="extra" data-compressor>
      <label>选择原图<input data-file type="file" accept="image/jpeg,image/png,image/webp"></label>
      <small>支持 JPEG、PNG、WebP，图片仅在本机处理。</small>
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
      <p data-status role="status" style="margin:0">请选择一张图片。</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:12px">
      ${['before','after'].map((key,i) => `<figure data-${key}-box hidden style="margin:0;min-width:0"><figcaption><strong>${i ? '压缩后' : '原图'}</strong><small data-${key}-info style="display:block;margin:5px 0"></small></figcaption><img data-${key} alt="${i ? '压缩后图片' : '原图'}预览" style="display:block;width:100%;height:160px;object-fit:contain;background:#f5f5f2;border-radius:9px"></figure>`).join('')}
      </div><div data-result></div></section>`;
    const view = root.firstElementChild;
    const get = name => view.querySelector(`[data-${name}]`);
    const input = get('file'), run = get('run'), status = get('status');
    const events = new AbortController();
    let revision = 0, sourceRevision = 0, sourceURL = '', outputURL = '', image, source, closed = false;
    function clearResult() {
      revision++;
      get('result').replaceChildren();
      get('after-box').hidden = true;
      get('after').removeAttribute('src');
      if (outputURL) URL.revokeObjectURL(outputURL);
      outputURL = '';
    }
    function clearSource() {
      sourceRevision++;
      image = source = null;
      get('before-box').hidden = true;
      get('before').removeAttribute('src');
      if (sourceURL) URL.revokeObjectURL(sourceURL);
      sourceURL = '';
    }
    async function selectFile() {
      clearResult(); clearSource(); run.disabled = true;
      const file = input.files[0], version = sourceRevision;
      if (!file) { status.textContent = '请选择一张图片。'; return; }
      if (file.type ? !/^image\/(jpeg|png|webp)$/i.test(file.type) : !/\.(jpe?g|png|webp)$/i.test(file.name)) {
        status.textContent = '请选择 JPEG、PNG 或 WebP 图片。'; return;
      }
      status.textContent = '正在读取原图…';
      try {
        const img = new Image();
        sourceURL = URL.createObjectURL(file);
        await new Promise((resolve, reject) => { img.onload = resolve; img.onerror = reject; img.src = sourceURL; });
        if (closed || version !== sourceRevision) return;
        image = img; source = file;
        get('before').src = sourceURL;
        get('before-info').textContent = `${img.naturalWidth} × ${img.naturalHeight} px · ${size(file.size)}`;
        get('before-box').hidden = false;
        run.disabled = false; status.textContent = '原图已就绪，可调整参数后开始压缩。';
      } catch {
        if (version === sourceRevision && !closed) { clearSource(); status.textContent = '图片读取失败，请重新选择可打开的图片。'; }
      }
    }
    function settingsChanged(e) {
      if (e.target === input) return;
      get('value').textContent = `${get('quality').value}%`;
      clearResult(); run.disabled = !image;
      if (image) status.textContent = '参数已更新，请重新压缩。';
    }
    async function compress() {
      if (!image || run.disabled) return;
      clearResult();
      const version = revision, active = () => !closed && version === revision;
      const target = Math.floor(get('target').valueAsNumber * 1024), margin = get('margin').valueAsNumber;
      const cap = Number(get('quality').value), mime = get('format').value, bg = get('bg').value;
      const shrink = get('downscale').checked, img = image, file = source;
      if (!Number.isSafeInteger(target) || target < 1) { status.textContent = '请输入有效的目标大小（至少 0.001 KB）。'; return; }
      if (!Number.isInteger(margin) || margin < 0 || margin > 2047) { status.textContent = '四周留白须为 0 至 2047 的整数。'; return; }
      if (!Number.isInteger(cap) || cap < 1 || cap > 100 || !['image/jpeg','image/webp'].includes(mime)) { status.textContent = '请检查输出格式和画质上限。'; return; }
      run.disabled = true;
      const canvas = document.createElement('canvas');
      let w = img.naturalWidth, h = img.naturalHeight;
      function resizeTo(scale) {
        w = Math.max(1, Math.floor(img.naturalWidth * scale));
        h = Math.max(1, Math.floor(img.naturalHeight * scale));
      }
      async function encode(q) {
        const blob = await new Promise(resolve => canvas.toBlob(resolve, mime, q / 100));
        if (!active()) throw new Error('已取消');
        if (!blob || !blob.size) throw new Error('浏览器编码失败，请尝试较小的图片。');
        if (blob.type !== mime) throw new Error('浏览器不支持所选格式，请切换输出格式。');
        return blob;
      }
      try {
        let scale = 1;
        for (;;) {
          const width = w + 2 * margin, height = h + 2 * margin;
          if (width > maxSide || height > maxSide || width * height > maxArea) {
            if (!shrink) throw new Error('成品尺寸超过画布限制，请允许等比缩小或减少留白。');
            scale *= Math.min(0.9, maxSide / width, maxSide / height, Math.sqrt(maxArea / (width * height)));
            resizeTo(scale); continue;
          }
          status.textContent = `正在试算 ${width} × ${height} px 的文件大小…`;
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
              resizeTo(scale); continue;
            }
            let lo = 2, hi = cap - 1;
            while (lo <= hi) {
              const mid = Math.floor((lo + hi) / 2), candidate = await encode(mid);
              if (candidate.size <= target) { quality = mid; blob = candidate; lo = mid + 1; }
              else hi = mid - 1;
            }
          }
          if (!active() || blob.size > target) return;
          outputURL = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.href = outputURL; link.download = `${file.name.replace(/\.[^.]+$/, '')}-压缩.${mime === 'image/jpeg' ? 'jpg' : 'webp'}`;
          link.className = 'primary'; link.textContent = '下载压缩图片'; get('result').replaceChildren(link);
          get('after').src = outputURL; get('after-box').hidden = false;
          get('after-info').textContent = `${width} × ${height} px · ${size(blob.size)} · 画质 ${quality}%`;
          status.textContent = `压缩完成，已验证 ${blob.size.toLocaleString('zh-CN')} 字节 ≤ ${target.toLocaleString('zh-CN')} 字节。`;
          break;
        }
      } catch (err) { if (active()) status.textContent = err.message || '压缩失败，请检查图片后重试。'; }
      finally { canvas.width = canvas.height = 1; if (active()) run.disabled = false; }
    }
    const options = {signal: events.signal};
    input.addEventListener('change', selectFile, options);
    view.addEventListener('input', settingsChanged, options);
    view.addEventListener('change', settingsChanged, options);
    run.addEventListener('click', compress, options);
    return () => { closed = true; events.abort(); clearResult(); clearSource(); };
  };
})();
