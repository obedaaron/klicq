const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const els = {
  file: $('#mediaFiles'), grid: $('#mediaGrid'), drop: $('#dropZone'), stage: $('#previewStage'), video: $('#previewVideo'), image: $('#previewImage'), empty: $('#previewEmpty'), title: $('#previewTitle'),
  videoTrack: $('#videoTrack'), audioTrack: $('#audioTrack'), textTrack: $('#textTrack'), ruler: $('#ruler'), timeline: $('#timelineContent'), playhead: $('#playhead'), playheadLine: $('#playheadLine'),
  inspector: $('#inspectorContent'), inspectorType: $('#inspectorType'), projectName: $('#projectName'), status: $('#projectStatus'), toast: $('#toast')
};
const state = { media: [], clips: [], selected: null, filter: 'all', query: '', zoom: 100, time: 0, playing: false, muted: false, currentClip: null, undo: [], redo: [], db: null, toastTimer: null };
const fmt = n => { if (!Number.isFinite(n) || n < 0) n = 0; return `${String(Math.floor(n / 60)).padStart(2,'0')}:${String(Math.floor(n % 60)).padStart(2,'0')}`; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => crypto.randomUUID?.() || `k${Date.now().toString(36)}${Math.random().toString(36).slice(2,7)}`;
const notify = (message, error = false) => { clearTimeout(state.toastTimer); els.toast.textContent = message; els.toast.classList.toggle('is-error', error); els.toast.classList.add('is-visible'); state.toastTimer = setTimeout(() => els.toast.classList.remove('is-visible'), 2400); };
const mediaById = id => state.media.find(item => item.id === id);
const clipById = id => state.clips.find(item => item.id === id);
const duration = () => Math.max(0, ...state.clips.filter(c => c.track !== 'audio').map(c => (c.end - c.start) + c.offset));
const clipDuration = clip => Math.max(.1, clip.end - clip.start);

function openDb() { return new Promise((resolve, reject) => { const request = indexedDB.open('klicqq-video-studio', 1); request.onupgradeneeded = () => { const db = request.result; if (!db.objectStoreNames.contains('projects')) db.createObjectStore('projects', { keyPath: 'id' }); }; request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); }); }
function dbCall(mode, fn) { return new Promise((resolve, reject) => { if (!state.db) return reject(new Error('Local project storage is not available')); const tx = state.db.transaction('projects', mode); const request = fn(tx.objectStore('projects')); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); }); }

