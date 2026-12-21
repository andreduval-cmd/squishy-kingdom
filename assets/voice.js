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
      <section id="voice-panel" aria-label="Voice chat" hidden>
        <header>Voice chat <button id="voice-close" aria-label="Close voice controls">×</button></header>
        <p id="voice-status" role="status"></p>
        <div id="voice-options">
          <strong>Game Voice</strong>
          <p>Voices fade with distance. Nearby players can hear you, including strangers in public rooms.</p>
          <button id="voice-join">Join nearby muted</button>
          <hr>
          <strong>Party Chat</strong>
          <p>Talk at any distance in this game room. Share the party code only with friends. Everyone joins muted.</p>
          <button id="voice-create">Start party</button>
          <form id="voice-form">
            <input id="voice-code" aria-label="Party code" maxlength="10" placeholder="Party code" autocomplete="off" spellcheck="false" required>
            <button>Join party</button>
          </form>
        </div>
        <div id="voice-party" hidden>
          <button id="voice-copy" title="Copy party code"></button>
          <button id="voice-friends">Invite friends</button>
          <p>Invite a friend directly or share the code privately in this game room.</p>
        </div>
        <div id="voice-actions" hidden>
          <button id="voice-mic">Turn on mic</button>
          <button id="voice-leave">Leave voice</button>
        </div>
        <div id="voice-list"></div>
        <p id="voice-switch" hidden>Leave voice to switch channels.</p>
      </section>`;
    document.getElementById('wstage').append(this.root);
    const get=id=>this.root.querySelector('#voice-'+id);
    for(const key of ['open','panel','options','status','actions','list','mic','code','party','copy'])this[key]=get(key);
    get('friends').onclick=()=>online.friends.open();
    get('join').onclick=()=>this.join('nearby');
    get('create').onclick=()=>this.join('create');
    get('form').onsubmit=e=>{e.preventDefault();this.join('party',this.code.value.trim())};
    this.code.addEventListener('keydown',e=>e.stopPropagation());
    this.copy.onclick=async()=>{
      const code=this.partyCode;
      try{
        await navigator.clipboard.writeText(code);
        if(code===this.partyCode)this.copy.textContent='Copied · '+code;
      }catch{this.copy.textContent='Party code · '+code}
    };
    this.open.onclick=()=>this.show(this.panel.hidden);
    get('close').onclick=()=>this.show(false);
    this.mic.onclick=()=>this.stream?this.mute():this.startMic();
    get('leave').onclick=()=>this.leave();
    document.addEventListener('visibilitychange',()=>{
      if(!this.partyCode){
        if(document.hidden)this.leave();
        return;
      }
      // Keep the code alive while the host switches apps to share it.
      // Returning to the game never restarts microphone capture.
      if(document.hidden){
        this.mute();
        this.context.suspend().catch(()=>{});
      }else{
        this.context.resume().catch(()=>{});
      }
    });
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
  async join(channel,code){
    if(this.context||!this.online.connected)return;
    this.options.inert=true;
    this.status.textContent='Connecting…';
    try{
      const ctx=this.context=new AudioContext({latencyHint:'interactive'});
      await ctx.resume();
      if(this.context!==ctx)return;
      if(!this.online.send({type:'voice',action:'join',channel,code}))throw Error();
      this.timer=setTimeout(()=>this.leave('Could not join. Please retry.'),8000);
    }catch{this.leave('Audio unavailable. Try again in your browser.')}
  }
  roster(msg){
    if(!this.context)return;
    if(msg.error)return this.leave(msg.error);
    clearTimeout(this.timer);
    this.joined=true;
    this.options.hidden=true;
    this.partyCode=msg.code;
    this.party.hidden=!msg.code;
    if(msg.code)this.copy.textContent='Copy code · '+msg.code;
    this.actions.hidden=this.root.querySelector('#voice-switch').hidden=false;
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
        gain.gain.value=0;
        peer={gain,next:0,level:0,muted:this.muted.has(member.id)};this.peers.set(member.id,peer);
      }
      peer.mic=member.mic;
      const row=document.createElement('div'),name=document.createElement('span'),toggle=document.createElement('button');
      peer.row=row;
      name.textContent=member.name+(member.mic?'':' · mic off');
      const refresh=()=>{
        if(peer.muted){
          peer.gain.gain.cancelScheduledValues(0);
          peer.gain.gain.value=peer.level=0;
          peer.row.classList.remove('speaking');
        }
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
    const mode=this.partyCode?'Party':'Nearby';
    this.open.textContent=!this.joined?'Voice':mode+(this.stream?' · Live':' · Muted');
    this.open.classList.toggle('live',!!this.stream);
    this.mic.textContent=this.stream?'Mute mic':'Turn on mic';
    this.status.textContent=this.joined?(this.partyCode?'Party Chat · '+(this.peers.size+1)+'/8':'Game Voice · '+this.peers.size+' nearby')+' · '+(this.stream?'Mic on':'Mic off'):'';
  }
  async startMic(){
    if(document.hidden||!this.joined||this.stream)return;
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
    this.options.inert=this.options.hidden=false;
    this.partyCode=null;this.code.value='';
    this.party.hidden=true;
    this.actions.hidden=this.root.querySelector('#voice-switch').hidden=true;
    this.refresh();this.status.textContent=message;
  }
  receive(data){
    if(document.hidden||!this.joined||data.byteLength!==1318)return;
    const peer=this.peers.get(this.decoder.decode(new Uint8Array(data,0,36)));
    const ctx=this.context;
    if(!peer?.mic||peer.muted||ctx.state!=='running'||peer.next>ctx.currentTime+.25)return;
    const level=new DataView(data).getUint16(36,true)/65535;
    if(level!==peer.level){
      peer.gain.gain.setTargetAtTime(level,ctx.currentTime,.045);
      peer.level=level;
    }
    const pcm=new Int16Array(data,38),buffer=ctx.createBuffer(1,640,16000),out=buffer.getChannelData(0);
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
