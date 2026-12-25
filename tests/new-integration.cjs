'use strict';
const {runBrowser} = require('./edge-helper.cjs');

async function verify() {
  const $ = selector => document.querySelector(selector);
  const assert = (ok, label) => { if (!ok) throw Error(label); };
  const checked = [];
  const version = $('.identity small').textContent.trim();
  assert(version === '2.0' && document.title.includes(version), '版本标识不一致');
  assert(document.querySelectorAll('#cards .card').length === 24, '工作台常用工具数量');
  if ($('#catalog-mode').getAttribute('aria-expanded') !== 'true') $('#catalog-mode').click();
  const tools = document.querySelectorAll('#cards .card').length;
  assert(tools === 336 && tools === Number($('[data-tool-count]').textContent), '完整目录数量不一致');

  async function exercise(id, check) {
    const button = $('#cards [data-open="' + id + '"]');
    assert(button, '缺少工具 ' + id);
    button.click();
    assert($('#modal').open && $('#work').childElementCount, '工具未打开 ' + id);
    await check($('#work'));
    await window.finishTool();
    assert(!$('#modal').open && !$('#work').childElementCount, '工具未清理 ' + id);
    checked.push(id);
  }
  const calculate = (id, fields, expected) => exercise(id, work => {
    for (const [key, value] of Object.entries(fields)) work.querySelector('[data-k="' + key + '"]').value = value;
    work.querySelector('.primary').click();
    assert(work.querySelector('pre[role=status]').textContent.includes(expected), id + ' 结果错误');
  });
  await calculate('z-leap-year', {start: '2000', end: '2004'}, '2000、2004');
  await calculate('z-workday', {
    start: '2026-12-07', end: '2026-12-13', holidays: '2026-12-08', workingWeekends: '2026-12-12'
  }, '工作日 5 天');
  await calculate('z-body-fat', {height: '170', waist: '40', neck: '39'}, '超出此估算公式适用范围');
  await exercise('vs-aes-gcm', work => {
    work.querySelector('[data-en]').click();
    assert(work.querySelector('[data-out]').value.includes('非空密码'), '空密码提示缺失');
  });
  await exercise('gx-coin', work => {
    const button = [...work.querySelectorAll('button')].find(b => b.textContent.includes('抛'));
    assert(button, '找不到抛硬币按钮');
    button.click();
    assert(work.textContent.includes('共 1 次'), '硬币计数未更新');
  });
  await exercise('vs-contrast-check', work => {
    assert(work.querySelector('[data-out]').textContent.includes('对比度'), '未计算对比度');
  });
  await exercise('gx-tetris', work => {
    assert(work.querySelector('canvas[aria-label="俄罗斯方块棋盘"]'), '游戏棋盘未加载');
  });
  return {tools, version, checked};
}

runBrowser(async ({evaluate}) => {
  console.log(JSON.stringify(await evaluate(verify), null, 2));
});
