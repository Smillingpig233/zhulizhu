(() => {
  'use strict';
  const A = '音频', V = '视频';
  window.mediaPackCatalog = [
    ['medcenter','中央声道消除 / 伴奏提取',A,'♫','#dce9f3','左右声道相减以减弱居中的声音；不能可靠分离人声，居中人声和乐器都可能减弱。'],
    ['medisolate','中央声道提取',A,'◎','#e4def1','取左右声道共同部分；中央声道不等于纯人声。'],
    ['medtrim','音频裁剪',A,'✂','#e8e1d2','设置起止时间，导出实际裁剪的 PCM WAV。'],
    ['medmerge','音频拼接',A,'⇥','#e2eccc','上传两段音频并顺序拼接为 WAV。'],
    ['medmute','音频区间静音',A,'◌','#ecdfdc','将指定时间范围样本置零。'],
    ['medspeed','音频变速与变调',A,'↗','#d9eaf0','改变采样播放速度；速度和音调同时改变。'],
    ['medfade','音频淡入淡出',A,'◢','#e8dfed','用线性包络调整开头与结尾音量。'],
    ['medgain','音频音量调整',A,'◖','#f1e0d6','按分贝值缩放 PCM，防止超出 WAV 范围。'],
    ['medsplit','左右声道拆分',A,'⇔','#dae9ee','立体声左右声道分别下载为单声道 WAV。'],
    ['medwave','音频波形图',A,'〰','#e5edda','绘制实际 PCM 波形并导出 PNG。'],
    ['medspectrum','音频频谱图',A,'▥','#e6e1ef','对所选位置音频窗口做 FFT 幅度分析，导出 PNG。'],
    ['medpeaks','音频峰值与响度分析',A,'▂','#d9ebeb','报告峰值、RMS 与削波样本数量。'],
    ['medinfo','音频文件信息',A,'ⓘ','#e8e9db','报告解码后采样率、声道、时长及文件大小。'],
    ['medreverse','音频反转',A,'↶','#f0dedc','按样本时间顺序倒放并导出 WAV。'],
    ['medformat','音频格式转换',A,'⇄','#e4e5f2','导出真正的 MP3 或 PCM WAV；也可选浏览器支持的 WebM/Opus。'],
    ['medsilence','音频头尾静音裁除',A,'⌁','#e6eddb','按音量阈值检测并去除头尾静音。'],
    ['medmono','音频混合为单声道',A,'◉','#ece1d8','所有声道按平均值混合为单声道 WAV。'],
    ['medvinfo','视频文件信息',V,'ⓘ','#e1e8f1','读取视频尺寸、时长、文件大小和浏览器可见 MIME。'],
    ['medframe','视频截图',V,'▣','#dfede4','精确定位一帧并导出 PNG。'],
    ['medsheet','视频分镜图',V,'▦','#ede5d7','均匀采集最多 12 帧，导出带时间标记的联系表 PNG。'],
    ['medcover','视频封面文字',V,'▤','#e9deee','抽取一帧并叠加自定义标题，导出 PNG。'],
    ['medcropframe','视频画面裁剪',V,'◱','#e4e9d8','按百分比裁出当前视频帧，导出 PNG。'],
    ['medvtrim','视频片段裁剪 WebM',V,'✂','#dce9ee','实时录制选定片段；仅在浏览器支持捕获与 WebM 录制时可用。'],
    ['medvmute','视频静音导出 WebM',V,'◌','#e8e0dc','实时录制整个视频的画面，不加入声音轨。'],
    ['medextract','视频音频分离',V,'♫','#dee7ed','提取视频音轨并导出 MP3/WAV；无法直接解码时回退为实时 WebM 音频。']
  ];
  const ids = new Set(window.mediaPackCatalog.map(row => row[0]));
  const videoIds = new Set(window.mediaPackCatalog.filter(row => row[2] === V).map(row => row[0]));
  const MAX_FILE = 160 * 1024 * 1024, MAX_PCM = 120 * 1024 * 1024, MAX_SECONDS = 600;
  const formatTime = seconds => `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(2).padStart(5, '0')}`;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const webmType = (audioOnly = false, videoOnly = false) => {
    if (typeof MediaRecorder === 'undefined') return '';
    const choices = audioOnly ? ['audio/webm;codecs=opus', 'audio/webm'] : videoOnly ? ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'] : ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
    return choices.find(type => MediaRecorder.isTypeSupported(type)) || '';
  };
  function wav(channels, rate) {
    const count = channels[0].length, n = channels.length, bytes = 44 + count * n * 2;
    if (bytes > MAX_PCM) throw Error('生成的 WAV 超过 120 MB，请缩短片段。');
    const array = new ArrayBuffer(bytes), view = new DataView(array);
    const str = (at, value) => { for (let i = 0; i < value.length; i++) view.setUint8(at + i, value.charCodeAt(i)); };
    str(0, 'RIFF'); view.setUint32(4, bytes - 8, true); str(8, 'WAVE'); str(12, 'fmt ');
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, n, true);
    view.setUint32(24, rate, true); view.setUint32(28, rate * n * 2, true);
    view.setUint16(32, n * 2, true); view.setUint16(34, 16, true);
    str(36, 'data'); view.setUint32(40, bytes - 44, true);
    let offset = 44;
    for (let i = 0; i < count; i++) for (let c = 0; c < n; c++) {
      const sample = clamp(channels[c][i], -1, 1);
      view.setInt16(offset, sample < 0 ? Math.round(sample * 32768) : Math.round(sample * 32767), true); offset += 2;
    }
    return new Blob([array], { type: 'audio/wav' });
  }
  function validated(file) { if (!file) throw Error('请先选择文件。'); if (file.size > MAX_FILE) throw Error('文件超过 160 MB 限制。'); return file; }
  function canvasBlob(canvas) { return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('PNG 编码失败。')), 'image/png')); }
  function controls(id) {
    const number = (key, label, value, min, max, step = '0.01') => `<label>${label}<input data-${key} type="number" value="${value}" min="${min}" max="${max}" step="${step}"></label>`;
    if (['medtrim','medmute','medvtrim'].includes(id)) return number('start','起点（秒）',0,0,600) + number('end','终点（秒）',10,0,600);
    if (id === 'medmerge') return '<label>第二段音频<input data-second type="file" accept="audio/*"></label>';
    if (id === 'medspeed') return number('factor','速度与音调倍率（0.5–2）',1.25,.5,2);
    if (id === 'medfade') return number('fade','淡入与淡出时长（秒）',2,0,300);
    if (id === 'medgain') return number('db','增益（分贝）',3,-40,18);
    if (id === 'medsilence') return number('threshold','静音阈值（dBFS）',-45,-80,-10);
    if (['medframe','medcover','medcropframe','medspectrum'].includes(id)) return number('at','位置（秒）',0,0,600) + (id === 'medcover' ? '<label>封面标题<input data-title maxlength="90" value="视频封面"></label>' : '') + (id === 'medcropframe' ? number('left','左边距（%）',10,0,90,1) + number('top','上边距（%）',10,0,90,1) + number('width','宽度（%）',80,1,100,1) + number('height','高度（%）',80,1,100,1) : '');
    if (id === 'medsheet') return number('count','截图张数（2–12）',6,2,12,1);
    if (id === 'medformat' || id === 'medextract') return `<label>目标格式<select data-format>${id === 'medextract' ? '<option value="mp3">MP3（优先）</option><option value="wav">PCM WAV</option>' : '<option value="wav">PCM WAV</option><option value="mp3">MP3（本地 LAME 编码）</option><option value="webm">WebM/Opus（仅支持的浏览器）</option>'}</select></label><label>MP3 码率<select data-bitrate><option value="128">128 kbps</option><option value="192" selected>192 kbps</option><option value="256">256 kbps</option><option value="320">320 kbps</option></select></label><small>${id === 'medextract' ? '先尝试直接解码音轨；特殊视频编码无法解码时，使用浏览器捕获并录制 WebM/Opus 音频。' : 'MP3 由随网页附带的编码器生成；WebM/Opus 为实时录制。'}输出格式与扩展名一致。</small>`;
    return '';
  }
  function chart(samples, spectrum, sampleRate, at) {
    const canvas = document.createElement('canvas'); canvas.width = 1000; canvas.height = 340;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#17252b'; ctx.fillRect(0,0,1000,340);
    ctx.strokeStyle = '#849fa5'; ctx.beginPath(); ctx.moveTo(0,170); ctx.lineTo(1000,170); ctx.stroke();
    if (!spectrum) {
      const bin = Math.max(1, Math.ceil(samples.length / 1000)); ctx.strokeStyle = '#85dcc8';
      for (let x=0; x<1000; x++) { let lo=1, hi=-1; for (let i=x*bin; i<Math.min(samples.length,(x+1)*bin);i++) { lo=Math.min(lo,samples[i]); hi=Math.max(hi,samples[i]); } ctx.beginPath();ctx.moveTo(x,170-lo*150);ctx.lineTo(x,170-hi*150);ctx.stroke(); }
    } else {
      const N=2048, start=Math.max(0,Math.min(samples.length-N,Math.floor(at*sampleRate))), real=new Float64Array(N), imag=new Float64Array(N);
      for(let i=0;i<N;i++) real[i]=(samples[start+i]||0)*(.5-.5*Math.cos(2*Math.PI*i/(N-1)));
      for(let i=1,j=0;i<N;i++) {let bit=N>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[real[i],real[j]]=[real[j],real[i]];}}
      for(let len=2;len<=N;len*=2) {const theta=-2*Math.PI/len;for(let i=0;i<N;i+=len)for(let j=0;j<len/2;j++){const angle=theta*j,cos=Math.cos(angle),sin=Math.sin(angle), r=real[i+j+len/2]*cos-imag[i+j+len/2]*sin,im=real[i+j+len/2]*sin+imag[i+j+len/2]*cos;real[i+j+len/2]=real[i+j]-r;imag[i+j+len/2]=imag[i+j]-im;real[i+j]+=r;imag[i+j]+=im;}}
      ctx.fillStyle='#8bdcc8';for(let x=0;x<1000;x++){const index=1+Math.floor((x/1000)**2*(N/2-1));const magnitude=Math.hypot(real[index],imag[index])/N;const height=clamp((20*Math.log10(Math.max(1e-7,magnitude))+90)*4,0,300);ctx.fillRect(x,320-height,1,height);}
      ctx.fillStyle='#fff';ctx.font='17px sans-serif';ctx.fillText(`频谱：${formatTime(at)} · 0–${Math.round(sampleRate/2)} Hz（横轴非线性）`,16,28);
    }
    return canvas;
  }
  window.mediaPackTool = (id, root) => {
    if (!ids.has(id)) throw Error('未知音视频工具');
    const isVideo = videoIds.has(id), shell=document.createElement('div'); shell.className='extra media-pack';
     shell.innerHTML=`<label>选择${isVideo?'视频':'音频'}<input data-file type="file" accept="${isVideo?'video/*':'audio/*'}"></label>${id==='medformat'?'<p>选音频 → 选格式 → 转换并下载。日常分享选 MP3；需要保留解码后的音质选 WAV；WebM / Opus 取决于浏览器支持，可能需要按原时长录制。</p>':''}<small>本地处理；单文件不超过 160 MB，解码音频不超过 10 分钟、120 MB PCM；视频最多 10 分钟、1920 × 1080。</small>${controls(id)}${['medcenter','medisolate'].includes(id)?'<p>这是声道数学处理，不是 AI 人声分离：只适合部分中央声道混音；单声道无法处理。</p>':''}<button type="button" class="primary" data-run>${id==='medformat'?'开始转换':'开始处理'}</button><p data-status role="status">请选择文件。</p><div data-result></div>`;
    root.replaceChildren(shell);
    const q=key=>shell.querySelector(`[data-${key}]`), status=q('status'), run=q('run'), result=q('result');
    let urls=[], active=true, generation=0, recording=null, media=null, mediaURL='', context=null;
    const retain=blob=>{const url=URL.createObjectURL(blob);urls.push(url);return url;};
    const reset=()=>{generation++;for(const url of urls)URL.revokeObjectURL(url);urls=[];result.replaceChildren();};
    const output=(blob, name, label)=>{const link=document.createElement('a');link.href=retain(blob);link.download=name;link.textContent=label;link.className='primary';link.style.marginRight='8px';result.append(link);};
    const numeric=(key, min, max)=>{const x=Number(q(key).value);if(!Number.isFinite(x)||x<min||x>max)throw Error(`${key} 请输入 ${min} 到 ${max} 之间的数字。`);return x;};
    const loadMp3=()=>new Promise((resolve,reject)=>{if(window.lamejs?.Mp3Encoder){resolve(window.lamejs);return;}const script=document.createElement('script');script.src=new URL('vendor/lame-1.2.1.js',document.currentScript?.src||document.baseURI).href;script.onload=()=>window.lamejs?.Mp3Encoder?resolve(window.lamejs):reject(Error('本地 MP3 编码器未启动。'));script.onerror=()=>reject(Error('无法加载本地 MP3 编码器。'));document.head.append(script);});
    const encodeMp3=async(channels,rate)=>{
      if(channels.length>2)throw Error('MP3 仅支持单声道或双声道；请先用单声道混合工具处理。');
      if(rate<8000||rate>48000)throw Error('MP3 仅支持 8000–48000 Hz 的音频采样率。');
      const encoder=new (await loadMp3()).Mp3Encoder(channels.length,rate,Number(q('bitrate').value));
      const blocks=[],total=channels[0].length;
      for(let offset=0;offset<total;offset+=1152){if(!active)throw Error('操作已取消。');
        const convert=source=>Int16Array.from(source.subarray(offset,offset+1152),x=>Math.round(clamp(x,-1,1)*(x<0?32768:32767)));
        const packet=channels.length===1?encoder.encodeBuffer(convert(channels[0])):encoder.encodeBuffer(convert(channels[0]),convert(channels[1]));
        if(packet.length)blocks.push(packet);
        if(offset%115200===0){status.textContent=`MP3 编码 ${Math.round(offset/total*100)}%…`;await new Promise(resolve=>setTimeout(resolve,0));}
      }
      const tail=encoder.flush();if(tail.length)blocks.push(tail);
      const blob=new Blob(blocks,{type:'audio/mpeg'});if(!blob.size)throw Error('MP3 编码没有生成数据。');return blob;
    };
    const loadedAudio=async file=>{
      validated(file);const Context=window.AudioContext||window.webkitAudioContext;if(!Context)throw Error('浏览器不支持 Web Audio 解码。');
      if(!context)context=new Context();const buffer=await context.decodeAudioData(await file.arrayBuffer());
      if(buffer.duration>MAX_SECONDS||buffer.length*buffer.numberOfChannels*4>MAX_PCM)throw Error('音频超过 10 分钟或 120 MB PCM 限制。');
      return { channels:Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i)), rate:buffer.sampleRate, count:buffer.length, duration:buffer.duration };
    };
    const loadVideo=async file=>{
      validated(file);const video=document.createElement('video');video.preload='auto';video.playsInline=true;video.muted=true;
      const url=retain(file);media=video;mediaURL=url;video.src=url;
      await new Promise((resolve,reject)=>{video.onloadedmetadata=resolve;video.onerror=()=>reject(Error('浏览器无法读取此视频。'));});
      if(!Number.isFinite(video.duration)||video.duration<=0||video.duration>MAX_SECONDS||video.videoWidth*video.videoHeight>1920*1080)throw Error('视频需在 10 分钟、1920 × 1080 以内。');
      return video;
    };
    const seek=(video, time)=>new Promise((resolve,reject)=>{
      const target=clamp(time,0,Math.max(0,video.duration-.03));
      if(Math.abs(video.currentTime-target)<.002 && video.readyState>=2){resolve();return;}
      let timer=setTimeout(()=>{clean();reject(Error('视频定位超时。'));},12000);
      const clean=()=>{clearTimeout(timer);video.removeEventListener('seeked',done);video.removeEventListener('error',fail);};
      const done=()=>{clean();resolve();},fail=()=>{clean();reject(Error('视频定位失败。'));};
      video.addEventListener('seeked',done,{once:true});video.addEventListener('error',fail,{once:true});video.currentTime=target;
    });
    const filmCanvas=video=>{const canvas=document.createElement('canvas');canvas.width=video.videoWidth;canvas.height=video.videoHeight;canvas.getContext('2d').drawImage(video,0,0);return canvas;};
    const record=async (stream, seconds, video, endAt, type, onStart)=>{
      if(!type)throw Error('此浏览器不支持所需 WebM 编码。');
      let recorder;try{recorder=new MediaRecorder(stream,{mimeType:type});}catch{stream.getTracks().forEach(track=>track.stop());throw Error('无法启动该 WebM 编码器。');}
      recording=recorder;const chunks=[];let timer, watchdog, onEnded, finished=false;
      try {
        const done=new Promise((resolve,reject)=>{recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onerror=()=>reject(Error('录制失败。'));recorder.onstop=()=>{finished=true;resolve();};});
        recorder.start(1000);
        if(onStart)onStart();
        if(video){video.currentTime=Math.max(0,video.currentTime);await video.play();}
        const stop=()=>{if(recorder.state!=='inactive')recorder.stop();};
        onEnded=stop;if(video)video.addEventListener('ended',onEnded,{once:true});
        timer=setInterval(()=>{if(video&&video.currentTime>=endAt-.02)stop();},60);
        watchdog=setTimeout(stop,Math.ceil(seconds*1000)+1500);
        await done;
        if(!chunks.length)throw Error('没有录到数据，请检查浏览器的媒体捕获权限。');
        return new Blob(chunks,{type:recorder.mimeType||type});
      } finally {clearInterval(timer);clearTimeout(watchdog);if(video){video.pause();video.removeEventListener('ended',onEnded);}stream.getTracks().forEach(track=>track.stop());if(recording===recorder)recording=null;if(!finished&&recorder.state!=='inactive')recorder.stop();}
    };
    function fileChanged(){
      reset();
      if(!q('file').files?.length) status.textContent='请选择文件。';
      else if(id==='medmerge'&&!q('second').files?.length) status.textContent='请选择第二段音频。';
      else status.textContent='文件已选择，点击开始处理。';
    }
    q('file').addEventListener('change',fileChanged);
    if(id==='medmerge') q('second').addEventListener('change',fileChanged);
    shell.addEventListener('input',event=>{if(event.target!==q('file')&&event.target!==q('second'))reset();});
    run.onclick=async()=>{
      reset();const token=generation, file=q('file').files?.[0];run.disabled=true;status.textContent='正在读取与处理，请稍候…';
      // Resume within the user's click gesture; background resume after decoding may never settle.
      if(!isVideo && id==='medformat' && q('format').value==='webm'){
        try {const Context=window.AudioContext||window.webkitAudioContext;if(Context){context ||= new Context();await context.resume();}}catch(error){status.textContent=error.message||'音频设备无法启动。';run.disabled=false;return;}
      }
      try {
        validated(file);const base=file.name.replace(/\.[^.]*$/,'')||'媒体';
        if(isVideo){
          if(id==='medextract'){
            try{
              const decoded=await loadedAudio(file);if(!active||token!==generation)return;
              const format=q('format').value,blob=format==='mp3'?await encodeMp3(decoded.channels,decoded.rate):wav(decoded.channels,decoded.rate);
              if(!active||token!==generation)return;output(blob,`${base}.${format}`,`下载 ${format.toUpperCase()} 音轨`);
              status.textContent=`已直接解码视频音轨并导出 ${format.toUpperCase()}，${(blob.size/1024/1024).toFixed(2)} MB。`;return;
            }catch(error){if(!active||token!==generation)return;
              const decodeFailure=error.name==='EncodingError'||error.name==='NotSupportedError'||/解码|Unable to decode|decodeAudioData|audio decoding/i.test(error.message||'');
              if(!decodeFailure)throw error;
              status.textContent='当前浏览器无法直接解码该视频音轨；尝试实时录制 WebM 音频…';
            }
          }
          const video=await loadVideo(file);if(!active||token!==generation)return;
          if(id==='medvinfo'){status.textContent=`${file.name} · ${video.videoWidth} × ${video.videoHeight} · ${formatTime(video.duration)} · ${(file.size/1024/1024).toFixed(2)} MB · ${file.type||'类型未知'}`;return;}
          if(['medframe','medcover','medcropframe','medsheet'].includes(id)){
            const at=id==='medsheet'?0:numeric('at',0,video.duration);await seek(video,at);
            let canvas=filmCanvas(video),ctx=canvas.getContext('2d');
            if(id==='medsheet'){
              const count=numeric('count',2,12);if(!Number.isInteger(count))throw Error('张数必须是整数。');
              const scale=Math.min(1,480/video.videoWidth,270/video.videoHeight), w=Math.max(1,Math.floor(video.videoWidth*scale)),h=Math.max(1,Math.floor(video.videoHeight*scale));
              canvas.width=w*3;canvas.height=(h+28)*Math.ceil(count/3);ctx=canvas.getContext('2d');ctx.fillStyle='#16252c';ctx.fillRect(0,0,canvas.width,canvas.height);
              for(let i=0;i<count;i++){await seek(video,(i+.5)*video.duration/count);if(!active||token!==generation)return;const x=i%3*w,y=Math.floor(i/3)*(h+28);ctx.drawImage(video,x,y,w,h);ctx.fillStyle='white';ctx.font='16px sans-serif';ctx.fillText(formatTime(video.currentTime),x+8,y+h+20);}
            } else if(id==='medcover'){
              const title=q('title').value.trim();if(!title)throw Error('请输入封面标题。');const font=clamp(Math.round(canvas.width*.055),20,100);ctx.font=`bold ${font}px sans-serif`;ctx.textAlign='center';ctx.lineWidth=font*.18;ctx.strokeStyle='#142026';ctx.fillStyle='white';ctx.strokeText(title,canvas.width/2,canvas.height*.82,canvas.width*.9);ctx.fillText(title,canvas.width/2,canvas.height*.82,canvas.width*.9);
            } else if(id==='medcropframe'){
              const left=numeric('left',0,90),top=numeric('top',0,90),width=numeric('width',1,100),height=numeric('height',1,100);
              if(left+width>100||top+height>100)throw Error('裁剪范围超出画面。');
              const cropped=document.createElement('canvas');cropped.width=Math.max(1,Math.round(canvas.width*width/100));cropped.height=Math.max(1,Math.round(canvas.height*height/100));cropped.getContext('2d').drawImage(canvas,canvas.width*left/100,canvas.height*top/100,canvas.width*width/100,canvas.height*height/100,0,0,cropped.width,cropped.height);canvas=cropped;
            }
            if(!active||token!==generation)return;output(await canvasBlob(canvas),`${base}-${id}.png`,'下载 PNG');status.textContent=`已生成 ${canvas.width} × ${canvas.height} PNG。`;return;
          }
          const start=id==='medvtrim'?numeric('start',0,video.duration):0,end=id==='medvtrim'?numeric('end',0,video.duration):video.duration;
          if(end<=start)throw Error('结束时间必须晚于开始时间。');
          const capture=video.captureStream||video.mozCaptureStream;if(!capture)throw Error('浏览器不支持 video.captureStream，无法提取或录制。');
          await seek(video,start);
          // Capture streams may expose tracks only after play starts (notably Firefox).
          // Keep element unmuted for audio capture and silence its local playback volume.
          video.muted=false;video.volume=0;await video.play();const captured=capture.call(video);const audio=captured.getAudioTracks(),visual=captured.getVideoTracks();
          if(id==='medextract'&&!audio.length){captured.getTracks().forEach(track=>track.stop());throw Error('未捕获到音频轨：该视频可能没有音轨，或浏览器不支持音轨捕获。');}
          if(id!=='medextract'&&!visual.length){captured.getTracks().forEach(track=>track.stop());throw Error('浏览器未捕获到视频画面轨。');}
          const tracks=id==='medextract'?audio:id==='medvmute'?visual:captured.getTracks();const stream=new MediaStream(tracks);
          try {
            const type=webmType(id==='medextract',id==='medvmute');const blob=await record(stream,end-start,video,end,type);
            if(!active||token!==generation)return;
            output(blob,`${base}-${id}.webm`,id==='medextract'?'下载 WebM/Opus 音频':'下载 WebM 视频');status.textContent=`已录制 ${(blob.size/1024/1024).toFixed(2)} MB（实时录制）。`;return;
          } finally {captured.getTracks().forEach(track=>track.stop());}
        }
        const data=await loadedAudio(file);if(!active||token!==generation)return;
        let {channels,rate,count,duration}=data;const mono=()=>{const out=new Float32Array(count);for(const samples of channels)for(let i=0;i<count;i++)out[i]+=samples[i]/channels.length;return out;};
        if(id==='medinfo'){status.textContent=`${file.name} · ${formatTime(duration)} · ${rate} Hz · ${channels.length} 声道 · ${(file.size/1024/1024).toFixed(2)} MB`;return;}
        if(id==='medpeaks'){let peak=0,sum=0,clipped=0;for(const samples of channels)for(const x of samples){peak=Math.max(peak,Math.abs(x));sum+=x*x;if(Math.abs(x)>=.9999)clipped++;}const rms=Math.sqrt(sum/(count*channels.length));status.textContent=`峰值 ${peak.toFixed(5)} (${(20*Math.log10(Math.max(peak,1e-10))).toFixed(2)} dBFS) · RMS ${rms.toFixed(5)} (${(20*Math.log10(Math.max(rms,1e-10))).toFixed(2)} dBFS) · 接近削波样本 ${clipped}`;return;}
        if(id==='medwave'||id==='medspectrum'){const samples=mono(),at=id==='medspectrum'?numeric('at',0,duration):0;const canvas=chart(samples,id==='medspectrum',rate,at);output(await canvasBlob(canvas),`${base}-${id}.png`,'下载 PNG 图像');status.textContent=`已分析 ${formatTime(duration)} 音频。`;return;}
        if(id==='medcenter'||id==='medisolate'){
          if(channels.length!==2)throw Error('此工具需要双声道立体声音频。');const out=new Float32Array(count);
          for(let i=0;i<count;i++)out[i]=id==='medcenter'?(channels[0][i]-channels[1][i])*.5:(channels[0][i]+channels[1][i])*.5;
          channels=[out];
        } else if(id==='medsplit'){
          if(channels.length!==2)throw Error('拆分声道需要双声道立体声音频。');
          output(wav([channels[0]],rate),`${base}-left.wav`,'下载左声道 WAV');output(wav([channels[1]],rate),`${base}-right.wav`,'下载右声道 WAV');status.textContent='两个单声道 PCM WAV 已生成。';return;
        } else if(id==='medtrim'||id==='medmute'){
          const start=numeric('start',0,duration),end=numeric('end',0,duration);if(end<=start)throw Error('结束时间必须晚于开始时间。');const first=Math.floor(start*rate),last=Math.min(count,Math.ceil(end*rate));
          channels=channels.map(samples=>{const out=id==='medtrim'?samples.slice(first,last):samples.slice();if(id==='medmute')out.fill(0,first,last);return out;});
        } else if(id==='medmerge'){
          const second=await loadedAudio(q('second').files?.[0]);
          if(!active||token!==generation)return;
          if(second.rate!==rate)throw Error('两段音频采样率不同，请先转换成相同采样率的音频。');
          const total=count+second.count, n=Math.max(channels.length,second.channels.length);if(total*n*4>MAX_PCM||total/rate>MAX_SECONDS)throw Error('拼接结果超过 10 分钟或 120 MB PCM 限制。');
          channels=Array.from({length:n},(_,c)=>{const out=new Float32Array(total), a=channels[Math.min(c,channels.length-1)],b=second.channels[Math.min(c,second.channels.length-1)];out.set(a);out.set(b,count);return out;});
        } else if(id==='medspeed'){
          const factor=numeric('factor',.5,2), length=Math.floor(count/factor);if(length*channels.length*4>MAX_PCM||length/rate>MAX_SECONDS)throw Error('变速结果过大。');
          channels=channels.map(input=>{const out=new Float32Array(length);for(let i=0;i<length;i++){const p=i*factor,low=Math.floor(p),frac=p-low;out[i]=(input[low]||0)*(1-frac)+(input[Math.min(count-1,low+1)]||0)*frac;}return out;});
        } else if(id==='medfade'){
          const fade=numeric('fade',0,Math.min(duration/2,300)),length=Math.round(fade*rate);channels=channels.map(input=>{const out=input.slice();for(let i=0;i<length;i++){out[i]*=i/Math.max(1,length);out[count-1-i]*=i/Math.max(1,length);}return out;});
        } else if(id==='medgain'){
          const gain=10**(numeric('db',-40,18)/20);channels=channels.map(input=>Float32Array.from(input,x=>clamp(x*gain,-1,1)));
        } else if(id==='medreverse') channels=channels.map(input=>Float32Array.from(input).reverse());
        else if(id==='medsilence'){
          const threshold=10**(numeric('threshold',-80,-10)/20);let first=0,last=count;
          while(first<count&&!channels.some(ch=>Math.abs(ch[first])>threshold))first++;
          while(last>first&&!channels.some(ch=>Math.abs(ch[last-1])>threshold))last--;
          if(first===last)throw Error('整段音频都低于阈值；请降低静音阈值。');channels=channels.map(ch=>ch.slice(first,last));
        } else if(id==='medmono')channels=[mono()];
        if(id==='medformat'&&q('format').value==='mp3'){
          const blob=await encodeMp3(channels,rate);if(!active||token!==generation)return;
          output(blob,`${base}.mp3`,'下载 MP3');status.textContent=`真实 MP3 文件，${(blob.size/1024/1024).toFixed(2)} MB。`;return;
        }
        if(id==='medformat'&&q('format').value==='webm'){
          const type=webmType(true);if(!type)throw Error('浏览器不支持 WebM/Opus 音频录制。');
          const audioContext=context;if(audioContext.state!=='running')throw Error('浏览器音频上下文未启动。请点击页面后重试。');const buffer=audioContext.createBuffer(channels.length,channels[0].length,rate);
          channels.forEach((samples,c)=>buffer.copyToChannel(samples,c));const source=audioContext.createBufferSource();source.buffer=buffer;
          const dest=audioContext.createMediaStreamDestination();source.connect(dest);
          try {const blob=await record(dest.stream,buffer.duration,null,0,type,()=>source.start());if(!active||token!==generation)return;output(blob,`${base}.webm`,'下载 WebM/Opus 音频');status.textContent=`真实 WebM 音频，${(blob.size/1024/1024).toFixed(2)} MB。`;}finally{try{source.stop();}catch{}source.disconnect();dest.disconnect();}return;
        }
        if(!active||token!==generation)return;const blob=wav(channels,rate);output(blob,`${base}-${id}.wav`,'下载 PCM WAV');status.textContent=`已生成 ${formatTime(channels[0].length/rate)} PCM WAV，${(blob.size/1024/1024).toFixed(2)} MB。`;
      }catch(error){if(active&&token===generation)status.textContent=error?.message||'处理失败，请换一个文件重试。';}
      finally{if(media){media.pause();media.removeAttribute('src');media.load();media=null;mediaURL='';}if(active)run.disabled=false;}
    };
    return()=>{active=false;reset();if(recording&&recording.state!=='inactive')recording.stop();if(media){media.pause();media.removeAttribute('src');media.load();media=null;}if(context){context.close().catch(()=>{});context=null;}shell.remove();};
  };
})();
