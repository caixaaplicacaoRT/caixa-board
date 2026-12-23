(()=>{
  const $=s=>document.querySelector(s),listeners=new Set();
  let snapshot=null,loading=false,again=false,timer=null;
  function render(){
    const own=!!snapshot?.isHost,occupied=!!snapshot?.hasHost;
    $('#hostStatus').textContent=occupied?`Anfitrião: ${snapshot.hostName}`:'Anfitrião ainda não identificado';
    $('#hostBtn').textContent=own?'Você é o anfitrião':'Identificar anfitrião';
    $('#hostBtn').hidden=occupied&&!own;
    $('#hostForm').hidden=occupied;
    $('#hostRelease').hidden=!own;
    $('#hostInfo').textContent=own?'Você pode cadastrar participantes e revelar as respostas.':occupied?`${snapshot.hostName} é o anfitrião desta reunião.`:'A primeira pessoa a assumir será o anfitrião. Apenas uma pessoa pode ocupar esta função.';
    listeners.forEach(fn=>fn(snapshot));
  }
  async function refresh(){
    if(loading){again=true;return}loading=true;
    try{snapshot=await RetroCloud.meetingAction();render()}
    catch{ $('#hostInfo').textContent='Não foi possível carregar a reunião. Tente novamente.' }
    finally{loading=false;if(again){again=false;refresh()}}
  }
  async function action(command,data={}){
    snapshot=await RetroCloud.meetingAction(command,data);render();return snapshot;
  }
  window.RetroMeeting={get snapshot(){return snapshot},refresh,action,onChange(fn){listeners.add(fn);if(snapshot)fn(snapshot);return()=>listeners.delete(fn)}};
  $('#hostBtn').onclick=()=>{$('#meetingHost').hidden=false;refresh()};
  $('#hostClose').onclick=()=>{$('#meetingHost').hidden=true;$('#hostBtn').focus()};
  $('#hostForm').onsubmit=async e=>{
    e.preventDefault();const button=e.currentTarget.querySelector('button');button.disabled=true;
    try{await action('claim_host',{name:$('#hostName').value.trim()});$('#meetingHost').hidden=true}
    catch(error){await refresh();$('#hostInfo').textContent=error.message||'Não foi possível assumir. Tente novamente.'}
    finally{button.disabled=false}
  };
  $('#hostRelease').onclick=async()=>{
    if(!await RetroConfirm('Excluir o anfitrião desta reunião? Outra pessoa poderá assumir a função.',$('#hostRelease')))return;
    try{await action('release_host');$('#meetingHost').hidden=true}
    catch(error){$('#hostInfo').textContent=error.message}
  };
  RetroCloud.onGameChange(()=>{clearTimeout(timer);timer=setTimeout(refresh,150)});
  window.addEventListener('online',refresh);
  document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#meetingHost').hidden=true});
  refresh();
})();