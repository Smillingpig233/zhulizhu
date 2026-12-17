(() => {
  'use strict';

  let textDraft = '';
  let jsonDraft = '';
  const timer = { minutes: 25, remaining: 1500000, deadline: 0 };

  // JSON.parse validates the document. Indent the original tokens to preserve
  // large integers, escaped characters, and the user's original key order.
  function indentJson(source) {
    JSON.parse(source);
    const tokens = source.match(/"(?:\\.|[^"\\])*"|[{}\[\],:]|[^\s{}\[\],:"]+/g);
    const parts = [];
    let depth = 0;
    const newline = () => '\n' + '  '.repeat(depth);
    tokens.forEach((token, i) => {
      if (token === '{' || token === '[') {
        parts.push(token);
        depth++;
        if (!['}', ']'].includes(tokens[i + 1])) parts.push(newline());
      } else if (token === '}' || token === ']') {
        depth--;
        if (!['{', '['].includes(tokens[i - 1])) parts.push(newline());
        parts.push(token);
      } else {
        parts.push(token === ',' ? ',' + newline() : token === ':' ? ': ' : token);
      }
    });
    return parts.join('');
  }

  window.dailyTool = (id, root) => {
    const panel = document.createElement('div');
    panel.style.cssText = 'display:grid;gap:14px';
    root.replaceChildren(panel);
    let interval;
    const cleanup = () => { clearInterval(interval); panel.remove(); };
    const get = selector => panel.querySelector(selector);
    if (id === 'count' || id === 'json') {
      const isCount = id === 'count';
      panel.innerHTML = `<label for="daily-text">${isCount ? '待统计文本' : 'JSON 文本'}</label>
        <textarea id="daily-text" rows="8" style="width:100%;resize:vertical" placeholder="${isCount ? '输入或粘贴文字…' : '粘贴 JSON，或载入示例…'}"></textarea>
        <div class="tool-actions"><button type="button" class="primary"></button><button type="button" data-sample>填入示例</button></div>
        <div id="daily-status" role="status" aria-atomic="true"></div>`;
      const input = get('textarea');
      const action = get('.primary');
      const status = get('[role=status]');
      if (isCount) {
        input.value = textDraft;
        action.textContent = '清空文本';
        const update = () => {
          textDraft = input.value;
          const count = pattern => (textDraft.match(pattern) || []).length;
          const lines = textDraft ? count(/\n/g) + 1 : 0;
          status.textContent = `字符 ${Array.from(textDraft).length} · 不含空白 ${count(/\S/gu)} · 汉字 ${count(/\p{Script=Han}/gu)} · 英文单词 ${count(/[a-z]+(?:['’-][a-z]+)*/gi)} · 行数 ${lines}`;
          action.disabled = !textDraft;
        };
        input.oninput = update;
        get('[data-sample]').onclick = () => { input.value = '会议纪要\n请在周五前确认交付清单。\nNext step: review the draft.'; update(); };
        action.onclick = () => { input.value = ''; update(); input.focus(); };
        update();
      } else {
        input.spellcheck = false;
        input.style.fontFamily = 'Consolas, monospace';
        input.value = jsonDraft;
        input.setAttribute('aria-describedby', 'daily-status');
        action.textContent = '格式化 JSON';
        input.oninput = () => {
          jsonDraft = input.value;
          status.textContent = '';
          input.removeAttribute('aria-invalid');
        };
        get('[data-sample]').onclick = () => {
          input.value = '{"工具":"助理猪","分类":["文字","专注"],"可用":true}';
          input.oninput();
          status.textContent = '已载入示例。';
        };
        action.onclick = () => {
          try {
            jsonDraft = indentJson(input.value);
            input.value = jsonDraft;
            input.removeAttribute('aria-invalid');
            status.textContent = '格式化完成。';
          } catch (error) {
            input.setAttribute('aria-invalid', 'true');
            status.textContent = input.value.trim() ? `JSON 格式错误，请检查引号、逗号和括号。${error.message}` : '请先输入 JSON 或载入示例。';
            input.focus();
          }
        };
      }
    } else if (id === 'timer') {
      panel.innerHTML = `<label>计时时长 <select aria-label="计时时长"><option value="25">专注 · 25 分钟</option><option value="5">短休息 · 5 分钟</option><option value="15">长休息 · 15 分钟</option></select></label>
        <div role="timer" aria-label="剩余时间" style="text-align:center;font-size:clamp(48px,12vw,80px);font-weight:700;font-variant-numeric:tabular-nums;background:#edf2e8;color:#245640;border-radius:16px;padding:14px"></div>
        <div style="display:flex;gap:8px;justify-content:center"><button type="button" class="primary"></button><button type="button" data-reset>重置</button></div>
        <div role="status" style="text-align:center"></div>`;
      const select = get('select');
      const action = get('.primary');
      const clock = get('[role=timer]');
      const status = get('[role=status]');
      select.value = String(timer.minutes);
      const render = () => {
        if (timer.deadline) {
          timer.remaining = Math.max(0, timer.deadline - Date.now());
          if (!timer.remaining) timer.deadline = 0;
        }
        const seconds = Math.ceil(timer.remaining / 1000);
        clock.textContent = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
        select.disabled = Boolean(timer.deadline);
        const paused = timer.remaining > 0 && timer.remaining < timer.minutes * 60000;
        action.textContent = timer.deadline ? '暂停' : paused ? '继续' : '开始';
        const message = timer.deadline ? '计时中，切换工具后仍会继续。' : paused ? '已暂停' : timer.remaining ? '准备就绪' : '时间到，本轮计时已完成。';
        if (status.textContent !== message) status.textContent = message;
      };
      select.onchange = get('[data-reset]').onclick = () => {
        timer.minutes = Number(select.value);
        timer.remaining = timer.minutes * 60000;
        timer.deadline = 0;
        render();
      };
      action.onclick = () => {
        if (timer.deadline) {
          timer.remaining = Math.max(0, timer.deadline - Date.now());
          timer.deadline = 0;
        } else {
          if (!timer.remaining) timer.remaining = timer.minutes * 60000;
          timer.deadline = Date.now() + timer.remaining;
        }
        render();
      };
      render();
      interval = setInterval(render, 250);
    }
    return cleanup;
  };
})();
