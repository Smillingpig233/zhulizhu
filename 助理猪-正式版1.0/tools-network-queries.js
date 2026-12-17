(() => {
'use strict';
const catalog = [
  ['nq-ip','IP 归属地查询','网络SEO','🌐','#dce7ed','向 ipwho.is 发送所填 IP 查询大致地理位置；IP 会提供给第三方服务'],
  ['nq-fx','实时汇率换算','生活计算','💱','#e2ddef','从 Frankfurter 获取最新公开参考汇率，并显示汇率数据日期']
];
window.newNetworkQueriesCatalog = catalog;
const TIMEOUT_MS = 8000;
const source = {ip:'https://ipwho.is/',fx:'https://api.frankfurter.dev/v2/rate/'};
const validIp = value => {
  const ip = String(value || '').trim();
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(ip)) {
    if (ip.split('.').some(part => Number(part)>255 || (part.length>1 && part[0]==='0'))) throw Error('请输入有效的 IPv4 或 IPv6 地址。');
    return ip;
  }
  if (/^[0-9a-fA-F:.]+$/.test(ip) && ip.includes(':')) {
    try { const url = new URL(`https://[${ip}]/`); if (url.hostname.startsWith('[') && url.hostname.endsWith(']')) return ip; } catch (_) { /* invalid IPv6 */ }
  }
  throw Error('请输入有效的 IPv4 或 IPv6 地址，不接受域名。');
};
const currency = value => {
  const code = String(value || '').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(code)) throw Error('货币代码须为三个英文字母，如 USD、CNY。');
  return code;
};
async function requestJson(url, signal) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal) {
    if (signal.aborted) throw Error('查询已取消。');
    signal.addEventListener('abort', abort, {once:true});
  }
  let timer;
  try {
    const timeout = new Promise((_,reject) => {timer=setTimeout(() => {controller.abort();reject(Error('请求超时，请稍后重试。'));},TIMEOUT_MS);});
    const response = await Promise.race([fetch(url,{signal:controller.signal,headers:{Accept:'application/json'}}),timeout]);
    if (!response.ok) throw Error(`服务返回 HTTP ${response.status}，请稍后重试或检查输入。`);
    const data = await Promise.race([response.json(),timeout]);
    if (!data || typeof data !== 'object') throw Error('服务返回的数据格式无效。');
    return data;
  } catch (error) {
    if (signal?.aborted) throw Error('查询已取消。');
    if (error.message?.includes('请求超时')) throw error;
    if (controller.signal.aborted) throw Error('请求超时，请稍后重试。');
    if (error?.name==='SyntaxError') throw Error('服务返回的数据不是有效 JSON。');
    if (error?.name==='TypeError') throw Error('网络请求失败，请检查网络连接或稍后重试。');
    throw error;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort',abort);
  }
}
async function query(id,values,signal) {
  if (id==='nq-ip') {
    const ip=validIp(values.ip);
    const data=await requestJson(source.ip+encodeURIComponent(ip),signal);
    if (data.success!==true || typeof data.country!=='string') throw Error(data.message ? `IP 查询失败：${String(data.message).slice(0,120)}` : 'IP 查询失败：服务未返回可信的归属地数据。');
    const connection=data.connection && typeof data.connection==='object' ? data.connection : {};
    const detail=typeof connection.isp==='string' && connection.isp.trim() ? `\n网络服务商：${connection.isp.slice(0,120)}` : '';
    const asn=typeof connection.asn==='number' && Number.isSafeInteger(connection.asn) && connection.asn>0 ? `\n自治系统：AS${connection.asn}` : '';
    return `IP：${ip}\n国家/地区：${data.country || '未知'}\n区域：${data.region || '未知'}\n城市：${data.city || '未知'}${detail}${asn}\n来源：ipwho.is。IP 归属地仅供参考，无法确定具体位置；所填 IP 已发送给第三方 ipwho.is。`;
  }
  if (id==='nq-fx') {
    const base=currency(values.base),quote=currency(values.quote),amount=Number(values.amount);
    if (!String(values.amount ?? '').trim() || !Number.isFinite(amount) || amount<=0 || amount>1e12) throw Error('金额须为大于 0 且不超过 1 万亿的数字。');
    if (base===quote) throw Error('请选择不同的源货币和目标货币。');
    const data=await requestJson(source.fx+base+'/'+quote,signal);
    const date=String(data.date || '');
    if (data.base!==base || data.quote!==quote || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(data.rate) || data.rate<=0) throw Error('汇率服务返回的数据不完整或货币对不匹配，未执行换算。');
    const converted=amount*data.rate;
    if (!Number.isFinite(converted)) throw Error('计算结果超出有效范围。');
    return `${amount.toLocaleString('zh-CN',{maximumFractionDigits:8})} ${base} ≈ ${converted.toLocaleString('zh-CN',{maximumFractionDigits:8})} ${quote}\n参考汇率：1 ${base} = ${data.rate} ${quote}\n反向参考汇率（由同一汇率计算）：1 ${quote} ≈ ${(1/data.rate).toPrecision(8)} ${base}\n汇率数据日期：${date}（服务只提供日期，不提供具体更新时间；参考汇率并非交易实时牌价）\n来源：Frankfurter。每次换算均重新请求；请求失败不会使用固定或过期汇率。`;
  }
  throw Error('未知工具：'+id);
}
window.newNetworkQueriesTool = (id,root) => {
  if (!catalog.some(item=>item[0]===id)) throw Error('未知工具：'+id);
  const panel=document.createElement('div');panel.className='extra network-queries';
  panel.innerHTML=id==='nq-ip'
    ? '<p>此查询会将您填写的 IP 地址发送给第三方 ipwho.is；归属地只表示大致位置。</p><label>IP 地址<input data-k="ip" placeholder="8.8.8.8" autocomplete="off"></label><button type="button" class="primary" data-run>查询归属地</button><label>结果<textarea data-result rows="7" readonly></textarea></label><output data-status role="status" aria-live="polite"></output>'
    : '<p>向 Frankfurter 获取最新公开参考汇率；参考汇率并非交易实时牌价。失败时不使用固定或过期汇率。</p><label>金额<input data-k="amount" type="number" min="0.00000001" step="any" value="100"></label><label>源货币代码<input data-k="base" value="USD" maxlength="3"></label><label>目标货币代码<input data-k="quote" value="CNY" maxlength="3"></label><button type="button" class="primary" data-run>获取汇率并换算</button><label>结果<textarea data-result rows="7" readonly></textarea></label><output data-status role="status" aria-live="polite"></output>';
  root.replaceChildren(panel);
  const result=panel.querySelector('[data-result]'),status=panel.querySelector('[data-status]'),button=panel.querySelector('[data-run]');
  let controller,serial=0,closed=false;
  button.onclick=async()=>{
    controller?.abort();controller=new AbortController();const current=++serial;
    result.value='';status.textContent='正在请求服务…';button.disabled=true;
    try {
      const fields=Object.fromEntries([...panel.querySelectorAll('[data-k]')].map(el=>[el.dataset.k,el.value]));
      const answer=await query(id,fields,controller.signal);
      if (!closed && current===serial) {result.value=answer;status.textContent='查询完成。';}
    } catch(error) {
      if (!closed && current===serial) {result.value='';status.textContent=error.message || '查询失败，请稍后重试。';}
    } finally {if (!closed && current===serial) button.disabled=false;}
  };
  panel.querySelectorAll('[data-k]').forEach(field=>field.addEventListener('input',()=>{controller?.abort();serial++;button.disabled=false;result.value='';status.textContent='输入已更改，请重新查询。';}));
  return()=>{closed=true;serial++;controller?.abort();panel.remove();};
};
})();
