class SquishyFriends {
  constructor(online){
    this.online=online;
    this.button=document.createElement('button');
    this.button.id='friends-open';this.button.textContent='Friends';this.button.hidden=true;
    this.button.onclick=()=>this.open();
    document.getElementById('wstage').append(this.button);
    this.panel=document.createElement('dialog');
    this.panel.id='friends-panel';
    this.panel.setAttribute('aria-label','Friends');
    this.panel.innerHTML=`<header><strong>Friends</strong><button aria-label="Close friends">×</button></header>
      <p role="status"></p><div class="friend-list"></div>
      <footer>Saved for this browser. Only accepted friends see when you’re online. Invitations expire after two minutes.</footer>`;
    document.body.append(this.panel);
    this.panel.querySelector('button').onclick=()=>this.panel.close();
    this.panel.onkeydown=e=>e.stopPropagation();
    this.list=this.panel.querySelector('.friend-list');
    this.status=this.panel.querySelector('[role=status]');
    this.reset();
  }
  reset(){
    this.button.hidden=true;
    this.panel.close();
    this.data=null;this.pending=null;
  }
  send(action,id,code){
    if(!this.online.send({type:'social',action,id,code}))this.note('Reconnect to invite friends.');
  }
  note(text){
    if(this.panel.open)this.status.textContent=text;
    else if(estateWorldSession)document.querySelector('.estate-world-status').textContent=text;
    else toast(text);
  }
  open(){
    if(!this.data)return this.note('Join a multiplayer room to see your friends.');
    WS.k={};this.online.voice.show(false);
    this.status.textContent='';
    this.render();
    this.panel.showModal();
  }
  update(msg){
    this.data=msg;
    const count=msg.invites.length+msg.contacts.filter(c=>c.status==='received').length;
    this.button.hidden=false;
    this.button.textContent=count?'Friends · '+count:'Friends';
    this.button.classList.toggle('pending',!!count);
    const estateButton=document.querySelector('[data-friends]');
    if(estateButton)estateButton.textContent=this.button.textContent;
    if(this.panel.open)this.render();
  }
  party(id){
    const v=this.online.voice;
    if(v.partyCode)return this.send('party',id);
    v.leave();this.pending=id;
    this.status.textContent='Starting Party Chat…';
    v.join('create');
  }
  voiceReady(msg){
    if(!this.pending)return;
    if(msg.code)this.send('party',this.pending);
    else this.note(msg.error||'Unable to start the party.');
    this.pending=null;
  }
  kingdom(id){
    this.panel.close();
    if(!estateWorldSession)enterEstateWorld();
    estateWorldSession?.inviteFriend(id);
  }
  respond(invite){
    if(invite.kind==='kingdom')return this.send('visit',invite.id);
    this.panel.close();
    estateWorldSession?.close();
    const v=this.online.voice;
    v.leave();v.show(true);v.join('invite',invite.id);
  }
  visit(code){
    this.panel.close();
    estateWorldSession?.close();enterEstateWorld(code);
  }
  render(){
    const {contacts,nearby,invites}=this.data;
    const list=this.list;
    list.replaceChildren();
    function element(tag,parent,text){
      const el=document.createElement(tag);
      if(text)el.textContent=text;
      parent.append(el);return el;
    }
    function row(entry,detail,actions){
      const line=element('article',list);
      const person=element('div',line);
      element('b',person,entry.name);
      const state=element('small',person,detail);
      if(entry.online)state.className='friend-online';
      for(const [label,click] of actions){
        const btn=element('button',line,label);
        btn.onclick=()=>click(btn);
      }
    }
    if(invites.length)element('h3',list,'Invitations');
    for(const i of invites)row(i,i.kind==='party'?'Join their game room and Party Chat muted':'Visit their kingdom',[
      [i.kind==='party'?'Join party':'Visit',()=>this.respond(i)],['Decline',()=>this.send('dismiss',i.id)]]);
    const requests=contacts.filter(c=>c.status!=='friend');
    if(requests.length)element('h3',list,'Friend requests');
    for(const c of requests){
      const incoming=c.status==='received';
      row(c,incoming?'Wants to be friends':'Request sent',[
        ...(incoming?[['Accept',()=>this.send('accept',c.id)]]:[]),
        [incoming?'Decline':'Cancel',()=>this.send('remove',c.id)]]);
    }
    const friends=contacts.filter(c=>c.status==='friend').sort((a,b)=>b.online-a.online||a.name.localeCompare(b.name));
    element('h3',list,'My friends · '+friends.filter(c=>c.online).length+' online');
    if(!friends.length)element('p',list,'Add someone from your game room below.');
    for(const f of friends){
      const actions=[];
      if(f.online&&!estateWorldSession)actions.push(['Invite to party',()=>this.party(f.id)]);
      if(f.online&&(!estateWorldSession||estateWorldSession.owner))actions.push(['Invite to kingdom',()=>this.kingdom(f.id)]);
      actions.push(['Remove',btn=>{
        if(btn.textContent==='Confirm')this.send('remove',f.id);
        else btn.textContent='Confirm';
      }]);
      row(f,f.online?'Online':'Offline',actions);
    }
    element('h3',list,'Players in this room');
    if(!nearby.length)element('p',list,'No other players to add right now.');
    for(const p of nearby)row(p,'Playing now',[['Add friend',()=>this.send('request',p.id)]]);
  }
}
