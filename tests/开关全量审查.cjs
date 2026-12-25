'use strict';
const {runBrowser} = require('./edge-helper.cjs');

async function check() {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const assert = (ok, label) => { if (!ok) throw Error(label); };
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function waitFor(read, label) {
    const deadline = performance.now() + 8000;
    while (performance.now() < deadline) {
      const result = read();
      if (result) return result;
      await sleep(40);
    }
    throw Error(label + '，当前状态 ' + ($('#work [data-status]')?.textContent || ''));
  }
  assert(all('#cards .card').length === 24, '首页常用工具数量异常');
  assert(!$('#welcome').hidden && $('#loadNotice').hidden, '工作台加载不完整');
  const pig = $('#welcome .pig');
  await pig.decode();
  assert(pig.naturalWidth > 0, '首页插画未加载');
  $('#listMode').click();
  assert($('#listMode').getAttribute('aria-pressed') === 'true' && $('#cards').classList.contains('rows'), '列表视图未启用');
  $('#gridMode').click();
  assert($('#gridMode').getAttribute('aria-pressed') === 'true' && !$('#cards').classList.contains('rows'), '卡片视图未启用');
  for (const theme of ['sun', 'moon', 'auto']) {
    $('#theme').click();
    assert(document.documentElement.dataset.theme === theme, '切换主题失败 ' + theme);
  }
  $('#catalog-mode').click();
  const ids = all('#cards [data-open]').map(x => x.dataset.open);
  assert(ids.length === 336 && ids.length === Number($('[data-tool-count]').textContent), '完整目录数量');
  assert($('#resultSummary').textContent.includes(String(ids.length)), '结果计数错误');

  const errors = [];
  const record = event => errors.push({
    id: $('#toolName').textContent, error: String(event.error || event.reason || event.message)
  });
  window.addEventListener('error', record);
  window.addEventListener('unhandledrejection', record);
  async function scenario(id, test) {
    try { await test(); }
    catch (error) { errors.push({id, error: String(error)}); }
    finally { await window.finishTool(); }
  }
  for (const id of ids) {
    await scenario(id, async () => {
      $('#cards [data-open="' + id + '"]').click();
      // Allow async rendering and avoid flooding browser history in this long sweep.
      await sleep(110);
      assert($('#modal').open, id + ' 未打开');
      assert($('#work').childElementCount > 0, id + ' 工具内容为空');
      assert(location.hash === '#tool=' + encodeURIComponent(id), id + ' 地址未同步');
      assert($('#toolName').textContent && $('#toolPrivacy').textContent, id + ' 工具信息缺失');
    });
  }

  await scenario('compress-10-and-resize', async () => {
    $('#cards [data-open=compress]').click();
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 24;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#db83a1';
    ctx.fillRect(0, 0, 32, 24);
    const png = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    const files = new DataTransfer();
    for (let i = 0; i < 10; i++) files.items.add(new File([png], 'audit-' + i + '.png', {type: 'image/png'}));
    const input = $('#work [data-file]');
    input.files = files.files;
    input.dispatchEvent(new Event('change', {bubbles: true}));
    $('#work [data-run]').click();
    const zipLink = await waitFor(() => $('#work a[download$=".zip"][href]'), '没有生成 ZIP 下载链接');
    const outputs = all('#work [data-queue] a[download]');
    assert(outputs.length === 10, '批量压缩没有生成十份文件');
    for (const output of outputs) {
      const blob = await (await fetch(output.href)).blob();
      assert(blob.type === 'image/jpeg' && blob.size > 0 && blob.size <= 204800, '压缩成品格式或大小错误');
    }
    const archive = await (await fetch(zipLink.href)).arrayBuffer(), zip = new DataView(archive), names = [];
    for (let offset = 0; offset + 30 < zip.byteLength && zip.getUint32(offset, true) === 0x04034b50;) {
      const bytes = zip.getUint32(offset + 18, true), nameSize = zip.getUint16(offset + 26, true);
      const start = offset + 30 + nameSize + zip.getUint16(offset + 28, true);
      assert(bytes > 2 && bytes <= 204800 && start + bytes <= zip.byteLength && zip.getUint16(start) === 0xffd8, 'ZIP 条目不是预期的 JPEG');
      names.push(new TextDecoder().decode(new Uint8Array(archive, offset + 30, nameSize)));
      offset = start + bytes;
    }
    assert(names.join('|') === outputs.map(a => a.download).join('|'), 'ZIP 内的文件数量、名称或顺序不匹配');

    const select = await waitFor(() => $('#work .flowSteps select'), '批量结果缺少继续处理选项');
    select.value = '1';
    select.dispatchEvent(new Event('change', {bubbles: true}));
    const resize = all('#work .flowSteps button').find(button => button.textContent.trim() === '改尺寸 →');
    assert(resize, '缺少改尺寸入口');
    resize.click();
    await waitFor(() => $('#work [data-width]') && $('#work [data-run]:enabled'), '压缩结果未带入改尺寸');
    assert(location.hash === '#tool=resize' && $('#modal').open, '改尺寸地址或窗口异常');
    const file = $('#work [data-file]').files[0];
    assert(file?.name === names[1] && file.type === 'image/jpeg', '带入了错误的文件');
    const width = $('#work [data-width]');
    assert(width.valueAsNumber === 32 && $('#work [data-height]').valueAsNumber === 24, '输入图片尺寸异常');
    width.value = '16';
    width.dispatchEvent(new Event('input', {bubbles: true}));
    $('#work [data-run]').click();
    const link = await waitFor(() => $('#work [data-result] a[download]'), '改尺寸未生成下载链接');
    const resized = await (await fetch(link.href)).blob();
    const bitmap = await createImageBitmap(resized);
    try { assert(resized.type === 'image/png' && bitmap.width === 16 && bitmap.height === 12, '改尺寸输出错误'); }
    finally { bitmap.close(); }
  });

  await scenario('lines-example', async () => {
    $('#cards [data-open=lines]').click();
    $('#work [data-example]').click();
    assert($('#work textarea[readonly]').value.split('\n').length === 3, '文本去重示例错误');
    $('#work input[type=checkbox]').click();
    assert($('#work [data-copy]').disabled && !$('#work textarea[readonly]').value, '去重设置更新后旧结果未清除');
  });

  await scenario('pdf-merge-order', async () => {
    if (!window.PDFLib) await new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'vendor/pdf-lib-1.17.1.min.js';
      script.onload = resolve;
      script.onerror = () => reject(Error('本地 PDF 组件加载失败'));
      document.head.append(script);
    });
    const files = new DataTransfer();
    for (const width of [200, 300]) {
      const pdf = await PDFLib.PDFDocument.create();
      pdf.addPage([width, 400]);
      files.items.add(new File([await pdf.save()], width + '.pdf', {type: 'application/pdf'}));
    }
    $('#cards [data-open=pdf]').click();
    const input = $('#work [data-file]');
    input.files = files.files;
    input.dispatchEvent(new Event('change', {bubbles: true}));
    all('#work [data-list] li')[1].querySelector('button').click();
    $('#work [data-run]').click();
    const result = await waitFor(() => $('#work [data-result] a[download]'), 'PDF 合并未生成下载');
    const merged = await PDFLib.PDFDocument.load(await (await fetch(result.href)).arrayBuffer());
    assert(merged.getPages().map(p => p.getWidth()).join(',') === '300,200', 'PDF 合并未保留调整后的文件顺序');
  });
  window.removeEventListener('error', record);
  window.removeEventListener('unhandledrejection', record);
  $('#home').click();
  return {opened: ids.length, errors, viewport: innerWidth, content: document.documentElement.scrollWidth};
}

runBrowser(async ({evaluate, viewport}) => {
  await viewport(1440, 960);
  const result = await evaluate(check);
  console.log(JSON.stringify(result, null, 2));
  if (result.errors.length) throw Error('工具打开、关闭或结果校验异常');
  if (result.content > result.viewport) throw Error('桌面布局横向溢出');
  await viewport(390, 844, true);
  const mobile = await evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const $ = selector => document.querySelector(selector);
    const checkOverflow = () => {
      if (document.documentElement.scrollWidth > innerWidth) throw Error('手机布局横向溢出');
    };
    checkOverflow();
    $('#fold').click();
    if ($('#rail').inert || !$('.page').inert) throw Error('手机导航未打开');
    $('#filters [data-category="音视频"]').click();
    if (!$('#rail').inert || $('.page').inert) throw Error('选择分类后导航未收起');
    checkOverflow();
    $('#cards [data-open=medtrim]').click();
    if (!$('#modal').open || $('#work').scrollWidth > $('#work').clientWidth) throw Error('手机工具窗口异常');
    await window.finishTool();
    return {viewport: innerWidth, content: document.documentElement.scrollWidth};
  });
  console.log(JSON.stringify({mobile}));
});
