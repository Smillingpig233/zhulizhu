(() => {
  'use strict';
  const key='zhulizhu.personal';
  const favoritesKey='xiaoqiji.favorites';
  const undoKey=key+'.beforeImport';
  const themes={auto:'跟随系统',sun:'浅色',moon:'深色'};
  const limit=512*1024;
  const fail=message=>{ throw Error(message); };
  const equal=(left,right)=>JSON.stringify(left)===JSON.stringify(right);
  function load(name,fallback) {
    try {return JSON.parse(localStorage.getItem(name)) ?? fallback;} catch {return fallback;}
  }
  // 一次写入涉及多个独立的设置项。写入前保留原文，容量受限时回滚已写入的项。
  function commit(entries) {
    const previous=[];
    try {
      for (const [name,value] of entries) {
        const raw=localStorage.getItem(name), serialized=JSON.stringify(value);
        if (raw===serialized) continue;
        localStorage.setItem(name,serialized);
        previous.push([name,raw]);
      }
    } catch {
      let restored=true;
      for (const [name,raw] of previous.reverse()) {
        try { if (raw===null) localStorage.removeItem(name); else localStorage.setItem(name,raw); }
        catch { restored=false; }
      }
      fail(restored?'未保存。请检查浏览器的本地存储权限或剩余空间。':'部分设置未能恢复，请检查浏览器的本地存储空间。');
    }
  }
  function exact(obj,keys) {
    if (!obj || Array.isArray(obj) || typeof obj!=='object' || Object.keys(obj).length!==keys.length ||
        !keys.every(k=>Object.hasOwn(obj,k))) fail('设置文件的字段不完整或格式不正确。');
  }
  function validName(name) {
    return typeof name==='string' && name.length>0 && name.length<=24 && name===name.trim() &&
      !/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/.test(name) &&
      !['全部','未分组'].includes(name);
  }
  function ids(values,allowed) {
    if (!Array.isArray(values) || values.length>1000 || new Set(values).size!==values.length ||
        !values.every(id=>typeof id==='string' && /^[a-z0-9_-]{1,80}$/i.test(id))) fail('工具列表中有无效或重复的项目。');
    if (allowed && !values.every(id=>allowed.has(id))) fail('部分工具在当前目录中不可用。请检查版本或刷新页面后重试。');
  }
  function validateLayout(layout,allowed) {
    exact(layout,['home','groups']);
    ids(layout.home,allowed);
    if (!layout.home.length) fail('首页至少需要一个工具。');
    if (!Array.isArray(layout.groups) || layout.groups.length>32) fail('最多支持 32 个收藏分组。');
    const seen=new Set();
    for (const group of layout.groups) {
      exact(group,['name','ids']);
      if (!validName(group.name) || seen.has(group.name)) fail('收藏分组名称无效或重复。');
      seen.add(group.name);
      ids(group.ids,allowed);
    }
    return layout;
  }
  function validate(data,allowed) {
    exact(data,['app','version','home','groups','favorites','theme','list','folded']);
    if (data.app!=='zhulizhu' || data.version!==1) fail('请选择当前版本助理猪导出的设置文件。');
    if (typeof data.theme!=='string' || !Object.hasOwn(themes,data.theme) ||
        typeof data.list!=='boolean' || typeof data.folded!=='boolean') fail('主题或视图参数不正确。');
    validateLayout({home:data.home,groups:data.groups},allowed);
    ids(data.favorites,allowed);
    const fav=new Set(data.favorites);
    if (data.groups.some(group=>group.ids.some(id=>!fav.has(id)))) fail('分组中包含未收藏的工具。');
    return data;
  }

  function element(tag,cls,text) {
    const node=document.createElement(tag);
    if (cls) node.className=cls;
    if (text!==undefined) node.textContent=text;
    return node;
  }
  function button(text,click,cls) {
    const node=element('button',cls,text);
    node.type='button';
    node.onclick=click;
    return node;
  }
  function field(type,label) {
    const input=element('input');
    input.type=type;
    input.placeholder=label;
    input.setAttribute('aria-label',label);
    return input;
  }
  function taggedButton(label,symbol,action,cls) {
    const b=button(symbol,action,cls);
    b.setAttribute('aria-label',label);
    b.title=label;
    return b;
  }
  function option(value,label) {
    const node=element('option','',label);
    node.value=String(value);
    return node;
  }
  const hint=text=>element('p','pdHint',text);
  const copy=layout=>({home:[...layout.home],groups:layout.groups.map(g=>({name:g.name,ids:[...g.ids]}))});

  window.createPersonalDesk=({tools,core,fav,savedFav,redraw,matchScore,normalize,applyView})=>{
    const get=id=>document.getElementById(id);
    const entry=get('customize'),filters=get('favoriteGroups'),dialog=get('personalDialog');
    const catalog=new Map(tools.map(([id,name,group])=>[id,{name:name.replace(/\s*\(\.(docx|xlsx)\)/gi,'').replace(/→/g,'转'),group}]));
    const name=id=>catalog.get(id)?.name || id+'（暂不可用）';
    const defaults={home:[...core],groups:[]};
    let layout, invalid=false;
    function refresh() {
      try {
        layout=validateLayout(JSON.parse(localStorage.getItem(key)) ?? defaults);
        invalid=false;
      } catch {layout=defaults;invalid=true;}
      if (!layout.groups.length || (selected!=='未分组' && !layout.groups.some(g=>g.name===selected))) selected='';
    }
    let selected='', page='', draft, before, panel, status, save, tabs, tab, preview, readVersion=0;
    refresh();
    let editGroup=0, query='', section='', dragged='';
    const home=()=>{
      const available=layout.home.filter(id=>catalog.has(id));
      return available.length ? available : core.filter(id=>catalog.has(id));
    };
    const includes=id=>fav.has(id) && (!selected || (selected==='未分组' ?
      !layout.groups.some(group=>group.ids.includes(id)) :
      !!layout.groups.find(group=>group.name===selected)?.ids.includes(id)));

    function show(category,searching) {
      page=category;
      entry.hidden=!!searching || !['常用','我的收藏'].includes(category);
      entry.textContent=category==='我的收藏'?'管理分组':'自定义首页';
      entry.setAttribute('aria-haspopup','dialog');
      filters.hidden=category!=='我的收藏' || !!searching || !layout.groups.length;
      if (filters.hidden) return;
      if (selected && selected!=='未分组' && !layout.groups.some(g=>g.name===selected)) selected='';
      const chips=[['',fav.size],...layout.groups.map(g=>[g.name,g.ids.filter(id=>fav.has(id)).length]),
        ['未分组',[...fav].filter(id=>!layout.groups.some(g=>g.ids.includes(id))).length]];
      filters.replaceChildren();
      for (const [label,n] of chips) {
        const chip=button((label || '全部')+' · '+n,()=>{
          selected=label;
          redraw();
          filters.querySelector('[aria-pressed=true]')?.focus();
        });
        chip.setAttribute('aria-pressed',String(selected===label));
        filters.append(chip);
      }
    }

    function report(message='',error=false) {
      status.textContent=message;
      status.className=error?'pdError':'';
    }
    function cleanLayout(favorites=savedFav) {
      const value=copy(layout);
      for (const group of value.groups) group.ids=group.ids.filter(id=>favorites.has(id));
      return value;
    }
    function snapshot() {
      refresh();
      const favorites=load(favoritesKey,[...savedFav]);
      ids(favorites);
      return validate({
        app:'zhulizhu',version:1,...cleanLayout(new Set(favorites)),favorites,
        theme:load('zhulizhu.theme','auto'),list:load('zhulizhu.list',false),folded:load('zhulizhu.folded',false)
      });
    }
    function close() {
      if (!equal(draft,before) && !window.confirm('放弃本次还没保存的调整？')) return;
      dialog.close();
    }
    function saveLayout() {
      try {
        // Merge independent edits, without losing a newer change to the same section.
        refresh();
        const next=cleanLayout();
        for (const part of ['home','groups']) {
          if (equal(draft[part],before[part])) continue;
          if (!equal(next[part],before[part]) && !equal(next[part],draft[part])) {
            fail('其他标签页已修改同一项，本次未保存。请取消后重新打开设置。');
          }
          next[part]=draft[part];
        }
        validateLayout(next);
        if (!next.home.some(id=>catalog.has(id))) fail('首页至少需要一个可用工具。');
        commit([[key,next]]);
        layout=copy(next);
      } catch (error) {report(error.message,true);return;}
      invalid=false;
      if (!layout.groups.length || (selected!=='未分组' && !layout.groups.some(g=>g.name===selected))) selected='';
      dialog.close();
      redraw();
    }
    function switchTo(next) {
      readVersion++;
      preview=null;
      dragged='';
      tab=next;
      for (const [key,control] of tabs) control.setAttribute('aria-pressed',String(key===tab));
      panel.replaceChildren();
      panel.scrollTop=0;
      save.hidden=tab==='backup';
      report(invalid?'已显示默认首页。保存后会替换无法读取的旧布局。':'',invalid);
      if (tab==='home') renderHome();
      if (tab==='groups') renderGroups();
      if (tab==='backup') renderBackup();
    }
    entry.onclick=()=>{
      refresh();
      before=cleanLayout();
      draft=copy(before);
      editGroup=Math.max(0,draft.groups.findIndex(g=>g.name===selected));
      query=section=dragged='';
      dialog.replaceChildren();
      dialog.setAttribute('aria-labelledby','pdTitle');
      const head=element('div','pdHead');
      const title=element('h2','','个性化工作台');
      title.id='pdTitle';
      head.append(title,taggedButton('关闭设置','×',close,'pdClose'));
      const nav=element('div','pdTabs');
      tabs=new Map();
      for (const [key,label] of [['home','首页工具'],['groups','收藏分组'],['backup','备份与恢复']]) {
        const chip=button(label,()=>switchTo(key));
        tabs.set(key,chip);
        nav.append(chip);
      }
      panel=element('div','pdPanel');
      const footer=element('div','pdFooter');
      status=element('span');
      status.setAttribute('role','status');
      save=button('保存更改',saveLayout,'pdPrimary');
      footer.append(status,button('取消',close),save);
      dialog.append(head,nav,panel,footer);
      switchTo(page==='我的收藏'?'groups':'home');
      dialog.showModal();
    };
    dialog.oncancel=e=>{e.preventDefault();close();};
    dialog.onclose=()=>{if (!dialog.open) {readVersion++;preview=null;dialog.replaceChildren();}};

    function renderHome() {
      const toolbar=element('div','pdToolbar');
      const search=field('search','搜索要添加的工具');
      search.value=query;
      const category=element('select');
      category.setAttribute('aria-label','筛选可添加的工具');
      category.append(option('','全部分类'),option('*','我的收藏'));
      for (const item of new Set(tools.map(tool=>tool[2]))) category.append(option(item,item));
      category.value=section;
      toolbar.append(search,category);
      const chosen=element('div','pdList'),others=element('div','pdList');
      const summary=element('h3'),results=element('h3');
      const reset=button('恢复默认',()=>{
        draft.home=[...core];
        update();
        report('已恢复默认顺序，保存后生效。');
      },'pdPlain');
      const left=element('section','pdColumn'),right=element('section','pdColumn');
      const caption=element('div','pdCaption');
      caption.append(summary,reset);
      left.append(caption,chosen);
      right.append(results,others);
      const columns=element('div','pdColumns');
      columns.append(left,right);
      panel.append(hint('拖动首页工具排序，也可用上下按钮或 Alt + ↑ / ↓ 移动。'),toolbar,columns);

      function move(id,to,action) {
        const from=draft.home.indexOf(id);
        if (from<0 || to<0 || to>=draft.home.length || from===to) return;
        draft.home.splice(from,1);
        draft.home.splice(to,0,id);
        update(false);
        const controls=chosen.children[to].querySelectorAll('button');
        const focus=controls[action]?.disabled ? controls[1-action] : controls[action];
        focus?.focus({preventScroll:true});
        chosen.children[to].scrollIntoView?.({block:'nearest'});
        report(name(id)+' 已移到第 '+(to+1)+' 位。');
      }
      function update(refreshOptions=true) {
        const current=draft.home;
        summary.textContent='已选 · '+current.length;
        chosen.replaceChildren();
        current.forEach((id,index)=>{
          const row=element('div','pdItem');
          row.draggable=true;
          const handle=element('span','pdGrip');
          handle.setAttribute('aria-hidden','true');
          const up=taggedButton('上移 '+name(id),'↑',()=>move(id,index-1,0));
          const down=taggedButton('下移 '+name(id),'↓',()=>move(id,index+1,1));
          up.disabled=index===0;
          down.disabled=index===current.length-1;
          const remove=taggedButton('移出首页 '+name(id),'−',()=>{
            current.splice(index,1);
            update();
            chosen.children[Math.min(index,current.length-1)]?.querySelector('button:last-child')?.focus();
            report(name(id)+' 已移出首页。');
          });
          row.append(handle,element('span','pdName',name(id)),up,down,remove);
          row.onkeydown=e=>{
            if (!e.altKey || !['ArrowUp','ArrowDown'].includes(e.key)) return;
            e.preventDefault();
            const direction=e.key==='ArrowUp'?-1:1;
            move(id,index+direction,direction<0?0:1);
          };
          row.ondragstart=e=>{
            dragged=id;
            e.dataTransfer.setData('text/plain',id);
            e.dataTransfer.effectAllowed='move';
            row.classList.add('pdMoving');
          };
          row.ondragover=e=>{
            if (!dragged || dragged===id) return;
            e.preventDefault();
            e.dataTransfer.dropEffect='move';
            row.classList.add(current.indexOf(dragged)<index?'pdBelow':'pdAbove');
          };
          row.ondragleave=e=>{if (!row.contains(e.relatedTarget)) row.classList.remove('pdBelow','pdAbove');};
          row.ondrop=e=>{
            e.preventDefault();
            if (dragged) move(dragged,index,0);
            dragged='';
          };
          row.ondragend=()=>{
            dragged='';
            row.classList.remove('pdMoving');
            for (const child of chosen.children) child.classList.remove('pdBelow','pdAbove');
          };
          chosen.append(row);
        });
        if (!current.length) chosen.append(hint('请选择至少一个首页工具。'));
        if (refreshOptions) renderOptions();
      }
      function renderOptions() {
        const needle=normalize ? normalize(query) : query.trim().toLowerCase();
        const list=[];
        for (const [id,item] of catalog) {
          if (draft.home.includes(id) || (section==='*' ? !fav.has(id) : section && item.group!==section)) continue;
          const score=!needle ? 1 : matchScore ? matchScore(id,needle) : Number(item.name.toLowerCase().includes(needle));
          if (score) list.push({id,score});
        }
        list.sort((a,b)=>b.score-a.score);
        results.textContent='可添加 · '+list.length;
        others.replaceChildren();
        if (!list.length) others.append(hint('没有可添加的工具，试试其他关键词或分类。'));
        list.forEach(({id},index)=>{
          const add=button('',()=>{
            draft.home.push(id);
            update();
            chosen.scrollTop=chosen.scrollHeight;
            (others.children[Math.min(index,list.length-2)] || search).focus({preventScroll:true});
            report(name(id)+' 已添加到首页末尾。');
          },'pdAdd');
          add.setAttribute('aria-label','添加 '+name(id));
          add.append(element('span','pdName',name(id)),element('small','',catalog.get(id).group),element('span','pdPlus','+'));
          others.append(add);
        });
      }
      search.oninput=()=>{query=search.value;others.scrollTop=0;renderOptions();};
      category.onchange=()=>{section=category.value;others.scrollTop=0;renderOptions();};
      update();
    }

    function renderGroups() {
      panel.replaceChildren();
      const select=element('select'),input=field('text','输入分组名，最多 24 个字');
      input.maxLength=24;
      select.setAttribute('aria-label','选择要管理的分组');
      draft.groups.forEach((group,index)=>select.append(option(index,group.name)));
      select.append(option(-1,'＋ 新建分组'));
      const group=draft.groups[editGroup];
      select.value=String(group?editGroup:-1);
      select.onchange=()=>{editGroup=Number(select.value);renderGroups();};
      input.value=group?.name || '';
      function submitName() {
        const value=input.value.trim();
        if (!validName(value)) {report('请输入 1–24 个字，不能使用“全部”或“未分组”。',true);return;}
        if (draft.groups.some(item=>item!==group && item.name===value)) {report('这个分组名已存在。',true);return;}
        if (group) group.name=value;
        else {
          if (draft.groups.length>=32) {report('最多可创建 32 个分组。',true);return;}
          draft.groups.push({name:value,ids:[]});
          editGroup=draft.groups.length-1;
        }
        renderGroups();
        report(group?'已更新分组名。':'已创建分组，请在下方勾选收藏。');
      }
      input.onkeydown=e=>{if (!e.isComposing && e.key==='Enter') {e.preventDefault();submitName();}};
      const edit=element('div','pdGroupEdit');
      edit.append(input,button(group?'重命名':'创建',submitName));
      const title=element('div','pdToolbar');
      title.append(select);
      if (group) {
        title.append(button('新建分组',()=>{editGroup=-1;renderGroups();}));
        edit.append(button('删除',()=>{
          if (!window.confirm('删除分组“'+group.name+'”？其中的收藏仍会保留。')) return;
          draft.groups.splice(editGroup,1);
          editGroup=0;
          renderGroups();
          report('分组已移除，保存后生效。');
        },'pdDelete'));
      }
      panel.append(hint('同一个工具可以加入多个分组。删除分组会保留原有收藏。'),title,edit);
      if (!group) {
        panel.append(hint('例如「每周报表」「图片处理」「学习」。'));
        input.focus();
        return;
      }
      if (!fav.size) {panel.append(hint('还没有收藏。先保存分组，再点工具卡片上的星标添加收藏。'));return;}
      const members=element('div','pdMembers');
      const count=element('h3');
      const refresh=()=>{count.textContent='已分入 '+group.ids.filter(id=>fav.has(id)).length+' / '+fav.size+' 个收藏';};
      for (const id of fav) {
        const label=element('label');
        const check=element('input');
        check.type='checkbox';
        check.checked=group.ids.includes(id);
        check.onchange=()=>{
          if (check.checked) group.ids.push(id);
          else group.ids=group.ids.filter(value=>value!==id);
          refresh();
        };
        label.append(check,element('span','',name(id)));
        members.append(label);
      }
      refresh();
      panel.append(count,members);
    }

    function exportSettings() {
      try {
        const settings=snapshot();
        const blob=new Blob([JSON.stringify(settings)],{type:'application/json'});
        if (blob.size>limit) fail('设置过多，请减少分组后再试。');
        const link=element('a');
        link.href=URL.createObjectURL(blob);
        link.download='助理猪设置-'+new Date().toISOString().slice(0,10)+'.json';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
        report('已生成设置文件，请查看浏览器下载记录。');
      } catch (error) {report(error.message,true);}
    }
    function applySettings(data) {
      const value={home:data.home,groups:data.groups};
      try {
        const current=snapshot();
        commit([[undoKey,current],[key,value],[favoritesKey,data.favorites],['zhulizhu.theme',data.theme],
          ['zhulizhu.list',data.list],['zhulizhu.folded',data.folded]]);
      } catch (error) {report(error.message,true);return;}
      invalid=false;
      layout=value;
      selected='';
      savedFav.clear();
      fav.clear();
      for (const id of data.favorites) {
        savedFav.add(id);
        if (catalog.has(id)) fav.add(id);
      }
      dialog.close();
      if (applyView) applyView({theme:data.theme,list:data.list,folded:data.folded});
      else if (window.location?.reload) window.location.reload();
      redraw();
    }
    function renderBackup() {
      if (!equal(draft,before)) {
        panel.append(hint('首页或分组还有未保存的更改。请先保存更改，或取消后重新打开设置。'));
        save.hidden=false;
        return;
      }
      panel.append(hint('包含首页工具和顺序、收藏及分组、主题、列表视图和侧栏状态。文件、输入内容和最近使用记录均不会导出。'));
      const actions=element('div','pdActions');
      const file=field('file','选择助理猪设置文件');
      file.hidden=true;
      file.accept='.json,application/json';
      actions.append(button('导出设置',exportSettings),button('导入设置',()=>file.click()),file);
      const summary=element('div','pdPreview');
      summary.hidden=true;
      function display(candidate,undo=false) {
        const data=validate(candidate,catalog);
        preview=data;
        summary.replaceChildren();
        summary.hidden=false;
        const names=data.groups.map(g=>g.name).join('、');
        summary.append(
          element('h3','',undo?'上次导入前的设置':'确认导入内容'),
          element('p','',data.home.length+' 个首页工具 · '+data.favorites.length+' 个收藏 · '+data.groups.length+' 个分组'),
          element('p','','首页顺序：'+data.home.slice(0,6).map(name).join('、')+(data.home.length>6?'…':'')),
          element('p','','分组：'+(names || '无')),
          element('p','',themes[data.theme]+' · '+(data.list?'列表视图':'卡片视图')+' · 侧栏'+(data.folded?'收起':'展开')),
          hint('确认后将替换以上设置，当前设置会在本机保留一份，可在此恢复。'),
          button(undo?'确认恢复':'确认导入',()=>{if (preview===data) applySettings(data);},'pdPrimary')
        );
        report();
      }
      const undo=load(undoKey,null);
      if (undo) actions.append(button('恢复上次导入前的设置',()=>{
        readVersion++;
        preview=null;
        summary.hidden=true;
        try {display(undo,true);} catch (error) {report(error.message,true);}
      }));
      file.onchange=async()=>{
        const source=file.files?.[0];
        if (!source) return;
        file.value='';
        const version=++readVersion;
        preview=null;
        summary.hidden=true;
        try {
          if (source.size>limit) fail('设置文件不能超过 512 KB。');
          const text=await source.text();
          if (version!==readVersion || !dialog.open) return;
          display(JSON.parse(text));
        } catch (error) {
          if (version===readVersion) report(error instanceof SyntaxError?'无法读取设置，请使用有效的 JSON 文件。':error.message,true);
        }
      };
      panel.append(actions,hint('支持助理猪导出的 JSON 文件，最大 512 KB。导入前可预览。'),summary);
    }
    return {home,show,includes,refresh};
  };
})();
