(()=>{
const K='caixa-raffle',$=s=>document.querySelector(s);
let L=[],R=[],isHost=false,drawing=false;
const stored=()=>{try{const value=JSON.parse(localStorage.getItem(K)||'[]');return Array.isArray(value)?value:[]}catch{return[]}};
const esc=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function render(){
  $('#raffleTruthDraw').disabled=L.length<3;
  $('#raffleForm').hidden=!isHost;
  $('#raffleDraw').hidden=!isHost;
  $('#raffleReset').hidden=!isHost;
  $('#raffleDraw').disabled=drawing;
  $('#raffleReset').disabled=drawing;
  $('#raffleStatusHead').hidden=!isHost;
  $('#raffleDrawnHead').hidden=!isHost;
  $('#raffleActionsHead').hidden=!isHost;
  $('#raffleHint').hidden=!isHost;
  $('#raffleBody').innerHTML=L.map((p,i)=>{
    const drawn=R.find(result=>result.id===p.id)?.drawn||null;
    if(!isHost)return `<tr><td>${esc(p.name)}</td></tr>`;
    return `<tr class="${drawn?'done':''}"><td><span class="dot ${drawn?'done':''}" title="${drawn?'Já sorteado':'Disponível'}"></span></td><td>${esc(p.name)}</td><td>${drawn||'—'}</td><td><button class="raffle-del" data-i="${i}" aria-label="Remover ${esc(p.name)}">✕</button></td></tr>`;
  }).join('')||`<tr><td colspan="${isHost?4:1}">Nenhum participante cadastrado.</td></tr>`;
  $('#raffleStatus').textContent=isHost?'Você é o anfitrião. Cadastre os participantes e realize o sorteio.':'Somente o anfitrião pode cadastrar participantes e realizar o sorteio.';
  if(!drawing){
    const result=$('#raffleResult');result.classList.remove('spin');
    result.textContent=R.length?R.map(p=>p.name).join(' · '):(isHost?'Clique em sortear!':'Aguardando o sorteio');
  }
}
function sync(snapshot){
  const previous=stored();isHost=!!snapshot.isHost;
  L=Array.isArray(snapshot.participants)?snapshot.participants:[];
  R=Array.isArray(snapshot.raffleResults)?snapshot.raffleResults:[];
  render();
  const importButton=$('#raffleImport');if(importButton)importButton.hidden=!isHost||!previous.some(p=>p.name&&!L.some(x=>x.name.toLocaleLowerCase()===p.name.toLocaleLowerCase()));
}
window.RetroRaffle={getResults(){return R.slice()}};
$('#raffleBtn').onclick=()=>{render();$('#raffle').hidden=false};
$('#raffleClose').onclick=()=>$('#raffle').hidden=true;
$('#raffleForm').onsubmit=async e=>{e.preventDefault();if(!isHost)return;const n=$('#raffleName').value.trim();try{await RetroMeeting.action('add_participant',{name:n});$('#raffleName').value=''}catch(error){$('#raffleStatus').textContent=error.message}};
$('#raffleBody').onclick=async e=>{const b=e.target.closest('.raffle-del');if(!b||!isHost)return;const participant=L[+b.dataset.i];if(await window.RetroConfirm('Remover colaborador?',b)){try{await RetroMeeting.action('remove_participant',{id:participant.id})}catch(error){$('#raffleStatus').textContent=error.message}}};
$('#raffleReset').onclick=async()=>{
  if(!isHost||drawing)return;
  if(await window.RetroConfirm('Liberar todos para nova rodada?',$('#raffleReset'))){
    drawing=true;render();
    try{await RetroMeeting.action('reset_prize')}
    catch(error){$('#raffleResult').textContent=error.message||'Não foi possível iniciar uma nova rodada.'}
    finally{drawing=false;render()}
  }
};
$('#raffleDraw').onclick=()=>{
  if(!isHost||drawing)return;
  if(!L.length)return $('#raffleResult').textContent='Adicione colaboradores primeiro';
  const r=$('#raffleResult'),btn=$('#raffleDraw');drawing=true;btn.disabled=true;r.classList.add('spin');let t=0;
  const iv=setInterval(()=>{r.textContent=L[Math.floor(Math.random()*L.length)].name;if(++t>18){clearInterval(iv);
    (async()=>{
      try{await RetroMeeting.action('draw_prize');window.confetti?.()}
      catch(error){r.textContent=error.message||'Não foi possível sortear. Tente novamente.'}
      finally{drawing=false;r.classList.remove('spin');render()}
    })();
  }},90);
};
$('#raffleTruthDraw').onclick=async()=>{
  const button=$('#raffleTruthDraw'),result=$('#raffleTruthResult');
  if(L.length<3){result.textContent='Cadastre pelo menos três nomes para sortear os autores da brincadeira.';return}
  button.disabled=true;
  try{await window.RetroTruthGame.drawFromSprint(L.map(p=>p.name));$('#raffle').hidden=true;result.textContent=''}
  catch(error){result.textContent=error.message||'Não foi possível sortear. Tente novamente.'}
  finally{render()}
};
$('#truthBtn')?.addEventListener('click',render);
const importButton=$('#raffleImport');if(importButton)importButton.onclick=async()=>{const previous=stored();importButton.disabled=true;try{for(const p of previous){if(p.name&&!L.some(x=>x.name.toLocaleLowerCase()===p.name.toLocaleLowerCase()))await RetroMeeting.action('add_participant',{name:p.name})}}catch(error){$('#raffleStatus').textContent=error.message}finally{importButton.disabled=false}};
RetroMeeting.onChange(sync);
render();
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('#raffle').hidden=true});
})();
