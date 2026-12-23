(function(root){
  function ranking(state){
    if(state.phase!=='revealed')return [];
    const entries=state.players.map(player=>{
      const eligible=state.statements.filter(card=>card.author!==player.id);
      const votes=state.votes.filter(vote=>vote.player===player.id);
      const score=eligible.filter(card=>votes.some(vote=>vote.statement===card.id&&vote.truth===card.truth)).length;
      return {id:player.id,name:player.name,score,total:eligible.length,answered:votes.length};
    }).filter(player=>player.answered>0).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));
    const best=entries.length?entries[0].score:0;
    return entries.map(player=>({...player,winner:best>0&&player.score===best}));
  }
  root.RetroTruthRules={ranking};
})(globalThis);