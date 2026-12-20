class SquishyVoice {
  constructor(online){
    this.online=online;
    this.peers=new Map();
    this.muted=new Set();
    this.decoder=new TextDecoder();
    this.epoch=0;
    this.root=document.createElement('div');
    this.root.id='voice';this.root.hidden=true;
    this.root.innerHTML=`
      <button id="voice-open" aria-controls="voice-panel" aria-expanded="false">Voice</button>
      <section id="voice-panel" aria-label="Friends voice chat" hidden>
        <header>Friends voice <button id="voice-close" aria-label="Close voice controls">×</button></header>
        <p id="voice-hint">Anyone in this invite room can join and listen. Only share invites with friends.</p>
        <p id="voice-status" role="status"></p>
        <button id="voice-join">Join muted</button>
        <div id="voice-actions" hidden>
          <button id="voice-mic">Turn on mic</button>
          <button id="voice-leave">Leave voice</button>
        </div>
        <div id="voice-list"></div>
      </section>`;
    document.getElementById('wstage').append(this.root);
    const get=id=>this.root.querySelector('#voice-'+id);
    for(const key of ['open','panel','hint','status','actions','list','mic'])this[key]=get(key);
    this.joinButton=get('join');
    this.open.onclick=()=>this.show(this.panel.hidden);
    get('close').onclick=()=>this.show(false);
    this.joinButton.onclick=()=>this.join();
    this.mic.onclick=()=>this.stream?this.mute():this.startMic();
    get('leave').onclick=()=>this.leave();
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.leave()});
    const world=document.getElementById('world');
    new MutationObserver(()=>{if(world.hidden)this.leave()}).observe(world,{attributes:true,attributeFilter:['hidden']});
  }
  show(on){
    this.panel.hidden=!on;
    this.open.setAttribute('aria-expanded',String(on));
  }
  available(on){
    if(!on){this.leave();this.muted.clear();this.show(false)}
    this.root.hidden=!on;
  }
  signal(action,on){return this.online.send({type:'voice',action,on})}
  async join(){
    if(this.context||!this.online.code)return;
    this.joinButton.disabled=true;
    this.status.textContent='Connecting…';
    try{
      const ctx=this.context=new AudioContext({latencyHint:'interactive'});
      await ctx.resume();
      if(this.context!==ctx)return;
      if(!this.signal('join'))throw Error();
      this.timer=setTimeout(()=>this.leave('Could not join. Please retry.'),8000);
    }catch{this.leave('Audio unavailable. Try again in your browser.')}
  }
  roster(msg){
    if(!this.context)return;
    if(msg.error)return this.leave(msg.error);
    clearTimeout(this.timer);
    this.joined=true;
    this.hint.hidden=this.joinButton.hidden=true;
    this.actions.hidden=false;
    this.list.replaceChildren();
    for(const [id,peer] of this.peers){
      if(!msg.members.some(m=>m.id===id)){
        peer.gain.disconnect();this.peers.delete(id);
      }
    }
    for(const member of msg.members){
      if(member.id===this.online.id)continue;
      let peer=this.peers.get(member.id);
      if(!peer){
        const gain=this.context.createGain();
        gain.connect(this.context.destination);
        peer={gain,next:0,muted:this.muted.has(member.id)};this.peers.set(member.id,peer);
      }
      peer.mic=member.mic;
      const row=document.createElement('div'),name=document.createElement('span'),toggle=document.createElement('button');
      peer.row=row;
      name.textContent=member.name+(member.mic?'':' · mic off');
      const refresh=()=>{
        peer.gain.gain.value=peer.muted?0:1;
        toggle.textContent=peer.muted?'Unmute':'Mute';
        toggle.setAttribute('aria-label',toggle.textContent+' '+member.name);
      };
      toggle.onclick=()=>{
        peer.muted=!peer.muted;
        if(peer.muted)this.muted.add(member.id);
        else this.muted.delete(member.id);
        refresh();
      };
      refresh();row.append(name,toggle);this.list.append(row);
    }
    this.refresh();
  }
  refresh(){
    this.open.textContent=!this.joined?'Voice':this.stream?'Mic on':'Muted';
    this.open.classList.toggle('live',!!this.stream);
    this.mic.textContent=this.stream?'Mute mic':'Turn on mic';
    this.status.textContent=this.joined?(this.peers.size+1)+' in voice · '+(this.stream?'Mic on':'Mic off'):'';
  }
  async startMic(){
    if(!this.joined||this.stream)return;
    const epoch=++this.epoch,ctx=this.context;
    this.mic.disabled=true;
    this.status.textContent='Waiting for microphone permission…';
    try{
      await ctx.resume();
      if(epoch!==this.epoch)return;
      if(!this.loaded){await ctx.audioWorklet.addModule('/assets/voice-input.js');if(epoch!==this.epoch)return;this.loaded=true}
      const stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
      if(epoch!==this.epoch){stream.getTracks().forEach(t=>t.stop());return}
      this.stream=stream;
      stream.getAudioTracks()[0].onended=()=>{if(this.stream===stream)this.mute()};
      this.input=ctx.createMediaStreamSource(stream);
      this.processor=new AudioWorkletNode(ctx,'voice-input',{numberOfOutputs:0});
      this.processor.port.onmessage=({data})=>{
        const ws=this.online.socket;
        if(this.stream===stream&&ws?.readyState===1&&ws.bufferedAmount<8192)ws.send(data);
      };
      if(!this.signal('mic',true))throw Error();
      this.input.connect(this.processor);
      this.refresh();
    }catch(error){
      if(epoch!==this.epoch)return;
      this.mute();
      this.status.textContent=error.name==='NotAllowedError'?'Mic blocked. Allow microphone access to speak.':'Mic unavailable. You can still listen.';
    }finally{if(epoch===this.epoch)this.mic.disabled=false}
  }
  mute(){
    this.epoch++;
    this.mic.disabled=false;
    this.stream?.getTracks().forEach(t=>t.stop());
    if(this.stream)this.signal('mic',false);
    this.input?.disconnect();this.processor?.port.close();
    this.input=this.processor=this.stream=null;
    this.refresh();
  }
  leave(message=''){
    clearTimeout(this.timer);
    if(this.context){
      this.mute();
      if(!this.signal('leave'))this.online.socket?.close();
      this.context.close().catch(()=>{});
    }
    this.context=null;this.loaded=this.joined=false;
    this.peers.clear();this.list.replaceChildren();
    this.joinButton.disabled=this.hint.hidden=this.joinButton.hidden=false;
    this.actions.hidden=true;
    this.refresh();this.status.textContent=message;
  }
  receive(data){
    if(!this.joined||data.byteLength!==1316)return;
    const peer=this.peers.get(this.decoder.decode(new Uint8Array(data,0,36)));
    const ctx=this.context;
    if(!peer?.mic||peer.muted||ctx.state!=='running'||peer.next>ctx.currentTime+.25)return;
    const pcm=new Int16Array(data,36),buffer=ctx.createBuffer(1,640,16000),out=buffer.getChannelData(0);
    let peak=0;
    for(let i=0;i<pcm.length;i++){out[i]=pcm[i]/32768;peak=Math.max(peak,Math.abs(out[i]))}
    if(peak>.025){
      peer.row.classList.add('speaking');clearTimeout(peer.light);
      peer.light=setTimeout(()=>peer.row.classList.remove('speaking'),300);
    }
    const source=ctx.createBufferSource();
    source.buffer=buffer;source.connect(peer.gain);
    if(peer.next<ctx.currentTime)peer.next=ctx.currentTime+.07;
    source.start(peer.next);peer.next+=buffer.duration;
  }
}
