(() => {
  'use strict';
  // Curated reversible character pairs. Context-sensitive words take priority; other Han characters remain unchanged.
  const pairs = ['汉漢','语語','书書','车車','门門','风風','云雲','电電','国國','学學','习習','爱愛','体體','会會','开開','关關','时時','间間','东東','马馬','鱼魚','鸟鳥','龙龍','后後','发發','头頭','里裡','台臺','面麵','网網','线線','见見','说說','话話','长長','儿兒','们們','妈媽','这這','个個','来來','过過','进進','对對','为為','乐樂','声聲','画畫','节節','简簡','转轉','换換','测測','试試','码碼','数數','机機','读讀','写寫','报報','纸紙','问問','题題','计計','算算'];
  const phrases = [['头发','頭髮'],['理发','理髮'],['发展','發展'],['后来','後來'],['皇后','皇后'],['里面','裡面'],['面条','麵條'],['面包','麵包'],['台湾','臺灣'],['快乐','快樂']];
  const simp = new Map(pairs.map(p => [p[0], p[1]]));
  const trad = new Map(pairs.map(p => [p[1], p[0]]));
  // Ambiguous one-character mappings are intentionally excluded in reverse direction.
  for (const c of ['後','發','裡','麵']) trad.delete(c);
  const convertHan = (text, direction) => {
    const map = direction === 's2t' ? simp : trad;
    const dictionary = direction === 's2t' ? phrases : phrases.map(([a,b]) => [b,a]);
    const entries = [...dictionary].sort((a,b) => b[0].length-a[0].length);
    let output = '';
    for (let i=0; i<text.length;) {
      const match = entries.find(([source]) => text.startsWith(source,i));
      if (match) { output += match[1]; i += match[0].length; }
      else { output += map.get(text[i]) || text[i]; i++; }
    }
    return output;
  };
  // Single-character pronunciations only: no automatic polyphonic or word-level disambiguation.
  const pinyin = Object.fromEntries('你:nǐ 好:hǎo 我:wǒ 是:shì 中:zhōng 国:guó 人:rén 民:mín 汉:hàn 字:zì 文:wén 语:yǔ 学:xué 生:shēng 老:lǎo 师:shī 天:tiān 地:dì 大:dà 小:xiǎo 上:shàng 下:xià 水:shuǐ 火:huǒ 山:shān 月:yuè 日:rì 年:nián 春:chūn 夏:xià 秋:qiū 冬:dōng 北:běi 京:jīng 海:hǎi 爱:ài 家:jiā 朋:péng 友:yǒu 新:xīn 书:shū 车:chē 马:mǎ 龙:lóng 猫:māo 狗:gǒu 一:yī 二:èr 三:sān 四:sì 五:wǔ 六:liù 七:qī 八:bā 九:jiǔ 十:shí 零:líng'.split(' ').map(item=>item.split(':')));
  const toPinyin = text => [...text].map(c => pinyin[c] || c).join(' ').replace(/ +([,，。.!！?？;；])/g,'$1');
  const monthNames = ['','正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','冬月','腊月'];
  const lunarFormatter = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', {timeZone:'UTC', year:'numeric', month:'long', day:'numeric'});
  const DAY = 86400000, MIN = Date.UTC(1900,0,1), MAX = Date.UTC(2100,11,31);
  const iso = ms => new Date(ms).toISOString().slice(0,10);
  const parseIso = s => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!match) throw Error('请输入 YYYY-MM-DD 格式的公历日期。');
    const ms = Date.UTC(+match[1], +match[2]-1, +match[3]);
    if (ms<MIN || ms>MAX || iso(ms)!==s) throw Error('公历日期必须有效且处于 1900-01-01 至 2100-12-31。');
    return ms;
  };
  const lunarParts = ms => {
    const parts = Object.fromEntries(lunarFormatter.formatToParts(new Date(ms)).map(({type,value})=>[type,value]));
    const leap = parts.month.startsWith('闰');
    const name = leap ? parts.month.slice(1) : parts.month;
    let month = monthNames.indexOf(name);
    if (month<0 && name==='十一月') month=11;
    if (month<0 && name==='十二月') month=12;
    const year = Number(parts.relatedYear), day=Number(parts.day);
    if (!Number.isInteger(year) || month<1 || !Number.isInteger(day) || day<1 || day>30) throw Error('此环境的 Intl 农历数据无法解析该日期。');
    return {year,month,day,leap};
  };
  const solarToLunar = date => lunarParts(parseIso(date));
  const lunarToSolar = (year,month,day,leap=false) => {
    if (![year,month,day].every(Number.isInteger) || year<1900 || year>2100 || month<1 || month>12 || day<1 || day>30 || typeof leap!=='boolean') throw Error('农历年份需为 1900–2100，月份 1–12，日期 1–30。');
    // The relatedYear is the Gregorian year in which lunar New Year occurs.
    for (let ms=Math.max(MIN, Date.UTC(year,0,1)); ms<=Math.min(MAX,Date.UTC(year+1,2,31)); ms+=DAY) {
      const actual=lunarParts(ms);
      if (actual.year===year && actual.month===month && actual.day===day && actual.leap===leap) return iso(ms);
    }
    throw Error('无对应公历日期：该农历日期不存在，或对应公历超出 1900–2100。');
  };
  const dots = '⠁⠃⠉⠙⠑⠋⠛⠓⠊⠚⠅⠇⠍⠝⠕⠏⠟⠗⠎⠞⠥⠧⠺⠭⠽⠵';
  const letters = Object.fromEntries([...dots].map((v,i)=>[String.fromCharCode(97+i),v]));
  const punctuation = {' ':' ','\n':'\n',',':'⠂',';':'⠆',':':'⠒','.':'⠲','!':'⠖','?':'⠦','-':'⠤',"'":'⠄'};
  const braille = text => {
    let result='', numeric=false;
    for (const c of text) {
      if (/[0-9]/.test(c)) { if (!numeric) result+='⠼'; result+=letters[c==='0'?'j':String.fromCharCode(96+Number(c))]; numeric=true; }
      else { if (numeric && /[a-jA-J]/.test(c)) result+='⠰'; numeric=false; if (/[A-Z]/.test(c)) result+='⠠'; result += letters[c.toLowerCase()] || punctuation[c] || c; }
    }
    return result;
  };
  const catalog = [
    ['hanconvert','简繁转换（精选词表）','文本','繁','#7c5cff','仅转换内置常见字与词；歧义词须核对'],
    ['pinyinsmall','拼音转换（常见字）','文本','拼','#2aa198','内置常见单字读音；多音字不按上下文辨别'],
    ['chinesecalendar','农历公历互转','日期时间','历','#d18931','Intl 中国历法，公历有效区间 1900–2100'],
    ['brailleascii','英语盲文转换','文本','⠿','#5674b9','英文一级盲文编码，含数字与常用标点']
  ];
  window.newLocaleCodeCatalog = catalog;
  const shell = (root, html) => { const panel=document.createElement('div'); panel.className='extra locale-code-tool'; panel.innerHTML=html; root.replaceChildren(panel); return panel; };
  window.newLocaleCodeTool = (id,root) => {
    let panel;
    if (id==='hanconvert' || id==='pinyinsmall' || id==='brailleascii') {
      const info = id==='hanconvert' ? `内置 ${pairs.length} 个精选单字对及 ${phrases.length} 个词组；其他字原样保留，歧义转换不保证通用。` : id==='pinyinsmall' ? `内置 ${Object.keys(pinyin).length} 个常见汉字单字读音；未收录文字原样保留，多音字不辨词。` : '仅转换英文字母、数字、空格、换行及 , ; : . ! ? - 及英文撇号；其他字符原样保留。';
      panel=shell(root,`<p data-note></p><label>输入文本<textarea data-input rows="5"></textarea></label>${id==='hanconvert'?'<label>方向<select data-direction><option value="s2t">简体转繁体</option><option value="t2s">繁体转简体</option></select></label>':''}<label>结果<textarea data-output rows="5" readonly></textarea></label><div class="more-actions"><button class="primary" data-run>转换</button></div><output data-status></output>`);
      const input=panel.querySelector('[data-input]'), output=panel.querySelector('[data-output]'), status=panel.querySelector('[data-status]');
      panel.querySelector('[data-note]').textContent=info;
      panel.querySelector('[data-run]').onclick=()=>{ if(!input.value || input.value.length>10000){output.value='';status.textContent='请输入不超过 10000 个 UTF-16 字符的文本。';return;} output.value=id==='hanconvert'?convertHan(input.value,panel.querySelector('[data-direction]').value):id==='pinyinsmall'?toPinyin(input.value):braille(input.value);status.textContent='已转换；未收录字符原样保留。'; };
    } else if (id==='chinesecalendar') {
      panel=shell(root,'<p>使用浏览器 Intl 中国历法数据。公历仅支持 1900-01-01 至 2100-12-31；超界或不存在的农历日期会报错。</p><label>方向<select data-direction><option value="solar">公历转农历</option><option value="lunar">农历转公历</option></select></label><label>公历日期 YYYY-MM-DD<input data-solar placeholder="2024-02-10"></label><label>农历年<input data-year type="number" min="1900" max="2100" value="2024"></label><label>农历月<input data-month type="number" min="1" max="12" value="1"></label><label>农历日<input data-day type="number" min="1" max="30" value="1"></label><label><input data-leap type="checkbox"> 闰月</label><label>结果<input data-output readonly></label><div class="more-actions"><button class="primary" data-run>转换</button></div><output data-status></output>');
      const $=selector=>panel.querySelector(`[data-${selector}]`);
      $('run').onclick=()=>{try{ $('output').value=$('direction').value==='solar' ? (()=>{const v=solarToLunar($('solar').value.trim());return `${v.year}年${v.leap?'闰':''}${monthNames[v.month]}${v.day}日`;})() : lunarToSolar(Number($('year').value),Number($('month').value),Number($('day').value),$('leap').checked); $('status').textContent='转换成功。'; } catch(error){$('output').value='';$('status').textContent=error.message;} };
    }
    return panel ? () => panel.remove() : () => {};
  };
  // Pure entry points exposed for isolated offline tests.
  window.newLocaleCodeInternals = Object.freeze({convertHan,toPinyin,solarToLunar,lunarToSolar,braille});
})();
