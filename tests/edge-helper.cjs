'use strict';
const {spawn} = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const {pathToFileURL, fileURLToPath} = require('node:url');
const {setTimeout: sleep} = require('node:timers/promises');

const root = path.resolve(__dirname, '..');
function pageURL(target) {
  if (/^https?:/i.test(target)) {
    const url = new URL(target);
    if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) throw Error('测试仅接受本机地址。');
    return url.href;
  }
  const file = /^file:/i.test(target) ? fileURLToPath(target) : path.resolve(root, target);
  if (!file.startsWith(root + path.sep) && file !== root) throw Error('页面路径必须在当前项目内。');
  return pathToFileURL(fs.statSync(file).isDirectory() ? path.join(file, 'index.html') : file).href;
}

async function getPage(profile, edge, launchError) {
  let issue;
  for (let attempt = 0; attempt < 120; attempt++) {
    if (launchError()) throw launchError();
    if (edge.exitCode !== null || edge.signalCode !== null) throw Error('Edge 启动后提前退出。');
    await sleep(100);
    try {
      const port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split(/\r?\n/)[0];
      if (!/^\d+$/.test(port)) continue;
      const list = await fetch('http://127.0.0.1:' + port + '/json/list', {signal: AbortSignal.timeout(2000)});
      const page = (await list.json()).find(p => p.type === 'page' && p.url === 'about:blank');
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch (error) { issue = error; }
  }
  throw Error('Edge 未能启动本机测试页。' + (issue?.message || ''));
}

function commands(socket) {
  let sequence = 0;
  const pending = new Map();
  socket.onmessage = ({data}) => {
    const message = JSON.parse(data);
    pending.get(message.id)?.(message);
  };
  socket.onclose = () => {
    for (const finish of pending.values()) finish({error: {message: '浏览器连接已关闭。'}});
  };
  const cmd = (method, params = {}, timeout = 120000) => new Promise((resolve, reject) => {
    const id = ++sequence;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(Error(method + ' 超时。'));
    }, timeout);
    pending.set(id, message => {
      clearTimeout(timer);
      pending.delete(id);
      if (message.error) reject(Error(method + ' ' + message.error.message));
      else resolve(message);
    });
    try { socket.send(JSON.stringify({id, method, params})); }
    catch (error) { pending.get(id)({error}); }
  });
  async function evaluate(check) {
    const expression = typeof check === 'function' ? '(' + check.toString() + ')()' : check;
    const {result} = await cmd('Runtime.evaluate', {expression, awaitPromise: true, returnByValue: true});
    if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result.value;
  }
  const viewport = (width, height, mobile = false) =>
    cmd('Emulation.setDeviceMetricsOverride', {width, height, mobile, deviceScaleFactor: 1});
  return {cmd, evaluate, viewport};
}

// A native dialog close event fires before history.go() finishes. Wait for both
// so that an old popstate does not close the next tool in a batch.
function installTestHelpers() {
  window.finishTool = async () => {
    const modal = document.getElementById('modal');
    if (modal.open) document.getElementById('close').click();
    const deadline = performance.now() + 4000;
    while (modal.open || document.getElementById('work').childElementCount || location.hash.startsWith('#tool=')) {
      if (performance.now() > deadline) throw Error('工具关闭超时 ' + location.hash);
      await new Promise(resolve => setTimeout(resolve, 15));
    }
  };
}

// A separate profile keeps browser state, downloads and temporary files inside tests/.
async function runBrowser(check, {target = process.argv[2] || 'index.html', flags = []} = {}) {
  let edge, profile, socket, api, launchError;
  try {
    const exe = process.env.EDGE_PATH;
    if (!exe || !path.isAbsolute(exe) || !fs.statSync(exe, {throwIfNoEntry: false})?.isFile()) {
      throw Error('请将 EDGE_PATH 设为 Edge 可执行文件的绝对路径。');
    }
    if (typeof WebSocket !== 'function') throw Error('请使用支持内置 WebSocket 的 Node.js 22.4 或更高版本。');
    const url = pageURL(target);
    profile = fs.mkdtempSync(path.join(__dirname, 'pig-edge-'));
    edge = spawn(exe, [
      '--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
      '--disable-background-networking', '--disable-crash-reporter', ...flags,
      '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0',
      '--user-data-dir=' + profile, 'about:blank'
    ], {windowsHide: true, stdio: 'ignore', cwd: root, env: {...process.env, TEMP: profile, TMP: profile, TMPDIR: profile}});
    edge.on('error', error => { launchError = error; });
    socket = new WebSocket(await getPage(profile, edge, () => launchError));
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('浏览器连接超时。')), 10000);
      socket.onopen = () => { clearTimeout(timer); resolve(); };
      socket.onerror = () => { clearTimeout(timer); reject(Error('无法连接本机 Edge。')); };
    });
    api = commands(socket);
    await api.cmd('Browser.setDownloadBehavior', {behavior: 'allow', downloadPath: profile});
    const {result} = await api.cmd('Page.navigate', {url});
    if (result.errorText) throw Error('加载页面失败 ' + result.errorText);
    for (let i = 0; i < 150; i++) {
      await sleep(100);
      if (await api.evaluate(() => location.href !== 'about:blank' && document.readyState === 'complete')) {
        await api.evaluate(installTestHelpers);
        return await check(api);
      }
    }
    throw Error('等待页面加载超时。');
  } catch (error) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    if (socket?.readyState === 1) await api?.cmd('Browser.close', {}, 2000).catch(() => {});
    socket?.close();
    const running = () => edge?.pid && edge.exitCode === null && edge.signalCode === null;
    for (let i = 0; i < 30 && running(); i++) await sleep(100);
    if (running()) edge.kill();
    if (profile && path.dirname(profile) === __dirname && /^pig-edge-[A-Za-z0-9]{6}$/.test(path.basename(profile))) {
      try { fs.rmSync(profile, {recursive: true, force: true, maxRetries: 10, retryDelay: 200}); }
      catch (error) {
        console.error('清理测试目录失败', profile, error.message);
        process.exitCode = 1;
      }
    }
  }
}

module.exports = {runBrowser};
