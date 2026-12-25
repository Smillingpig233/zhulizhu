'use strict';
const {runBrowser} = require('./edge-helper.cjs');

async function check() {
  const $ = selector => document.querySelector(selector);
  const all = selector => [...document.querySelectorAll(selector)];
  const assert = (ok, label) => { if (!ok) throw Error(label); };
  const sectionNames = () => all('#filters [data-category]').map(b => b.dataset.category);
  const groupNames = () => all('#subgroups [data-group]').map(b => b.dataset.group);
  const expected = ['PDF','图片','图片生成','视频','音频','文本','开发','设计','随机','数学','换算','生活计算','日期时间','专注','网络SEO','密码安全','写作内容','趣味娱乐','实用杂项','小游戏'];
  const sections = {
    文档: ['PDF'], 图片: ['图片','图片生成'], 音视频: ['视频','音频'], 文本: ['文本'],
    日常: ['换算','生活计算','日期时间','专注'],
    进阶工具: ['开发','数学','设计','网络SEO','密码安全','写作内容','实用杂项'],
    休闲娱乐: ['随机','趣味娱乐','小游戏']
  };
  const cards = () => all('#cards .card');
  assert(cards().length === 24, '常用工具数量异常');
  assert(sectionNames().join('|') === '文档|图片|音视频|文本|日常', '默认导航顺序错误');
  $('#catalog-mode').click();
  assert(sectionNames().join('|') === '文档|图片|音视频|文本|日常|全部|进阶工具|休闲娱乐', '展开后的导航顺序错误');
  assert(groupNames().join('|') === ['', ...expected].join('|'), '完整目录的分类顺序错误');
  const entries = cards().map(card => ({
    id: card.querySelector('[data-open]').dataset.open,
    group: card.querySelector('.card-category').textContent.trim(),
    section: card.dataset.kind
  }));
  assert(entries.length === 336 && entries.length === Number($('[data-tool-count]').textContent), '完整目录数量异常');
  assert(new Set(entries.map(x => x.id)).size === entries.length, '重复工具 ID');
  assert(entries.every(x => sections[x.section]?.includes(x.group)), '存在未归类的工具');
  const groups = Object.fromEntries(expected.map(g => [g, entries.filter(x => x.group === g).map(x => x.id)]));
  const belongs=(g,ids)=>ids.forEach(id=>assert(groups[g].includes(id),id+' should be '+g));
  belongs('PDF',['pdf','imgpdf','pdfimg','pdftext','pdfpages','docpdfrotate','docpdfdelete','docpdfreverse','docpdfsplit','docpdfblank','docpdfinfo','docpdfsizes','docpdfnumber','office-excel-word','office-word-pdf','office-xlsx-pdf','office-word-excel','office-pdf-word']);
  belongs('图片',['compress','resize','imgformat','imggray','imgflip','imgrotate','imgpixel','imgbright','imgwatermark','imground','docimgcrop','docimginvert','docimgcontrast','docimgsaturate','docimgborder','docimgmirror','docimgcompress']);
  belongs('视频',['medvinfo','medframe','medsheet','medcover','medcropframe','medvtrim','medvmute','medextract']);
  belongs('音频',['medformat','medcenter','medisolate','medtrim','medmerge','medmute','medspeed','medfade','medgain','medsplit','medwave','medspectrum','medpeaks','medinfo','medreverse','medsilence','medmono']);
  belongs('设计',['colors','palette','gradient','contrast','initials','cssshadow','cssgradient']);
  belongs('随机',['randomnum','dice','coin','randompick']);
  belongs('换算',['units','u-temperature','u-byte']);
  belongs('生活计算',['bmi','tip','split','discount']);
  belongs('日期时间',['dates','age','dateadd','u-birthday-days','u-year-progress','u-week-number','u-timestamp','u-timezone']);
  belongs('专注',['timer']);
  assert(groups['文本'].includes('difftext')&&groups['文本'].includes('markdownlist'),'text belongs');
  assert(groups['开发'].includes('json')&&groups['开发'].includes('urlcode')&&groups['开发'].includes('u-data-url'),'development belongs');

  function verifyShown(members, label) {
    const ids = new Set(members.flatMap(group => groups[group]));
    assert(ids.size && cards().length === ids.size, label + ' 数量错误');
    for (const card of cards()) {
      const id = card.querySelector('[data-open]').dataset.open;
      assert(ids.delete(id) && members.includes(card.querySelector('.card-category').textContent.trim()), label + ' 分类异常 ' + id);
    }
  }
  for (const group of expected) {
    $('#subgroups [data-group="' + group + '"]').click();
    verifyShown([group], group);
  }
  for (const [section, members] of Object.entries(sections)) {
    $('#filters [data-category="' + section + '"]').click();
    verifyShown(members, section);
    const labels = members.length > 1 ? ['', ...members] : [];
    assert(groupNames().join('|') === labels.join('|'), section + ' 二级导航错误');
    if (members.length > 1) {
      $('#subgroups [data-group="' + members[1] + '"]').click();
      verifyShown([members[1]], section + ' 子分类');
    }
  }
  const search = text => { $('#q').value = text; $('#q').dispatchEvent(new Event('input', {bubbles: true})); };
  search('PDF');
  assert($('#cards [data-open=pdf]'), '未跨分类找到 PDF 合并');
  search('温标');
  assert($('#cards [data-open=u-temperature]'), '未找到温标换算');
  search('PDF 转 Word');
  assert($('#cards [data-open]')?.dataset.open === 'office-pdf-word', '转换工具搜索顺序错误');
  search('');
  $('#filters [data-category="全部"]').click();
  $('#cards [data-fav=docpdfrotate]').click();
  $('#favorites').click();
  assert(cards().length === 1 && $('#cards [data-open=docpdfrotate]'), '收藏列表错误');
  $('#cards [data-open=docpdfrotate]').click();
  assert($('#modal').open && $('#work [data-file]'), '收藏工具未加载');
  await window.finishTool();
  assert(!$('#work').childElementCount, '弹窗未清理');
  $('#recent').click();
  assert($('#cards [data-open]')?.dataset.open === 'docpdfrotate', '最近打开列表未更新');
  return {total: entries.length, groups: Object.fromEntries(Object.entries(groups).map(([k,v]) => [k,v.length]))};
}

runBrowser(async ({evaluate}) => {
  console.log(JSON.stringify(await evaluate(check), null, 2));
});
