/* Moteur partagé de calcul de l’équipe type. L’écran est chargé par l’extension. */
function bestTeamKey(){return `${activeTeam()?.id||''}:${activeSeasonId()}`;}
function bestTeamFormation(){const value=state.settings.bestTeamFormations?.[bestTeamKey()];return tacticalSystems[value]?value:'4-3-3';}
function bestTeamPoints(player,stat,role=player.position){
  const record=stat.wins+stat.draws*.5-stat.losses*.5+stat.matchesPlayed*.25;
  const fit=playerCanPlay(player,role),fitBonus=fit==='natural' ? 1 : fit==='secondary' ? 0.65 : fit==='compatible' ? 0.25 : -0.75;
  return (role==='G' ? record+stat.cleanSheets*2+stat.keeperWon-stat.keeperLost : record+stat.goals*2+stat.assists)+fitBonus;
}
function bestTeamHasEvidence(stat){return ['matchesPlayed','wins','draws','losses','goals','assists','cleanSheets','goalsConceded','keeperWon','keeperLost'].some(key=>Number(stat[key])>0);}
function bestTeamFit(item, role) {
  const fit = playerCanPlay(item.player, role);
  return fit === 'out' && item.playedRoles.has(role) ? 'secondary' : fit;
}
function bestTeamAssignments(slots, candidates) {
  const size = 1 << slots.length, scores = new Float64Array(size).fill(-Infinity), paths = Array(size);
  const fitScores = { natural: 330, secondary: 230, compatible: 130, out: 0 }, hasKeeper = candidates.some(item => bestTeamFit(item, 'G') !== 'out');
  scores[0] = 0;
  for (const item of candidates) {
    const weights = slots.map(slot => { const fit=bestTeamFit(item,slot.role); if(slot.role==='G'&&hasKeeper&&fit==='out')return -Infinity; const points=Math.max(-35,Math.min(110,bestTeamPoints(item.player,item.stat,slot.role))); return 10000+fitScores[fit]+(slot.role==='G'?100:0)+(item.hasStats?45:0)+points; });
    for(let mask=size-1;mask>=0;mask--){if(!Number.isFinite(scores[mask]))continue;for(let index=0;index<slots.length;index++){const bit=1<<index;if(mask&bit)continue;const next=mask|bit,score=scores[mask]+weights[index];if(score<=scores[next])continue;scores[next]=score;paths[next]={index,id:item.player.id,previous:paths[mask]};}}
  }
  const best=scores.reduce((selected,score,index)=>score>scores[selected]?index:selected,0),assignments={};
  for(let step=paths[best];step;step=step.previous)assignments[slots[step.index].id]=step.id;
  return assignments;
}
function bestTeamData(formation=bestTeamFormation()){
  const totals=stats(),slots=tacticalSlots(formation),playedIds=new Set(fixtures().filter(matchCountsForPlayers).map(match=>match.id)),playedPositions=new Map();
  for(const record of state.formations.filter(item=>item.teamId===activeTeam()?.id&&(item.seasonId||'')===activeSeasonId()&&playedIds.has(item.matchId))){const saved=tacticalNormalize(record);for(const slot of tacticalSlots(saved.formation)){const id=saved.assignments[slot.id];if(!id)continue;if(!playedPositions.has(id))playedPositions.set(id,new Set());playedPositions.get(id).add(slot.role);}}
  const candidates=roster().map(player=>{const stat=totals.get(player.id);return {player,stat,points:bestTeamPoints(player,stat),hasStats:bestTeamHasEvidence(stat),playedRoles:playedPositions.get(player.id)||new Set()};});
  candidates.sort((a,b)=>b.points-a.points||b.stat.matchesPlayed-a.stat.matchesPlayed||label(a.player).localeCompare(label(b.player),'fr'));
  const assignments=bestTeamAssignments(slots,candidates),byId=new Map(candidates.map(item=>[item.player.id,item])),starters=slots.filter(slot=>assignments[slot.id]).map(slot=>{const item=byId.get(assignments[slot.id]);return {...item,selectedRole:slot.role,fit:bestTeamFit(item,slot.role),points:bestTeamPoints(item.player,item.stat,slot.role)}});
  return {formation,slots,assignments,candidates,starters};
}