function addFiles(files) {
  const accepted = [...files].filter(file => /^(video|audio|image)\//.test(file.type));
  if (!accepted.length) return notify('Choose video, audio, or image files.', true);
  for (const file of accepted) {
    if (state.media.some(item => item.file === file)) continue;
    const kind = file.type.startsWith('video/') ? 'video' : file.type.startsWith('audio/') ? 'audio' : 'image';
    const media = { id: uid(), name: file.name, kind, file, url: URL.createObjectURL(file), duration: kind === 'image' ? 5 : 0, width: 0, height: 0 };
    state.media.push(media);
    if (kind !== 'image') {
      const probe = document.createElement(kind === 'video' ? 'video' : 'audio'); probe.preload = 'metadata'; probe.src = media.url;
      probe.onloadedmetadata = () => { media.duration = Number.isFinite(probe.duration) ? probe.duration : 0; media.width = probe.videoWidth || 0; media.height = probe.videoHeight || 0; renderMedia(); renderTimeline(); if (state.currentClip === media.id) updateTimes(); };
    }
  }
  renderMedia();
  if (!state.currentClip && state.media.length) selectMedia(state.media.at(-1));
  els.status.textContent = `${state.media.length} file${state.media.length === 1 ? '' : 's'} in this edit`;
  notify(`${accepted.length} file${accepted.length === 1 ? '' : 's'} added`);
}

function addClip(media, offset) {
  const clip = { id: uid(), mediaId: media.id, track: media.kind === 'audio' ? 'audio' : 'video', start: 0, end: media.duration || 5, offset: offset ?? (media.kind === 'audio' ? 0 : state.clips.filter(c => c.track === 'video').reduce((n,c) => Math.max(n, c.offset + clipDuration(c)),0)), volume: 100, speed: 1, filter: 'none', fit: 'contain' };
  state.clips.push(clip); state.selected = clip.id; state.time = clip.offset; renderAll(); selectClip(clip); return clip;
}

function renderMedia() {
  const filtered = state.media.filter(media => (state.filter === 'all' || media.kind === state.filter) && media.name.toLowerCase().includes(state.query));
  $('#allCount').textContent = state.media.length;
  els.grid.replaceChildren();
  if (!filtered.length) { const empty = document.createElement('div'); empty.className = 'media-empty'; empty.textContent = state.media.length ? 'No files match that search.' : 'Your imported files will show up here.'; els.grid.append(empty); return; }
  for (const media of filtered) {
    const card = document.createElement('button'); card.type = 'button'; card.className = `media-card${state.currentClip === media.id ? ' is-selected' : ''}`; card.draggable = true;
    const thumb = document.createElement('span'); thumb.className = `media-thumb ${media.kind}`;
    if (media.kind === 'image') { const img = document.createElement('img'); img.src = media.url; img.alt = ''; thumb.append(img); }
    else if (media.kind === 'video') { const v = document.createElement('video'); v.src = media.url; v.muted = true; v.preload = 'metadata'; thumb.append(v); const play = document.createElement('span'); play.className = 'thumb-play'; play.textContent = '▶'; thumb.append(play); }
    else thumb.textContent = '♫';
    const info = document.createElement('span'); info.className = 'media-info'; const kind = document.createElement('span'); kind.className = 'media-kind'; kind.textContent = media.kind === 'video' ? '▣' : media.kind === 'audio' ? '♫' : '▧'; const name = document.createElement('span'); name.className = 'media-name'; name.textContent = media.name; name.title = media.name; info.append(kind,name);
    const time = document.createElement('span'); time.className = 'media-duration'; time.textContent = media.kind === 'image' ? 'Image' : fmt(media.duration);
    card.append(thumb,info,time); card.onclick = () => selectMedia(media); card.ondblclick = () => addClip(media);
    card.ondragstart = event => { event.dataTransfer.setData('application/klicqq-media', media.id); event.dataTransfer.effectAllowed = 'copy'; };
    els.grid.append(card);
  }
}

function selectMedia(media) {
  state.currentClip = media.id; state.selected = null; state.time = 0;
  els.video.pause(); els.video.hidden = true; els.image.hidden = true; els.empty.hidden = true; els.title.hidden = true;
  if (media.kind === 'video') { els.video.src = media.url; els.video.hidden = false; els.video.currentTime = 0; }
  else if (media.kind === 'image') { els.image.src = media.url; els.image.hidden = false; }
  else { els.empty.hidden = false; els.empty.querySelector('strong').textContent = 'Audio is ready'; els.empty.querySelector('span').textContent = 'Add it to the audio track to use it in your edit.'; }
  $('#playButton').disabled = media.kind !== 'video'; $('#previewTip').textContent = `${media.name} · double-click it to add it to the timeline`;
  $('#currentTime').textContent = '00:00'; $('#totalTime').textContent = fmt(media.duration);
  renderMedia(); renderInspector();
}

function selectClip(clip) {
  state.selected = clip.id; state.currentClip = clip.mediaId; state.time = Math.min(clip.offset + .01, duration()); const media = mediaById(clip.mediaId);
  if (!media) return;
  if (clip.track === 'text') { renderPreviewAtTime(); }
  else if (media.kind === 'video') { els.video.pause(); els.image.hidden = true; els.empty.hidden = true; els.video.hidden = false; if (els.video.src !== media.url) els.video.src = media.url; els.video.currentTime = Math.min(clip.start, media.duration || clip.start); }
  else if (media.kind === 'image') { els.video.pause(); els.video.hidden = true; els.image.hidden = false; els.empty.hidden = true; els.image.src = media.url; }
  $('#playButton').disabled = clip.track === 'audio'; $('#previewTip').textContent = clip.track === 'audio' ? `${media.name} · audio track` : `${media.name} · selected clip`;
  renderMedia(); renderTimeline(); renderInspector(); renderPreviewAtTime(); updateTimes();
}

function renderPreviewAtTime() {
  const titleClip = state.clips.find(clip => clip.track === 'text' && state.time >= clip.offset && state.time <= clip.offset + clipDuration(clip));
  if (titleClip) { els.title.textContent = titleClip.text || 'Your title'; els.title.hidden = false; els.title.style.color = titleClip.color || '#ffffff'; els.title.style.fontSize = `${titleClip.fontSize || 34}px`; } else els.title.hidden = true;
  const videoClip = state.clips.find(clip => clip.track === 'video' && state.time >= clip.offset && state.time <= clip.offset + clipDuration(clip));
  const audioClip = state.clips.find(clip => clip.track === 'audio' && state.time >= clip.offset && state.time <= clip.offset + clipDuration(clip));
  if (videoClip) {
    const media = mediaById(videoClip.mediaId); if (!media) return;
    const expected = videoClip.start + Math.max(0,state.time-videoClip.offset) * (videoClip.speed || 1);
    if (media.kind === 'video') { if (els.video.src !== media.url) els.video.src = media.url; els.video.hidden = false; els.image.hidden = true; if (Math.abs(els.video.currentTime-expected)>.35) els.video.currentTime = Math.min(expected,media.duration); els.video.playbackRate = videoClip.speed || 1; els.video.volume = state.muted ? 0 : (videoClip.volume ?? 100)/100; els.video.style.filter = filterCss(videoClip.filter); els.empty.hidden = true; }
    else { els.video.pause(); els.video.hidden = true; els.image.hidden = false; els.image.src = media.url; els.image.style.filter = filterCss(videoClip.filter); els.empty.hidden = true; }
  } else if (!videoClip && !state.playing) { els.video.pause(); els.video.hidden = true; els.image.hidden = true; els.empty.hidden = false; els.empty.querySelector('strong').textContent = 'Your story starts here'; els.empty.querySelector('span').textContent = 'Choose a clip from Media or drop it onto the timeline.'; }
  updateTimes();
}
function filterCss(filter) { return ({warm:'sepia(.25) saturate(1.15)',mono:'grayscale(1)',cool:'hue-rotate(12deg) saturate(.9)',vivid:'saturate(1.35) contrast(1.08)',fade:'saturate(.75) contrast(.9) brightness(1.08)'})[filter] || 'none'; }

function renderTimeline() {
  const rows = { video: els.videoTrack, audio: els.audioTrack, text: els.textTrack };
  Object.entries(rows).forEach(([track, row]) => { row.querySelectorAll('.timeline-clip').forEach(node => node.remove()); row.querySelector('.track-empty').hidden = state.clips.some(c => c.track === track); });
  const total = Math.max(10, duration()); const pxPerSec = (Math.max(600, els.timeline.clientWidth - 125) / total) * (state.zoom/100); els.timeline.style.setProperty('--seconds-width', `${pxPerSec}px`); els.ruler.style.backgroundSize = `${Math.max(30,pxPerSec*5)}px 100%`; els.ruler.style.backgroundImage = 'repeating-linear-gradient(90deg,transparent 0 calc(var(--tick-width, 10%) - 1px),#2a2b30 calc(var(--tick-width, 10%) - 1px) var(--tick-width, 10%))';
  const labels = Math.max(1,Math.ceil(total/5)); els.ruler.replaceChildren(); for(let i=0;i<=labels;i++){const mark=document.createElement('span');mark.className='ruler-mark';mark.style.left=`${i*pxPerSec*5}px`;mark.textContent=fmt(i*5);els.ruler.append(mark)} els.ruler.append($('#playhead'));
  state.clips.forEach(clip => {
    const media = mediaById(clip.mediaId); if (!media && clip.track !== 'text') return;
    const node = document.createElement('div'); node.className = `timeline-clip ${clip.track}-clip${state.selected === clip.id ? ' is-selected' : ''}`; node.dataset.id = clip.id; node.style.flex = `0 0 ${Math.max(47,clipDuration(clip)*pxPerSec-4)}px`; node.style.marginLeft = `${Math.max(0,clip.offset*pxPerSec)}px`; node.draggable = true;
    if (clip.track === 'video' && media?.kind === 'video') { const visual = document.createElement('span'); visual.className='clip-visual'; for(let i=0;i<4;i++){const img=document.createElement('img');img.src=media.url;visual.append(img)} node.append(visual); }
    if (clip.track === 'audio') { const wave=document.createElement('span');wave.className='audio-wave';for(let i=0;i<40;i++){const bar=document.createElement('i');bar.style.height=`${4+((Math.sin(i*2.18)+1)*8)+(i*7%6)}px`;wave.append(bar)}node.append(wave); }
    const label=document.createElement('span');label.className='clip-name';label.textContent=clip.track==='text'?(clip.text||'Text layer'):media.name;node.append(label);
    const left=document.createElement('span');left.className='clip-grip left';left.title='Trim start';const right=document.createElement('span');right.className='clip-grip right';right.title='Trim end';node.append(left,right);
    node.onclick = event => { if (!event.target.classList.contains('clip-grip')) selectClip(clip); };
    node.ondragstart=event=>{event.dataTransfer.setData('application/klicqq-clip',clip.id);event.dataTransfer.effectAllowed='move';};
    node.ondragend=()=>{};
    for(const [grip,side] of [[left,'left'],[right,'right']]) grip.onpointerdown=event=>{event.preventDefault();event.stopPropagation();const startX=event.clientX,originalStart=clip.start,originalEnd=clip.end;grip.setPointerCapture(event.pointerId);grip.onpointermove=move=>{const delta=(move.clientX-startX)/pxPerSec/(clip.speed||1);if(side==='left')clip.start=Math.max(0,Math.min(originalEnd-.2,originalStart+delta));else clip.end=Math.max(originalStart+.2,Math.min(media?.duration||originalEnd,originalEnd+delta));renderTimeline();renderInspector()};grip.onpointerup=()=>{grip.onpointermove=null;grip.onpointerup=null;recordUndo()};};
    rows[clip.track].append(node);
  });
  const x = Math.max(0,Math.min(els.ruler.clientWidth,state.time*pxPerSec)); els.playhead.style.left=`${x}px`; els.playheadLine.style.left=`${105+x}px`; $('#timelineDuration').textContent=fmt(duration());$('#totalTime').textContent=fmt(duration());$('#clipCount').textContent=`${state.clips.length} clip${state.clips.length===1?'':'s'}`;$('#splitClip').disabled=!clipById(state.selected)||clipById(state.selected)?.track==='text';$('#deleteClip').disabled=!state.selected;
  els.timeline.style.width=`max(100%,${Math.max(720,105+total*pxPerSec+40)}px)`;
}

function renderInspector() {
  const clip=clipById(state.selected); els.inspector.replaceChildren(); els.inspectorType.textContent=clip ? (clip.track==='text'?'TEXT':clip.track==='audio'?'AUDIO':'CLIP') : 'PROJECT';
  if(!clip){const empty=document.createElement('div');empty.className='inspector-empty';empty.innerHTML='<span class="inspector-empty-icon">⌁</span><strong>Nothing selected yet</strong><p>Select a clip on your timeline to adjust it.</p>';els.inspector.append(empty);return;}
  const media=mediaById(clip.mediaId); const group=(title,content)=>{const box=document.createElement('section');box.className='field-group';const head=document.createElement('div');head.className='field-head';head.textContent=title;box.append(head,content);els.inspector.append(box);return box;};
  const label=(text, control)=>{const wrap=document.createElement('label');wrap.className='field-label';wrap.textContent=text;wrap.append(control);return wrap;};
  const input=(value,type='number')=>{const el=document.createElement('input');el.className='editor-input';el.type=type;el.value=value;return el;};
  const timeBox=document.createElement('div');timeBox.className='caption-times';timeBox.innerHTML=`<label class="field-label">Start <input class="editor-input" id="clipStart" type="number" min="0" step="0.1" value="${clip.start.toFixed(1)}"></label><label class="field-label">End <input class="editor-input" id="clipEnd" type="number" min="0" step="0.1" value="${clip.end.toFixed(1)}"></label>`;group('TRIM',timeBox);
  $('#clipStart',timeBox).onchange=e=>{clip.start=Math.max(0,Math.min(clip.end-.1,Number(e.target.value)||0));renderAll()};$('#clipEnd',timeBox).onchange=e=>{clip.end=Math.max(clip.start+.1,Math.min(media?.duration||clip.end,Number(e.target.value)||clip.end));renderAll()};
  const offset=input(clip.offset.toFixed(1));offset.onchange=e=>{clip.offset=Math.max(0,Number(e.target.value)||0);renderAll()};group('POSITION',label('Starts at (seconds)',offset));
  if(clip.track==='text'){
    const text=document.createElement('textarea');text.className='editor-textarea';text.value=clip.text||'';text.maxLength=120;text.placeholder='Write a short title';text.oninput=()=>{clip.text=text.value;const selected=clipById(state.selected);if(selected)renderPreviewAtTime();renderTimeline()};group('TEXT',label('Title text',text));
    const font=input(clip.fontSize||34);font.min=12;font.max=92;font.onchange=e=>{clip.fontSize=Math.max(12,Math.min(92,Number(e.target.value)||34));renderPreviewAtTime()};group('STYLE',label('Size (px)',font));
    const color=document.createElement('input');color.type='color';color.value=clip.color||'#ffffff';color.oninput=()=>{clip.color=color.value;renderPreviewAtTime()};const colorRow=document.createElement('div');colorRow.className='color-row';colorRow.append(color,document.createTextNode('Title color'));group('COLOR',colorRow);
  } else {
    const speed=document.createElement('select');speed.className='editor-select';for(const [value,text] of [['0.5','0.5×'],['0.75','0.75×'],['1','Normal'],['1.25','1.25×'],['1.5','1.5×'],['2','2×']]){const opt=document.createElement('option');opt.value=value;opt.textContent=text;opt.selected=Number(value)===(clip.speed||1);speed.append(opt)}speed.onchange=()=>{clip.speed=Number(speed.value);renderAll()};group('SPEED',label('Playback speed',speed));
    const filter=document.createElement('div');filter.className='choice-row';for(const [value,text] of [['none','Original'],['warm','Warm'],['mono','Mono'],['cool','Cool'],['vivid','Vivid'],['fade','Soft']]){const button=document.createElement('button');button.type='button';button.className=`choice-button${(clip.filter||'none')===value?' is-active':''}`;button.textContent=text;button.onclick=()=>{clip.filter=value;renderPreviewAtTime();renderInspector()};filter.append(button)}group('LOOK',filter);
    if(clip.track==='video') { const fit=document.createElement('select');fit.className='editor-select';for(const [value,text] of [['contain','Fit inside'],['cover','Fill frame']]){const option=document.createElement('option');option.value=value;option.textContent=text;option.selected=(clip.fit||'contain')===value;fit.append(option)}fit.onchange=()=>{clip.fit=fit.value;els.video.style.objectFit=fit.value;els.image.style.objectFit=fit.value};group('FRAMING',label('Media fit',fit)); }
    const volume=document.createElement('div');volume.className='range-field';const range=document.createElement('input');range.type='range';range.min='0';range.max='150';range.value=clip.volume??100;const output=document.createElement('output');output.textContent=`${range.value}%`;range.oninput=()=>{clip.volume=Number(range.value);output.textContent=`${range.value}%`;els.video.volume=Math.min(1,clip.volume/100)};volume.append(range,output);group('AUDIO',label('Clip volume',volume));
  }
  const actions=document.createElement('div');actions.className='inspector-actions';const duplicate=document.createElement('button');duplicate.type='button';duplicate.textContent='Duplicate';duplicate.onclick=()=>{const copy={...clip,id:uid(),offset:clip.offset+clipDuration(clip)};state.clips.push(copy);selectClip(copy);recordUndo()};const remove=document.createElement('button');remove.type='button';remove.textContent='Remove clip';remove.onclick=()=>deleteSelected();actions.append(duplicate,remove);els.inspector.append(actions);
  if(media){const hint=document.createElement('p');hint.className='field-hint';hint.textContent=media.name;els.inspector.append(hint)}
}

function updateTimes(){ $('#currentTime').textContent=fmt(state.time); $('#totalTime').textContent=fmt(duration()||mediaById(state.currentClip)?.duration||0); const px=Math.max(600,els.timeline.clientWidth-125)/Math.max(10,duration())*(state.zoom/100);const x=state.time*px;els.playhead.style.left=`${x}px`;els.playheadLine.style.left=`${105+x}px`; }
function renderAll(){renderMedia();renderTimeline();renderInspector();renderPreviewAtTime()}
function recordUndo(){const snapshot=state.clips.map(c=>({...c}));if(JSON.stringify(snapshot)!==JSON.stringify(state.undo.at(-1))){state.undo.push(snapshot);if(state.undo.length>30)state.undo.shift();state.redo.length=0;}}
function undoEdit(){if(!state.undo.length)return notify('Nothing to undo.');state.redo.push(state.clips.map(c=>({...c})));state.clips=state.undo.pop().map(c=>({...c}));state.selected=null;renderAll();notify('Edit undone')}
function redoEdit(){if(!state.redo.length)return notify('Nothing to redo.');state.undo.push(state.clips.map(c=>({...c})));state.clips=state.redo.pop().map(c=>({...c}));state.selected=null;renderAll();notify('Edit restored')}
function openInspector(){const mediaPanel=$('#mediaPanel');mediaPanel.classList.remove('is-open');const panel=$('#inspectorPanel');panel.classList.add('is-open');panel.setAttribute('aria-hidden','false');if(window.matchMedia('(max-width:760px)').matches)$('#drawerScrim').classList.add('is-visible')}
function closeEditorDrawers(){const media=$('#mediaPanel'),inspector=$('#inspectorPanel');media.classList.remove('is-open');inspector.classList.remove('is-open');inspector.setAttribute('aria-hidden','true');$('#drawerScrim').classList.remove('is-visible')}
function setEditorTool(name){$('.rail-tool').forEach(button=>{const active=button.dataset.tool===name;button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active))});if(name==='media'){if(window.matchMedia('(max-width:760px)').matches){const panel=$('#mediaPanel'),open=!panel.classList.contains('is-open');closeEditorDrawers();if(open){panel.classList.add('is-open');$('#drawerScrim').classList.add('is-visible')}}}else if(name==='audio'){const audio=$('.media-tab[data-filter="audio"]');audio.click();if(window.matchMedia('(max-width:760px)').matches){closeEditorDrawers();$('#mediaPanel').classList.add('is-open');$('#drawerScrim').classList.add('is-visible')}}else if(name==='text'){addText();openInspector()}else if(name==='properties'){openInspector()}}
function deleteSelected(){const index=state.clips.findIndex(c=>c.id===state.selected);if(index<0)return;recordUndo();const [removed]=state.clips.splice(index,1);state.selected=null;if(removed.track==='video'||removed.track==='audio')state.currentClip=null;renderAll();notify('Clip removed')}
function splitSelected(){const clip=clipById(state.selected);if(!clip||clip.track==='text')return;const at=Math.max(clip.start+.15,Math.min(clip.end-.15,clip.start+(state.time-clip.offset)*(clip.speed||1)));if(at<=clip.start||at>=clip.end)return notify('Move the playhead inside the clip first.',true);recordUndo();const right={...clip,id:uid(),start:at,offset:state.time};clip.end=at;state.clips.push(right);selectClip(right);notify('Clip split at playhead')}
function seek(time){state.time=Math.max(0,Math.min(duration(),time));renderPreviewAtTime();const clip=state.clips.find(c=>c.track==='video'&&state.time>=c.offset&&state.time<=c.offset+clipDuration(c));if(clip&&mediaById(clip.mediaId)?.kind==='video'){const target=clip.start+Math.max(0,state.time-clip.offset)*(clip.speed||1);if(Math.abs(els.video.currentTime-target)>.2)els.video.currentTime=Math.min(target,mediaById(clip.mediaId).duration)} }
function play(){const playable=state.clips.filter(c=>c.track==='video'&&mediaById(c.mediaId)?.kind==='video').sort((a,b)=>a.offset-b.offset);if(!playable.length)return notify('Add a video clip to preview playback.',true);if(state.playing){state.playing=false;els.video.pause();$('#playButton').textContent='▶';$('#playButton').setAttribute('aria-label','Play');return}let clip=playable.find(c=>state.time>=c.offset&&state.time<c.offset+clipDuration(c))||playable.find(c=>c.offset>=state.time)||playable[0];if(state.time>=duration())state.time=0;state.playing=true;$('#playButton').textContent='Ⅱ';$('#playButton').setAttribute('aria-label','Pause');startClipPlayback(clip);}
function startClipPlayback(clip){if(!state.playing)return;if(!clip){state.playing=false;$('#playButton').textContent='▶';return}state.selected=clip.id;const media=mediaById(clip.mediaId);if(!media){state.playing=false;return}state.currentClip=media.id;els.video.src=media.url;els.video.hidden=false;els.image.hidden=true;els.empty.hidden=true;els.video.currentTime=clip.start;els.video.playbackRate=clip.speed||1;els.video.volume=state.muted?0:(clip.volume??100)/100;els.video.style.filter=filterCss(clip.filter);els.video.onended=()=>{state.time=clip.offset+clipDuration(clip);const next=playableNext(clip);if(next&&state.playing){state.time=next.offset;startClipPlayback(next)}else{state.playing=false;$('#playButton').textContent='▶';$('#playButton').setAttribute('aria-label','Play');renderPreviewAtTime()}};els.video.ontimeupdate=()=>{if(!state.playing)return;state.time=clip.offset+Math.max(0,els.video.currentTime-clip.start)/(clip.speed||1);renderPreviewAtTime()};els.video.play().catch(()=>{state.playing=false;$('#playButton').textContent='▶';notify('Browser could not play this video.',true)});renderTimeline();renderInspector();}
function playableNext(clip){return state.clips.filter(c=>c.track==='video'&&mediaById(c.mediaId)?.kind==='video'&&c.offset>=clip.offset+clipDuration(clip)-.01).sort((a,b)=>a.offset-b.offset)[0]}

