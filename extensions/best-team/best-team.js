/* Écran de l’extension Équipe type. Le moteur de calcul partagé reste dans src/best-team-engine.js. */
function bestTeamPerformance(item) {
  if (!item.hasStats) return '<small>Statistiques à renseigner</small>';
  const s = item.stat;
  const metrics = item.selectedRole === 'G'
    ? [['🛡', s.cleanSheets, 'Sans but encaissé', 'match'], ['🧤', s.keeperWon, 'Duels gagnés', 'win'], ['↘', s.keeperLost, 'Duels perdus', 'loss']]
    : [['⚽', s.goals, s.goals === 1 ? 'But' : 'Buts', 'win'], ['✦', s.assists, s.assists === 1 ? 'Passe' : 'Passes', 'assist']];
  return performanceBadges([...matchRecordBadges(s), ...metrics]);
}
function bestTeamPage(){
  const result=bestTeamData(),byId=new Map(result.candidates.map(item=>[item.player.id,item]));
  const ordered=[...result.starters].sort((a,b)=>positions.indexOf(a.selectedRole)-positions.indexOf(b.selectedRole)||b.points-a.points);
  const slots=result.slots.map(slot=>{const pick=byId.get(result.assignments[slot.id]);return `<div class="tactical-slot ${tacticalRole({position:slot.role})} ${pick?'occupied '+bestTeamFit(pick,slot.role):''}" style="left:${slot.x}%;top:${slot.y}%" title="${esc(slot.role)}">${pick?`<div class="tactical-pitch-player">${photo(pick.player.photo,label(pick.player),'tactical-pitch-photo')}<strong>${esc(label(pick.player))}</strong></div>`:`<span>＋</span><small>${esc(slot.role)}</small>`}</div>`}).join('');
  const players=ordered.map(item=>`<div class="best-team-player">${photo(item.player.photo,label(item.player),'best-team-photo')}<div><b>${esc(label(item.player))}</b><small><span class="best-team-role ${tacticalRole({position:item.selectedRole})}">⚑ ${esc(item.selectedRole)}</span>${item.fit==='out'?' · Hors poste':''}</small>${bestTeamPerformance(item)}</div><strong title="Points indicatifs">${Number(item.points.toFixed(2))} <small>pts</small></strong></div>`).join('');
  return `${header('Équipe <span>type.</span>','Une proposition calculée avec les résultats et les statistiques de la saison active.','<button class="btn-secondary" data-best-team-studio>🎨 OUVRIR DANS LE STUDIO</button>')}<section class="panel best-team-controls"><label>Formation<select name="best-team-formation">${Object.keys(tacticalSystems).map(system=>`<option value="${esc(system)}" ${system===result.formation?'selected':''}>${esc(system)}</option>`).join('')}</select></label><div class="best-team-count"><span>PROPOSITION</span><strong>${ordered.length} / 11</strong><small>joueurs retenus</small></div><p>La proposition privilégie les postes adaptés et les performances connues. Elle complète les places avec les joueurs disponibles.</p></section><div class="best-team-layout"><section class="panel best-team-pitch-panel"><div class="panel-heading"><div><span class="panel-label">DISPOSITIF</span><h2>Terrain · ${esc(result.formation)}</h2></div></div><div class="tactical-pitch">${pitchArtwork()}${slots}</div></section><div class="best-team-side"><section class="panel best-team-list"><div class="panel-heading"><div><span class="panel-label">JOUEURS RETENUS</span><h2>Équipe proposée</h2></div><span class="list-count">${ordered.length} / 11</span></div>${players||'<p class="empty-inline">Aucun joueur disponible dans l’effectif de cette saison.</p>'}</section><section class="panel best-team-method"><h3>Comment la proposition est calculée</h3><p><b>Joueurs :</b> 2 points par but, 1 par passe, 1 par victoire, 0,5 par nul, −0,5 par défaite et 0,25 par match joué.</p><p><b>Gardiens :</b> 2 points par clean sheet, 1 par duel gagné, −1 par duel perdu, plus le même bilan de matchs.</p><p>Les valeurs manuelles des fiches remplacent les calculs des rencontres. Ces points sont un indicateur simple pour aider le coach ; les cartons et les actions défensives non saisies ne sont pas utilisés. Les postes de la fiche et les placements des matchs joués sont pris en compte.</p></section></div></div>`;
}
document.getElementById('content')?.addEventListener('change',async event=>{
  if(event.target.name!=='best-team-formation')return;
  event.stopImmediatePropagation();const formation=event.target.value;if(!tacticalSystems[formation])return;
  const settings={...state.settings,bestTeamFormations:{...state.settings.bestTeamFormations,[bestTeamKey()]:formation}};
  try{await window.stadium.write('settings',[settings]);state.settings=settings;render();}catch(error){console.error(error);message(`Impossible d’enregistrer la formation : ${error.message}`);render();}
},true);
document.getElementById('content')?.addEventListener('click',event=>{
  if(!event.target.closest('[data-best-team-studio]'))return;
  event.stopImmediatePropagation();studioLayout='bestteam';page='studio';render();
},true);
window.sr1Extensions?.register({id:'best-team',page:'bestteam',title:'ÉQUIPE TYPE',render:bestTeamPage,api:{bestTeamData}});
