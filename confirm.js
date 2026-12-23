(()=>{
  let pending=false;
  window.RetroConfirm=(text,trigger=document.activeElement)=>{
    if(pending)return Promise.resolve(false);
    pending=true;
    return new Promise(resolve=>{
      const overlay=document.createElement('div');overlay.className='truth-confirm';
      overlay.innerHTML='<div class="truth-confirm-box" role="alertdialog" aria-modal="true" aria-labelledby="retroConfirmText"><p id="retroConfirmText"></p><div class="truth-confirm-actions"><button type="button" class="btn ghost dark">Cancelar</button><button type="button" class="btn primary">Confirmar</button></div></div>';
      overlay.querySelector('p').textContent=text;
      const siblings=[...document.body.children].map(el=>[el,el.inert]);siblings.forEach(([el])=>el.inert=true);
      document.body.append(overlay);
      const [cancel,ok]=overlay.querySelectorAll('button');
      const finish=accepted=>{window.removeEventListener('keydown',keyboard,true);overlay.remove();siblings.forEach(([el,inert])=>el.inert=inert);pending=false;if(trigger?.isConnected)trigger.focus();resolve(accepted)};
      const keyboard=e=>{e.stopImmediatePropagation();if(e.key==='Escape'){e.preventDefault();finish(false)}else if(e.key==='Tab'){e.preventDefault();(document.activeElement===cancel?ok:cancel).focus()}};
      window.addEventListener('keydown',keyboard,true);
      cancel.onclick=()=>finish(false);ok.onclick=()=>finish(true);cancel.focus();
    });
  };
})();