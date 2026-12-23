(()=>{
  const config=window.RETRO_CLOUD_CONFIG;
  if(!config||!window.supabase)throw new Error('Configuração do quadro compartilhado indisponível.');
  const client=window.supabase.createClient(config.url,config.publishableKey,{
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}
  });
  const boardId=config.boardId;
  const sessionKey='caixa-truth-session';
  let sessionToken=sessionStorage.getItem(sessionKey);
  if(!sessionToken){sessionToken=crypto.randomUUID();sessionStorage.setItem(sessionKey,sessionToken)}
  const fields='id,board_id,column_id,text,color,votes,reactions,created_at,updated_at';
  const mapCard=row=>({
    id:row.id,
    col:row.column_id,
    text:row.text,
    color:row.color,
    votes:row.votes,
    reacts:row.reactions||{},
    createdAt:row.created_at,
    updatedAt:row.updated_at
  });
  const check=({data,error})=>{
    if(error)throw new Error(error.message);
    return data;
  };
  async function loadBoard(){
    const [boardResult,cardsResult]=await Promise.all([
      client.from('retro_boards').select('id,title,updated_at').eq('id',boardId).single(),
      client.from('retro_cards').select(fields).eq('board_id',boardId).order('created_at',{ascending:true})
    ]);
    const board=check(boardResult);
    const cards=check(cardsResult);
    return {title:board.title,cards:cards.map(mapCard)};
  }
  async function createCard(card){
    const row=check(await client.from('retro_cards').insert({
      board_id:boardId,column_id:card.col,text:card.text,color:card.color
    }).select(fields).single());
    return mapCard(row);
  }
  async function updateCard(id,changes){
    const values={};
    if(changes.col!==undefined)values.column_id=changes.col;
    if(changes.text!==undefined)values.text=changes.text;
    if(changes.color!==undefined)values.color=changes.color;
    const row=check(await client.from('retro_cards').update(values).eq('id',id).eq('board_id',boardId).select(fields).single());
    return mapCard(row);
  }
  async function deleteCard(id){
    check(await client.from('retro_cards').delete().eq('id',id).eq('board_id',boardId));
  }
  async function clearCards(){
    check(await client.from('retro_cards').delete().eq('board_id',boardId));
  }
  async function updateTitle(title){
    check(await client.from('retro_boards').update({title}).eq('id',boardId));
  }
  async function incrementVote(id){
    const row=check(await client.rpc('retro_increment_vote',{p_card_id:id}).single());
    return mapCard(row);
  }
  async function incrementReaction(id,emoji){
    const row=check(await client.rpc('retro_increment_reaction',{p_card_id:id,p_emoji:emoji}).single());
    return mapCard(row);
  }
  function subscribe(onChange,onStatus){
    const channel=client.channel(`retro-board:${boardId}`,{config:{private:true}})
      .on('broadcast',{event:'cards_changed'},onChange)
      .on('broadcast',{event:'board_changed'},()=>{onChange();window.dispatchEvent(new Event('retro-game-refresh'))})
      .subscribe(status=>{
        if(status==='SUBSCRIBED'){
          onStatus('online');
          onChange();
          window.dispatchEvent(new Event('retro-game-refresh'));
        }else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){
          onStatus('reconnecting');
        }
      });
    return ()=>client.removeChannel(channel);
  }
  const truthAction=(token,action='snapshot',data={})=>client.rpc('retro_truth_action',{p_token:token,p_action:action,p_data:data}).then(check);
  const gameListeners=new Set();
  window.addEventListener('retro-game-refresh',()=>gameListeners.forEach(listener=>listener()));
  window.RetroCloud={sessionToken,meetingAction:(action='snapshot',data={})=>client.rpc('retro_meeting_action',{p_token:sessionToken,p_action:action,p_data:data}).then(check),loadBoard,createCard,updateCard,deleteCard,clearCards,updateTitle,incrementVote,incrementReaction,subscribe,truthAction,onGameChange(listener){gameListeners.add(listener);return ()=>gameListeners.delete(listener)}};
})();