function addText(){const clip={id:uid(),track:'text',mediaId:null,start:0,end:4,offset:state.time,text:'Your title',fontSize:34,color:'#ffffff'};state.clips.push(clip);state.selected=clip.id;renderAll();notify('Text layer added')}
function saveProject(){const record={id:'current',name:els.projectName.value.trim()||'Untitled video',media:state.media.map(({id,name,kind,duration,file})=>({id,name,kind,duration,file})),clips:state.clips,updated:Date.now()};dbCall('readwrite',store=>store.put(record)).then(()=>{els.status.textContent='Saved on this device';$('#saveHint').textContent='Saved just now';notify('Project saved in this browser')}).catch(()=>notify('Could not save to this browser.',true));}
async function restoreProject(){try{const record=await dbCall('readonly',store=>store.get('current'));if(!record)return;els.projectName.value=record.name||'Untitled video';state.clips=record.clips||[];state.media=[];for(const item of record.media||[]){if(!item.file)continue;const media={id:item.id,name:item.name,kind:item.kind,file:item.file,url:URL.createObjectURL(item.file),duration:item.duration||0};state.media.push(media);if(media.kind!=='image'){const probe=document.createElement(media.kind);probe.preload='metadata';probe.src=media.url;probe.onloadedmetadata=()=>{media.duration=Number.isFinite(probe.duration)?probe.duration:media.duration;renderMedia();renderTimeline()}}}renderAll();if(state.media[0])selectMedia(state.media[0]);els.status.textContent='Restored from this device';}catch{notify('Could not open the saved project.',true)}}

