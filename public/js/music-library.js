(() => {
  const tracks = [
    {id:'sunroom',title:'Sunroom',artist:'Klicqq Studio',style:'warm',root:57,bpm:84,wave:'triangle'},
    {id:'soft-focus',title:'Soft Focus',artist:'Klicqq Studio',style:'calm',root:53,bpm:72,wave:'sine'},
    {id:'new-motion',title:'New Motion',artist:'Klicqq Studio',style:'bright',root:60,bpm:112,wave:'triangle'}
  ];
  const cover = {warm:'linear-gradient(145deg,#f7c391,#c6785d)',calm:'linear-gradient(145deg,#cbd8e5,#868daf)',bright:'linear-gradient(145deg,#d9fa68,#86a940)'};
  const cache = new Map();
  function wav(buffer){
    const samples=buffer.getChannelData(0),bytes=new ArrayBuffer(44+samples.length*2),view=new DataView(bytes);
    const write=(at,value)=>{for(let i=0;i<value.length;i++)view.setUint8(at+i,value.charCodeAt(i))};
    write(0,'RIFF');view.setUint32(4,36+samples.length*2,true);write(8,'WAVE');write(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,buffer.sampleRate,true);view.setUint32(28,buffer.sampleRate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);write(36,'data');view.setUint32(40,samples.length*2,true);
    for(let i=0;i<samples.length;i++){const s=Math.max(-1,Math.min(1,samples[i]));view.setInt16(44+i*2,s<0?s*32768:s*32767,true)}return new Blob([bytes],{type:'audio/wav'});
  }
  async function makeSound(track){
    if(cache.has(track.id))return cache.get(track.id);
    const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;if(!Offline)throw new Error('This browser does not support the sound preview.');
    const rate=22050,duration=12,ctx=new Offline(1,rate*duration,rate),master=ctx.createGain();master.gain.value=.18;master.connect(ctx.destination);
    const beat=60/track.bpm,scale=scales;
    for(let step=0;step<Math.ceil(duration/(beat/2));step++){
      const time=step*beat/2,semi=scale[step%scale.length],octave=step%8===0?-12:0,freq=440*Math.pow(2,(track.root+semi+octave-69)/12);
      const osc=ctx.createOscillator(),env=ctx.createGain();osc.type=track.wave;osc.frequency.value=freq;env.gain.setValueAtTime(.0001,time);env.gain.exponentialRampToValueAtTime(step%2===0?.48:.22,time+.018);env.gain.exponentialRampToValueAtTime(.0001,time+beat*.44);osc.connect(env).connect(master);osc.start(time);osc.stop(Math.min(duration,time+beat*.46));
      if(step%2===0){const bass=ctx.createOscillator(),bassEnv=ctx.createGain();bass.type='sine';bass.frequency.value=freq/2;bassEnv.gain.setValueAtTime(.0001,time);bassEnv.gain.exponentialRampToValueAtTime(.32,time+.025);bassEnv.gain.exponentialRampToValueAtTime(.0001,time+beat*.7);bass.connect(bassEnv).connect(master);bass.start(time);bass.stop(Math.min(duration,time+beat*.72))}
    }
    const blob=wav(await ctx.startRendering());cache.set(track.id,blob);return blob;
  }
  function render(){
    const list=document.getElementById('musicTrackList');if(!list)return;list.replaceChildren();
    for(const track of tracks){const row=document.createElement('button');row.type='button';row.className='music-track';row.dataset.track=track.id;const art=document.createElement('span');art.className='music-track-cover';art.style.background=cover[track.style];art.textContent='♫';const copy=document.createElement('span');copy.className='music-track-copy';const name=document.createElement('strong');name.textContent=track.title;const by=document.createElement('small');by.textContent=track.artist+' · instrumental';copy.append(name,by);const action=document.createElement('span');action.className='music-track-action';action.textContent='Preview';row.append(art,copy,action);row.onclick=async()=>{row.disabled=true;action.textContent='Loading…';try{const blob=await makeSound(track),file=new File([blob],track.id+'.wav',{type:'audio/wav'});document.querySelectorAll('.music-track').forEach(x=>x.classList.toggle('selected',x===row));action.textContent='Selected';document.dispatchEvent(new CustomEvent('klicqq:music-selected',{detail:{file,title:track.title,artist:track.artist,cover:cover[track.style],trackId:track.id}}))}catch(error){action.textContent='Unavailable';document.getElementById('storyComposeStatus').textContent=error.message}finally{row.disabled=false}};list.append(row)}
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',render,{once:true});else render();
})();
