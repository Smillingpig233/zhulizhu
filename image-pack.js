(() => {
  'use strict';
  window.imagePackCatalog = [
    ['imgformat','图片格式转换','图片','⇥','#d8e9dc','在 PNG、JPEG、WebP 之间转换图片。'],
    ['imggray','图片黑白化','图片','◑','#deded8','调整黑白程度并导出 PNG。'],
    ['imgflip','图片翻转','图片','⇋','#d9e7ec','水平或垂直翻转图片。'],
    ['imgrotate','图片旋转','图片','↻','#e8e0cf','按 90°、180° 或 270° 旋转。'],
    ['imgpixel','像素画效果','图片','▦','#e4dded','调整像素块大小，制作马赛克风格。'],
    ['imgbright','图片亮度调整','图片','☼','#f5e2b8','调整亮度并导出新图片。'],
    ['imgwatermark','图片文字水印','图片','✎','#e8d8d1','在图片角落添加自定义文字。'],
    ['imground','图片圆角','图片','◩','#d8e9dc','裁剪圆角，透明区域保留为 PNG。']
  ];
  const defs = {
    imgformat: '<label>导出格式<select data-format><option value="image/png">PNG（保留透明）</option><option value="image/jpeg">JPEG（白色背景）</option><option value="image/webp">WebP</option></select></label>',
    imggray: '<label>黑白程度 <output data-value>100%</output><input data-level type="range" min="0" max="100" value="100"></label>',
    imgflip: '<label>翻转方式<select data-flip><option value="horizontal">水平翻转</option><option value="vertical">垂直翻转</option></select></label>',
    imgrotate: '<label>旋转角度<select data-degrees><option value="90">顺时针 90°</option><option value="180">旋转 180°</option><option value="270">顺时针 270°</option></select></label>',
    imgpixel: '<label>像素块大小 <output data-value>12 px</output><input data-level type="range" min="2" max="64" value="12"></label>',
    imgbright: '<label>亮度 <output data-value>+20%</output><input data-level type="range" min="-80" max="100" value="20"></label>',
    imgwatermark: '<label>水印文字<input data-text type="text" maxlength="80" value="助理猪" placeholder="输入水印内容"></label><label>位置<select data-position><option value="right">右下角</option><option value="left">左下角</option><option value="center">中间</option></select></label>',
    imground: '<label>圆角比例 <output data-value>15%</output><input data-level type="range" min="0" max="50" value="15"></label>'
  };
  window.imagePackTool = (id, root) => {
    if (!Object.hasOwn(defs,id)) throw new Error('未知图片工具');
    root.innerHTML = `<div class="extra image-pack"><label>选择图片<input data-file type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"></label><small>本机处理 JPG、PNG、WebP，最大 1600 万像素。</small>${defs[id]}<button type="button" class="primary" data-run disabled>生成图片</button><p data-status role="status">请选择一张图片。</p><div class="image-compare"><figure data-before hidden><figcaption>原图</figcaption><img alt="原图预览"></figure><figure data-after hidden><figcaption>处理后</figcaption><img alt="结果预览"></figure></div><div data-result></div></div>`;
    const get = name => root.querySelector(`[data-${name}]`), file=get('file'), run=get('run'), status=get('status');
    let image=null, source=null, srcURL='', resultURL='', revision=0, closed=false;
    const clearResult=()=>{revision++;if(resultURL)URL.revokeObjectURL(resultURL);resultURL='';get('result').replaceChildren();get('after').hidden=true;get('after').querySelector('img').removeAttribute('src');};
    const resetSource=()=>{image=null;source=null;if(srcURL)URL.revokeObjectURL(srcURL);srcURL='';get('before').hidden=true;get('before').querySelector('img').removeAttribute('src');run.disabled=true;};
    const update=()=>{clearResult();const level=get('level');if(level){get('value').textContent=id==='imgpixel'?`${level.value} px`:`${id==='imgbright'&&Number(level.value)>0?'+':''}${level.value}%`;}if(image)status.textContent='设置已更新，可生成图片。';};
    for(const control of root.querySelectorAll('input:not([type=file]),select')){control.addEventListener('input',update);control.addEventListener('change',update);}
    file.onchange=async()=>{
      clearResult();resetSource();const f=file.files?.[0];if(!f){status.textContent='请选择一张图片。';return;}
      if(!/\.(png|jpe?g|webp)$/i.test(f.name)&&!/^image\/(png|jpeg|webp)$/.test(f.type)){status.textContent='请选择 PNG、JPEG 或 WebP 图片。';return;}
      // Output settings can change while the original is still decoding.
      source=f;const url=srcURL=URL.createObjectURL(f);status.textContent='正在读取图片…';
      try{const loaded=new Image();loaded.src=url;await loaded.decode();if(closed||srcURL!==url)return;
        if(!loaded.naturalWidth||loaded.naturalWidth*loaded.naturalHeight>16000000)throw Error('图片超过 1600 万像素，请使用更小的图片。');
        image=loaded;get('before').querySelector('img').src=srcURL;get('before').hidden=false;run.disabled=false;status.textContent=`已读取 ${loaded.naturalWidth} × ${loaded.naturalHeight} 像素，${Math.round(f.size/1024)} KB。`;
      }catch(err){if(closed||srcURL!==url)return;resetSource();status.textContent=err.message||'无法读取图片，请换一张重试。';}
    };
    run.onclick=async()=>{
      if(!image||run.disabled)return;clearResult();const token=revision;run.disabled=true;file.disabled=true;status.textContent='正在处理图片…';
      const iw=image.naturalWidth,ih=image.naturalHeight, angle=id==='imgrotate'?Number(get('degrees').value):0;
      const canvas=document.createElement('canvas');canvas.width=angle%180?ih:iw;canvas.height=angle%180?iw:ih;
      try{
        const ctx=canvas.getContext('2d');if(!ctx)throw Error('画布创建失败。');
        const w=canvas.width,h=canvas.height;
        if(id==='imgformat'&&get('format').value==='image/jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);}
        if(id==='imgrotate'){ctx.translate(w/2,h/2);ctx.rotate(angle*Math.PI/180);ctx.drawImage(image,-iw/2,-ih/2);}
        else if(id==='imgflip'){const horizontal=get('flip').value==='horizontal';ctx.translate(horizontal?w:0,horizontal?0:h);ctx.scale(horizontal?-1:1,horizontal?1:-1);ctx.drawImage(image,0,0);}
        else if(id==='imgpixel'){const block=Number(get('level').value);const mini=document.createElement('canvas');mini.width=Math.max(1,Math.ceil(w/block));mini.height=Math.max(1,Math.ceil(h/block));const sub=mini.getContext('2d');if(!sub)throw Error('无法处理图片。');sub.drawImage(image,0,0,mini.width,mini.height);ctx.imageSmoothingEnabled=false;ctx.drawImage(mini,0,0,w,h);mini.width=mini.height=1;}
        else if(id==='imground'){const r=Math.min(w,h)*Number(get('level').value)/100;ctx.beginPath();ctx.roundRect(0,0,w,h,r);ctx.clip();ctx.drawImage(image,0,0);}
        else {if(id==='imggray')ctx.filter=`grayscale(${get('level').value}%)`;if(id==='imgbright')ctx.filter=`brightness(${100+Number(get('level').value)}%)`;ctx.drawImage(image,0,0);ctx.filter='none';}
        if(id==='imgwatermark'){
          const text=get('text').value.trim();if(!text)throw Error('请先输入水印文字。');
          const font=Math.max(12,Math.min(72,Math.round(Math.min(w,h)*.065)));
          ctx.font=`600 ${font}px sans-serif`;ctx.textBaseline='middle';const pad=Math.max(12,Math.round(font*.8));
          const mode=get('position').value;const x=mode==='left'?pad:mode==='center'?w/2:w-pad;const y=mode==='center'?h/2:h-pad;
          ctx.textAlign=mode==='left'?'left':mode==='center'?'center':'right';ctx.lineWidth=Math.max(2,font/8);ctx.strokeStyle='#101820b8';ctx.fillStyle='#fffdf4';ctx.strokeText(text,x,y,Math.max(1,w-2*pad));ctx.fillText(text,x,y,Math.max(1,w-2*pad));
        }
        const type=id==='imgformat'?get('format').value:'image/png';const blob=await new Promise(resolve=>canvas.toBlob(resolve,type,.92));
        if(!blob)throw Error('无法导出图片，请尝试较小的图片。');if(token!==revision||closed)return;
        const ext=type==='image/jpeg'?'jpg':type==='image/webp'?'webp':'png';const basename=source.name.replace(/\.[^.]+$/,'')||'图片';
        resultURL=URL.createObjectURL(blob);const link=document.createElement('a');link.href=resultURL;link.download=`${basename}-${id}.${ext}`;link.className='primary';link.textContent=`下载 ${ext.toUpperCase()} 图片`;
        get('result').replaceChildren(link);get('after').querySelector('img').src=resultURL;get('after').hidden=false;status.textContent=`已生成 ${w} × ${h} 像素，${Math.round(blob.size/1024)} KB。`;
      }catch(error){if(!closed)status.textContent=error.message||'处理失败，请重试。';}
      finally{canvas.width=canvas.height=1;if(!closed){run.disabled=!image;file.disabled=false;}}
    };
    return()=>{closed=true;clearResult();resetSource();};
  };
})();