function exportVideo(){
  const sequence=state.clips.filter(c=>c.track==='video').sort((a,b)=>a.offset-b.offset);if(!sequence.length)return notify('Add video clips to the timeline before exporting.',true);
  if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return notify('Video export needs a desktop browser with MediaRecorder support.',true);
  const canvas=document.createElement('canvas');const [ratioWidth,ratioHeight]=($('#previewStage').dataset.ratio||'16:9').split(':').map(Number);canvas.width=ratioWidth>=ratioHeight?1280:720;canvas.height=Math.round(canvas.width*ratioHeight/ratioWidth);const ctx=canvas.getContext('2d');const stream=canvas.captureStream(30);const mime=['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(type=>MediaRecorder.isTypeSupported(type));if(!mime)return notify('This browser does not support local video export.',true);
  const recorder=new MediaRecorder(stream,{mimeType:mime});const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onstop=()=>{const blob=new Blob(chunks,{type:mime});const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=(els.projectName.value.trim().replace(/[^a-z0-9-_]+/gi,'-')||'klicqq-video')+'.webm';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);$('#exportVideo').disabled=false;$('#exportVideo').innerHTML='<span>↗</span> Export';notify('Export finished. Your video was downloaded.')};
  $('#exportVideo').disabled=true;$('#exportVideo').textContent='Rendering…';state.playing=true;let index=0;recorder.start(250);
  const draw=()=>{if(!state.playing)return;const clip=sequence[index];if(!clip){state.playing=false;recorder.stop();return}const media=mediaById(clip.mediaId);if(!media){index++;requestAnimationFrame(draw);return}if(media.kind==='image'){const img=new Image();img.onload=()=>{ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);drawFitted(ctx,img,canvas,clip.fit);drawExportTitle(ctx,clip);index++;requestAnimationFrame(draw)};img.src=media.url;return}if(els.video.src!==media.url){els.video.src=media.url;els.video.onloadedmetadata=()=>{els.video.currentTime=clip.start;els.video.playbackRate=clip.speed||1;els.video.play().then(()=>requestAnimationFrame(draw)).catch(()=>{index++;requestAnimationFrame(draw)})};return}if(els.video.currentTime>=clip.end){els.video.pause();index++;requestAnimationFrame(draw);return}ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.filter=filterCss(clip.filter);drawFitted(ctx,els.video,canvas,clip.fit);ctx.filter='none';drawExportTitle(ctx,clip);requestAnimationFrame(draw)};draw();
}
function drawFitted(ctx,source,canvas,fit='contain'){const sw=source.videoWidth||source.naturalWidth||canvas.width,sh=source.videoHeight||source.naturalHeight||canvas.height,scale=fit==='cover'?Math.max(canvas.width/sw,canvas.height/sh):Math.min(canvas.width/sw,canvas.height/sh),w=sw*scale,h=sh*scale;ctx.drawImage(source,(canvas.width-w)/2,(canvas.height-h)/2,w,h)}
function drawExportTitle(ctx,clip){const title=state.clips.find(c=>c.track==='text'&&c.offset<=clip.offset+clipDuration(clip)&&c.offset+clipDuration(c)>=clip.offset);if(!title)return;ctx.font=`700 ${title.fontSize*1.5}px 'Space Grotesk', sans-serif`;ctx.fillStyle=title.color||'#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='#000';ctx.shadowBlur=14;ctx.fillText(title.text||'Your title',ctx.canvas.width/2,ctx.canvas.height/2,ctx.canvas.width*.88);ctx.shadowBlur=0}

$('#addMedia').onclick=()=>els.file.click();$('#emptyImport').onclick=()=>els.file.click();els.drop.onclick=()=>els.file.click();els.file.onchange=event=>{addFiles(event.target.files);els.file.value=''};for(const event of ['dragenter','dragover'])els.drop.addEventListener(event,e=>{e.preventDefault();els.drop.classList.add('is-dragging')});for(const event of ['dragleave','drop'])els.drop.addEventListener(event,e=>{e.preventDefault();els.drop.classList.remove('is-dragging')});els.drop.addEventListener('drop',e=>addFiles(e.dataTransfer.files));
document.addEventListener('dragover',event=>{if(event.dataTransfer.types.includes('application/klicqq-media'))event.preventDefault()});[els.videoTrack,els.audioTrack,els.textTrack].forEach(lane=>{lane.addEventListener('dragover',e=>{e.preventDefault();lane.classList.add('is-dragging')});lane.addEventListener('dragleave',()=>lane.classList.remove('is-dragging'));lane.addEventListener('drop',event=>{event.preventDefault();lane.classList.remove('is-dragging');const mediaId=event.dataTransfer.getData('application/klicqq-media');if(mediaId){const media=mediaById(mediaId);if(media)addClip(media)}else{const id=event.dataTransfer.getData('application/klicqq-clip');const clip=clipById(id);if(clip){const nodes=[...lane.querySelectorAll('.timeline-clip')],before=nodes.find(node=>event.clientX<node.getBoundingClientRect().left+node.getBoundingClientRect().width/2);if(clip.track!==lane.dataset.track&&clip.track!=='text')return notify('Move clips within their track.',true);const list=state.clips.filter(c=>c.track===clip.track&&c.id!==clip.id);const beforeClip=before&&clipById(before.dataset.id);if(beforeClip){clip.offset=beforeClip.offset;const index=state.clips.indexOf(beforeClip);state.clips.splice(index,0,...state.clips.splice(state.clips.indexOf(clip),1))}else clip.offset=Math.max(0,duration()-clipDuration(clip));renderAll()}}})});
$$('.media-tab').forEach(button=>button.onclick=()=>{$$('.media-tab').forEach(tab=>tab.classList.toggle('is-active',tab===button));state.filter=button.dataset.filter;renderMedia()});$('#mediaSearch').oninput=e=>{state.query=e.target.value.toLowerCase();renderMedia()};
$('#playButton').onclick=play;$('#mutePreview').onclick=()=>{state.muted=!state.muted;els.video.muted=state.muted;$('#mutePreview').textContent=state.muted?'◖̸':'◖';$('#mutePreview').setAttribute('aria-label',state.muted?'Unmute preview':'Mute preview')};$('#previousFrame').onclick=()=>seek(state.time-.04);$('#nextFrame').onclick=()=>seek(state.time+.04);
$('#splitClip').onclick=splitSelected;$('#deleteClip').onclick=deleteSelected;$('#addText').onclick=()=>{addText();if(window.matchMedia('(max-width:760px)').matches)openInspector()};$('#timelineZoom').oninput=e=>{state.zoom=Number(e.target.value);renderTimeline()};$('#zoomIn').onclick=()=>{$('#timelineZoom').value=Math.min(160,Number($('#timelineZoom').value)+10);$('#timelineZoom').oninput({target:$('#timelineZoom')})};$('#zoomOut').onclick=()=>{$('#timelineZoom').value=Math.max(60,Number($('#timelineZoom').value)-10);$('#timelineZoom').oninput({target:$('#timelineZoom')})};
els.ruler.onclick=event=>{const rect=els.ruler.getBoundingClientRect();const total=Math.max(10,duration());const px=Math.max(600,els.timeline.clientWidth-125)/total*(state.zoom/100);seek((event.clientX-rect.left)/px)};
$('#saveProject').onclick=saveProject;$('#openProject').onclick=restoreProject;$('#exportVideo').onclick=exportVideo;$('#undoButton').onclick=undoEdit;$('#redoButton').onclick=redoEdit;$('#addMedia').onclick=()=>els.file.click();$('#emptyImport').onclick=()=>els.file.click();$('#previewImportText').onclick=()=>els.file.click();$('#closeMedia').onclick=closeEditorDrawers;$('#closeInspector').onclick=closeEditorDrawers;$('#drawerScrim').onclick=closeEditorDrawers;$('.rail-tool').forEach(button=>button.onclick=()=>setEditorTool(button.dataset.tool));$('#ratioToggle').onclick=()=>{const ratios=['16:9','9:16','1:1','4:3'];const stage=$('#previewStage');const next=ratios[(ratios.indexOf(stage.dataset.ratio)+1)%ratios.length];stage.dataset.ratio=next;$('#previewSize').textContent=next+' · 1080p';$('#ratioToggle').setAttribute('aria-label','Canvas ratio '+next);notify('Canvas set to '+next)};$('#fullscreenPreview').onclick=()=>els.stage.classList.toggle('preview-expanded');$('#helpButton').onclick=()=>notify('Space: play or pause · Delete: remove clip · S: split at playhead');
document.addEventListener('keydown',event=>{if(event.target.matches('input,textarea,select,[contenteditable=true]'))return;if(event.code==='Space'){event.preventDefault();play()}if(event.key==='Delete'||event.key==='Backspace')deleteSelected();if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){event.preventDefault();saveProject()}if(event.key.toLowerCase()==='s'&&!event.ctrlKey&&!event.metaKey)splitSelected()});
$('#projectName').onchange=()=>{els.status.textContent='Project name changed';};
window.addEventListener('resize',()=>renderTimeline());
Promise.resolve().then(async()=>{try{state.db=await openDb();await restoreProject()}catch{notify('Browser storage is unavailable. You can still edit this session.',true)}renderAll()});
