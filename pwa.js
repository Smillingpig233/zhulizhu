(() => {
  'use strict';
  const build = document.querySelector('meta[name="site-build"]')?.content;
  const button = document.getElementById('installApp');
  const dialog = document.getElementById('installDialog');
  if (!build || !button || !dialog) return;

  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const secure = window.isSecureContext && (location.protocol === 'https:' || (local && location.protocol === 'http:'));
  let workers;
  try { workers = secure && navigator.serviceWorker; } catch { /* Blocked site storage. */ }
  const standalone = window.matchMedia?.('(display-mode: standalone)');
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installed = () => standalone?.matches || navigator.standalone || installedHere;
  let installedHere = false, prompt, registration, busy = false, problem = '', checked = false, installFailed = false;

  dialog.setAttribute('aria-labelledby', 'installTitle');
  dialog.innerHTML = `
    <div class="dialoghead">
      <h2 id="installTitle">安装与离线使用</h2>
      <button type="button" data-install-close aria-label="关闭安装说明" autofocus>${window.deskIcon?.('close') || '×'}</button>
    </div>
    <div class="guideBody">
      <p role="status" data-install-status></p>
      <h3 data-install-heading></h3>
      <p data-install-help></p>
      <div class="tool-actions">
        <button type="button" class="primary" data-install-native hidden>安装助理猪</button>
        <button type="button" data-install-check hidden>检查更新</button>
      </div>
      <h3>离线时能做什么？</h3>
      <p>离线资源准备好后，可直接打开首页、工具页和本地文件工具。IP、汇率查询和部分 PDF 字体仍需联网。离线缓存只保存网站资源，不保存你的文件和输入。</p>
      <small data-install-version></small>
    </div>`;
  const el = key => dialog.querySelector('[data-install-' + key + ']');
  const install = el('native'), check = el('check');
  const label = document.createElement('span');
  const icon = button.querySelector('svg');
  button.replaceChildren(...(icon ? [icon] : []), label);
  button.hidden = false;
  button.setAttribute('aria-haspopup', 'dialog');
  el('version').textContent = '当前版本 · ' + build;
  el('close').onclick = () => dialog.close();
  button.onclick = () => { render(); dialog.showModal(); };

  function render() {
    const offline = navigator.onLine === false;
    const waiting = registration?.waiting?.state === 'installed';
    const loading = registration?.installing && registration.installing.state !== 'redundant';
    const ready = registration?.active?.state === 'activated';
    let message;
    if (!secure) message = '请通过 HTTPS 或本机 localhost 打开网站，才能安装和准备离线资源。';
    else if (!workers) message = '此浏览器环境不支持离线缓存，可联网使用网页。';
    else if (waiting) message = '新版已准备好。请先保存结果，关闭所有助理猪标签页和应用窗口，再打开即可更新。';
    else if (problem) message = problem;
    else if (loading) message = ready ? '正在后台准备新版，当前页面可继续使用。' : '正在准备离线资源，请保持联网。';
    else if (busy) message = registration ? '正在检查更新…' : '正在检查离线资源…';
    else if (ready) message = (checked ? '已检查更新。' : '') + '离线资源已就绪。';
    else message = '正在启用离线资源…';
    el('status').textContent = (offline ? '当前离线。' : '') + message;
    label.textContent = waiting ? '新版已就绪' : installed() || offline ? '离线与更新' : '安装与离线';
    button.title = label.textContent;
    button.setAttribute('aria-label', label.textContent);
    el('heading').textContent = installed() ? '已安装助理猪' : '添加到桌面或主屏幕';
    if (installed()) el('help').textContent = '可从系统应用列表或主屏幕直接打开。';
    else if (!secure) el('help').textContent = '直接打开下载的网页文件无法安装应用。';
    else if (prompt) el('help').textContent = '点击下方安装按钮，在浏览器弹窗中确认。';
    else if (installFailed) el('help').textContent = '未能打开安装窗口，请在浏览器菜单中安装。';
    else if (ios) el('help').textContent = '用 Safari 打开此页，轻点「分享」，再选「添加到主屏幕」。';
    else el('help').textContent = '在浏览器菜单中选择「安装应用」或「添加到主屏幕」。若没有该选项，请查看是否已安装，或换用新版 Edge、Chrome。';
    install.hidden = !secure || installed() || !prompt;
    check.hidden = !workers || waiting;
    check.disabled = !!(busy || loading || offline);
    check.textContent = problem ? '重试' : '检查更新';
  }

  const observed = new WeakSet();
  function watch(worker) {
    if (!worker || observed.has(worker)) return;
    observed.add(worker);
    const changed = () => {
      if (worker.state === 'redundant' && worker !== registration?.active && !registration?.waiting) {
        problem = '离线资源准备失败，请检查网络和可用空间后重试。';
      }
      if (worker.state === 'activated') {
        problem = '';
        worker.removeEventListener('statechange', changed);
      }
      render();
    };
    worker.addEventListener('statechange', changed);
  }
  async function update() {
    if (!workers || busy) return;
    busy = true;
    checked = false;
    problem = '';
    render();
    try {
      if (!registration || (!registration.active && !registration.waiting &&
          (!registration.installing || registration.installing.state === 'redundant'))) {
        const current = await workers.register('/sw.js', {scope: '/', updateViaCache: 'none'});
        if (current !== registration) current.addEventListener('updatefound', () => {
          if (registration !== current) return;
          checked = false;
          problem = '';
          watch(registration.installing);
          render();
        });
        registration = current;
        watch(registration.installing);
        watch(registration.waiting);
        if (registration.active?.state === 'activating') watch(registration.active);
      } else {
        await registration.update();
        checked = !registration.installing && !registration.waiting;
      }
    } catch {
      problem = registration?.active ? '更新检查失败，当前版本仍可使用。请联网后重试。' : '暂时无法启用离线资源，请检查网络和浏览器的存储权限后重试。';
    } finally {
      busy = false;
      render();
    }
  }
  check.onclick = update;
  install.onclick = async () => {
    if (!prompt) return;
    const offer = prompt;
    prompt = null;
    install.disabled = true;
    try {
      await offer.prompt();
      await offer.userChoice;
    } catch {
      installFailed = true;
    } finally {
      install.disabled = false;
      render();
    }
  };
  window.addEventListener('beforeinstallprompt', event => {
    if (!secure) return;
    event.preventDefault();
    installFailed = false;
    prompt = event;
    render();
  });
  window.addEventListener('appinstalled', () => { installedHere = true; prompt = null; render(); });
  window.addEventListener('online', () => {
    if (problem || !registration) update();
    render();
  });
  window.addEventListener('offline', render);
  standalone?.addEventListener?.('change', render);
  if (workers) workers.addEventListener('controllerchange', render);
  render();
  update();
})();
