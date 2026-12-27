/* Éditeur de composition et modèles du Studio. */
const tacticalSystems = {
  '4-3-3': [['AG','BU','AD'], ['MC','MDC','MC'], ['DG','DC','DC','DD'], ['G']],
  '4-3-1-2': [['BU','BU'], ['MOC'], ['MC','MDC','MC'], ['DG','DC','DC','DD'], ['G']],
  '4-4-2': [['BU','BU'], ['MG','MC','MC','MD'], ['DG','DC','DC','DD'], ['G']],
  '4-5-1': [['BU'], ['MG','MC','MOC','MC','MD'], ['DG','DC','DC','DD'], ['G']],
  '3-4-3': [['AG','BU','AD'], ['MG','MC','MC','MD'], ['DC','DC','DC'], ['G']],
  '3-4-2-1': [['BU'], ['MOC','MOC'], ['MG','MC','MC','MD'], ['DC','DC','DC'], ['G']],
  '4-2-3-1': [['BU'], ['MG','MOC','MD'], ['MDC','MDC'], ['DG','DC','DC','DD'], ['G']],
  '4-2-2-2': [['BU','BU'], ['MOC','MOC'], ['MDC','MDC'], ['DG','DC','DC','DD'], ['G']],
  '3-5-2': [['BU','BU'], ['MG','MC','MOC','MC','MD'], ['DC','DC','DC'], ['G']],
  '3-1-4-2': [['BU','BU'], ['MG','MC','MC','MD'], ['MDC'], ['DC','DC','DC'], ['G']],
  '3-1-5-1': [['BU'], ['MG','MC','MOC','MC','MD'], ['MDC'], ['DC','DC','DC'], ['G']],
  '5-3-2': [['BU','BU'], ['MC','MDC','MC'], ['DG','DC','DC','DC','DD'], ['G']],
  '5-4-1': [['BU'], ['MG','MC','MC','MD'], ['DG','DC','DC','DC','DD'], ['G']],
  '2-4-4': [['AG','BU','BU','AD'], ['MG','MC','MC','MD'], ['DC','DC'], ['G']],
  '2-5-3': [['AG','BU','AD'], ['MG','MC','MOC','MC','MD'], ['DC','DC'], ['G']]
};
let tacticalTeamId = '';
let studioCompositionId = '';
let studioImageUrl = '';
let studioGeneration = 0;
const studioEcoLayouts = new Set();
const studioEcoStyle = `<style>
  svg { background:white }
  g[filter] { filter:none }
  rect[fill]:not([fill="none"]) { fill:white }
  rect[rx][fill]:not([fill="none"]) { stroke:#bbb; stroke-width:1 }
  rect[height="8"], rect[width="5"], rect[width="6"] { fill:#777; stroke:none }
  path[fill], circle[opacity], rect[opacity] { display:none }
  g[fill="none"], rect[fill="none"] { stroke:#777; stroke-width:1.6 }
  circle[fill] { fill:white; stroke:#444; stroke-width:1.5 }
  circle[stroke] { stroke:#111; stroke-width:2.5 }
  image { filter:grayscale(1); opacity:.78 }
  text { fill:#222; filter:grayscale(1) }
</style>`;

// Coordonnées sur le terrain, de l'attaque vers le gardien, suivant les schémas fournis.
const tacticalPositions = {
  '4-4-2':   [{y:17,x:[40,60]}, {y:41,x:[18,39,61,82]}, {y:68,x:[18,39,61,82]}, {y:89,x:[50]}],
  '4-3-3':   [{y:17,x:[22,50,78]}, {y:41,x:[22,50,78]}, {y:68,x:[18,39,61,82]}, {y:89,x:[50]}],
  '4-3-1-2': [{y:17,x:[40,60]}, {y:34,x:[50]}, {y:50,x:[22,50,78]}, {y:68,x:[18,39,61,82]}, {y:89,x:[50]}],
  '4-5-1':   [{y:17,x:[50]}, {y:41,x:[16,33,50,67,84]}, {y:68,x:[18,39,61,82]}, {y:89,x:[50]}],
  '3-4-3':   [{y:17,x:[22,50,78]}, {y:41,x:[18,39,61,82]}, {y:68,x:[22,50,78]}, {y:89,x:[50]}],
  '3-4-2-1': [{y:17,x:[50]}, {y:34,x:[35,65]}, {y:51,x:[18,39,61,82]}, {y:70,x:[22,50,78]}, {y:89,x:[50]}],
  '3-5-2':   [{y:17,x:[40,60]}, {y:41,x:[16,33,50,67,84]}, {y:68,x:[22,50,78]}, {y:89,x:[50]}],
  '3-1-4-2': [{y:17,x:[40,60]}, {y:35,x:[18,39,61,82]}, {y:51,x:[50]}, {y:68,x:[22,50,78]}, {y:89,x:[50]}],
  '3-1-5-1': [{y:17,x:[50]}, {y:38,x:[16,33,50,67,84]}, {y:54,x:[50]}, {y:68,x:[22,50,78]}, {y:89,x:[50]}],
  '5-3-2':   [{y:17,x:[40,60]}, {y:41,x:[22,50,78]}, {y:68,x:[16,33,50,67,84]}, {y:89,x:[50]}],
  '5-4-1':   [{y:17,x:[50]}, {y:41,x:[18,39,61,82]}, {y:68,x:[16,33,50,67,84]}, {y:89,x:[50]}],
  '4-2-2-2': [{y:17,x:[40,60]}, {y:36,x:[25,75]}, {y:51,x:[40,60]}, {y:68,x:[18,39,61,82]}, {y:89,x:[50]}],
  '4-2-3-1': [{y:17,x:[50]}, {y:35,x:[22,50,78]}, {y:51,x:[40,60]}, {y:68,x:[18,39,61,82]}, {y:89,x:[50]}],
  '2-4-4':   [{y:17,x:[18,39,61,82]}, {y:41,x:[18,39,61,82]}, {y:68,x:[40,60]}, {y:89,x:[50]}],
  '2-5-3':   [{y:17,x:[22,50,78]}, {y:41,x:[16,33,50,67,84]}, {y:68,x:[40,60]}, {y:89,x:[50]}]
};
function tacticalSlots(formation) {
  const system = tacticalSystems[formation] ? formation : '4-3-3';
  return tacticalSystems[system].flatMap((roles, row) =>
    tacticalPositions[system][row].x.map((x, index) => ({
      id:`${row}-${index}`, role:roles[index], x, y:tacticalPositions[system][row].y
    }))
  );
}
function tacticalRole(player) {
  const category=playerCategory(player);
  return category==='Gardien'?'gk':category==='Défenseur'?'def':category==='Milieu'?'mid':category==='Attaquant'?'att':'other';
}
function tacticalPlayerIsInjured(player) {
  return playerAvailability(player).status === 'injured';
}
function tacticalSelectedIds() {
  return new Set([...Object.values(composition.assignments || {}), ...(composition.benchIds || [])].filter(Boolean));
}
function tacticalNormalize(source) {
  const formation = tacticalSystems[source?.formation] ? source.formation : '4-3-3';
  const slots = tacticalSlots(formation), validIds = new Set(roster().map(p=>p.id));
  // Une composition est un historique de sélection : l'état actuel ne réécrit pas le passé.
  const participants = [...new Set((source?.participantIds || []).filter(id=>validIds.has(id)))];
  const assignments = {}, used = new Set();
  const savedAssignments = source?.assignments || {};
  for (const slot of slots) {
    const id = savedAssignments[slot.id];
    if (validIds.has(id) && participants.includes(id) && !used.has(id)) { assignments[slot.id] = id; used.add(id); }
  }
  const bench = (source?.benchIds || []).filter(id=>participants.includes(id) && !used.has(id));
  const benchSet = new Set(bench);
  for (const id of participants) {
    if (used.has(id) || benchSet.has(id)) continue;
    const player = state.players.find(p=>p.id===id), position=source?.positions?.[id];
    const free = slots.filter(slot=>!assignments[slot.id]).sort((a,b)=>['natural','secondary','compatible','out'].indexOf(playerCanPlay(player,a.role))-['natural','secondary','compatible','out'].indexOf(playerCanPlay(player,b.role)));
    if (position) free.sort((a,b)=>Math.hypot(a.x-position.x,a.y-position.y)-Math.hypot(b.x-position.x,b.y-position.y));
    const slot = free[0];
    if (slot) { assignments[slot.id]=id; used.add(id); }
    else { bench.push(id); benchSet.add(id); }
  }
  const starterIds=new Set(Object.values(assignments));
  return { matchId:source?.matchId || '', formation, assignments, benchIds:bench, participantIds:participants,
    coachName:source?.coachName||'', coachPlayerId:validIds.has(source?.coachPlayerId)?source.coachPlayerId:'',
    captainId:starterIds.has(source?.captainId)?source.captainId:'' };
}
function tacticalSync() {
  composition.participantIds = [...new Set([...Object.values(composition.assignments || {}), ...(composition.benchIds || [])])];
  composition.positions = Object.fromEntries(tacticalSlots(composition.formation).filter(slot=>composition.assignments[slot.id]).map(slot=>[composition.assignments[slot.id],{x:slot.x,y:slot.y}]));
  if(!Object.values(composition.assignments||{}).includes(composition.captainId))composition.captainId='';
}
function tacticalEnsure() {
  const teamSeason = `${activeTeam()?.id || ''}:${activeSeasonId()}`;
  if (tacticalTeamId !== teamSeason) {
    tacticalTeamId = teamSeason;
    composition = tacticalNormalize({formation:'4-3-3'});
  } else if (!composition.assignments || !Array.isArray(composition.benchIds)) composition=tacticalNormalize(composition);
}
function tacticalMove(id, destination) {
  const player=roster().find(p=>p.id===id);
  if (!player) return;
  if (destination !== 'remove' && tacticalPlayerIsInjured(player)) { message('Ce joueur est blessé et ne peut pas être sélectionné dans la formation.'); return; }
  const sourceSlot=Object.keys(composition.assignments).find(key=>composition.assignments[key]===id);
  if (destination === 'remove') {
    if (sourceSlot) delete composition.assignments[sourceSlot];
    composition.benchIds=composition.benchIds.filter(playerId=>playerId!==id);
  } else if (destination === 'bench') {
    if (sourceSlot) delete composition.assignments[sourceSlot];
    if (!composition.benchIds.includes(id)) composition.benchIds.push(id);
  } else {
    const slot=tacticalSlots(composition.formation).find(item=>item.id===destination);
    if (!slot) return;
    const displaced=composition.assignments[destination];
    if (sourceSlot) delete composition.assignments[sourceSlot];
    composition.benchIds=composition.benchIds.filter(playerId=>playerId!==id);
    composition.assignments[destination]=id;
    if (displaced && displaced!==id) {
      if (sourceSlot) composition.assignments[sourceSlot]=displaced;
      else if (!composition.benchIds.includes(displaced)) composition.benchIds.push(displaced);
    }
  }
  tacticalSync();
}
function pitchArtwork() {
  return `<svg class="tactical-lines" viewBox="0 0 680 1000" preserveAspectRatio="none" aria-hidden="true"><rect x="16" y="16" width="648" height="968"/><path d="M16 500H664 M92 16V180H588V16 M92 984V820H588V984 M235 16V78H445V16 M235 984V922H445V984"/><circle cx="340" cy="500" r="104"/><path d="M250 180Q340 260 430 180 M250 820Q340 740 430 820"/><circle cx="340" cy="500" r="4"/><circle cx="340" cy="125" r="4"/><circle cx="340" cy="875" r="4"/></svg>`;
}
function tacticalPlayerCard(player, place='available', readOnly=false) {
  const role=tacticalRole(player), status=place==='starter'?'Titulaire':place==='bench'?'Remplaçant':'Disponible', availability=playerAvailability(player), injured=tacticalPlayerIsInjured(player), stateStatus=injured?'injured':availability.status, info=positionInfo(primaryPosition(player));
return `<article class="tactical-player ${role} ${place} ${injured?'injured':''} ${!readOnly&&composition.captainId===player.id?'captain':''}" draggable="${!readOnly && !injured}" ${readOnly?`data-edit-player-card="${esc(player.id)}" role="button" tabindex="0" aria-label="Modifier ${esc(label(player))}"`:`data-tactical-player="${esc(player.id)}"`} title="${readOnly?esc(label(player)):injured?'Blessé : joueur indisponible pour la formation':`Glisser ${esc(label(player))}`}" aria-disabled="${!readOnly && injured}"><div class="tactical-player-visual">${photo(player.photo,label(player),'tactical-player-photo')}${injured?'<span class="tactical-injury-badge" aria-label="Blessé">⚕</span>':''}</div>${!readOnly&&composition.captainId===player.id?'<span class="tactical-captain-badge">C</span>':''}<div><strong>${esc(label(player))}</strong><small class="tactical-player-position"><i aria-hidden="true">${info?.icon||'◉'}</i> ${esc(primaryPosition(player)||'Poste à définir')}${secondaryPositions(player).length?` · ${esc(secondaryPositions(player).join('/'))}`:''} · ${status}</small>${injured||availability.status!=='available'?`<em class="player-state ${stateStatus}" title="${esc(injured?'Blessé':playerAvailabilityLabel(player))}">${injured?'⚕ BLESSÉ · INDISPONIBLE':availability.status==='suspended'?'⛔ Suspendu':'! Indisponible'}</em>`:''}</div>${readOnly?'':`<div class="tactical-card-actions">${place==='available'&&!injured?`<button type="button" data-tactical-add="${esc(player.id)}" title="Ajouter au banc">＋</button>`:place!=='available'?`<button type="button" data-tactical-remove="${esc(player.id)}" title="Retirer de la sélection">×</button>` :''}</div>`}</article>`;
}
function tacticalMiniPitch(system) {
  return `<svg class="tactical-mini-pitch" viewBox="0 0 100 146" aria-hidden="true"><rect x="2" y="2" width="96" height="142" rx="4"/><path d="M2 73H98 M23 2V25H77V2 M23 144V121H77V144 M38 2V12H62V2 M38 144V134H62V144"/><circle cx="50" cy="73" r="15"/>${tacticalSlots(system).map(slot=>`<circle class="mini-player" cx="${slot.x}" cy="${slot.y*1.46}" r="3.5"/>`).join('')}</svg>`;
}
function tacticalMatchPicker() {
  const selected=fixtures().find(match=>match.id===composition.matchId);
  const home=club(selected?.homeClubId),away=club(selected?.awayClubId);
  const scoreKnown=Number.isInteger(selected?.homeScore)&&Number.isInteger(selected?.awayScore),played=selected?.status==='played';
  const center=played?`<span class="tactical-match-score ${scoreKnown?'known':'missing'}"><b>${scoreKnown?`${selected.homeScore} – ${selected.awayScore}`:'— – —'}</b><small>${scoreKnown?'TERMINÉ':'SCORE À RENSEIGNER'}</small></span>`:'<span class="tactical-match-versus">VS</span>';
  return `<div class="tactical-match-picker"><div class="tactical-control-title"><span class="tactical-control-icon">⚽</span><div><span class="panel-label">FEUILLE DE MATCH</span><h2>Rencontre</h2></div></div>${selected?`<div class="tactical-match-summary ${played?'played':'upcoming'}"><div>${logo(home,'tactical-match-logo')}<strong>${esc(home?.name||'Club domicile')}</strong></div>${center}<div>${logo(away,'tactical-match-logo')}<strong>${esc(away?.name||'Club visiteur')}</strong></div><small>${played?'🏁':'📅'} ${played?'Match joué':'Coup d’envoi'} · ${esc(date(selected.date))}${selected.time?` · ${esc(selected.time)}`:''}${selected.competition?` · ${esc(selected.competition)}`:''}</small></div>`:'<p class="tactical-match-empty">Choisis une rencontre dans la barre du haut pour préparer sa composition.</p>'}</div>`;
}
function tacticalFormationPicker() {
  return `<div class="tactical-formation-picker"><div class="tactical-control-title"><span class="tactical-control-icon formation-icon">▦</span><div><span class="panel-label">SCHÉMA TACTIQUE</span><h2>Formation</h2></div></div><div class="tactical-formation-choice"><div><label for="tactical-system-select">Choisir une formation</label><select id="tactical-system-select" name="tactical-system">${Object.keys(tacticalSystems).map(system=>`<option value="${esc(system)}" ${system===composition.formation?'selected':''}>${esc(system)}</option>`).join('')}</select><p class="tactical-formation-count">${Object.keys(composition.assignments).length} / 11 titulaires</p></div><figure class="tactical-formation-preview" aria-label="Aperçu de la formation ${esc(composition.formation)}">${tacticalMiniPitch(composition.formation)}<figcaption>Aperçu <b>${esc(composition.formation)}</b></figcaption></figure></div></div>`;
}
function tacticalCoachName(item) {
  const player = state.players.find(record => record.id === item.coachPlayerId);
  return player ? label(player) : (item.coachName || '').trim();
}

function tacticalStaffPicker(){
  const starters=Object.values(composition.assignments||{}).map(id=>state.players.find(player=>player.id===id)).filter(Boolean).sort((a,b)=>label(a).localeCompare(label(b),'fr'));
  const captain=starters.find(player=>player.id===composition.captainId);
  const coaches = roster().slice().sort((a,b)=>label(a).localeCompare(label(b),'fr'));
  return `<div class="tactical-staff-bar"><div class="tactical-staff-heading"><span>★</span><div><span>ENCADREMENT & LEADERSHIP</span><h2>Coach et capitaine</h2></div></div>
    <div class="tactical-coach-fields"><label><span>Coach</span><select name="tactical-coach-player"><option value="">Saisir un nom</option>${coaches.map(player=>`<option value="${esc(player.id)}" ${composition.coachPlayerId===player.id?'selected':''}>${esc(label(player))} · ${esc(primaryPosition(player)||'—')}</option>`).join('')}</select></label>
    ${composition.coachPlayerId ? '' : `<label><span>Nom du coach</span><input name="tactical-coach" value="${esc(composition.coachName||'')}" placeholder="Saisir un nom"></label>`}</div>
    <label><span>Capitaine</span><select name="tactical-captain"><option value="">Choisir parmi les titulaires</option>${starters.map(player=>`<option value="${esc(player.id)}" ${composition.captainId===player.id?'selected':''}>${esc(label(player))} · ${esc(primaryPosition(player)||'Poste à définir')}</option>`).join('')}</select></label>
    <div class="tactical-staff-statuses"><div><span>${composition.coachPlayerId ? 'Joueur-coach retenu' : 'Coach retenu'}</span><b class="tactical-staff-coach">${esc(tacticalCoachName(composition)||'À définir')}</b></div><div><span>Capitaine retenu</span><b class="tactical-staff-captain"><i aria-hidden="true">C</i>${esc(captain?label(captain):'À choisir')}</b></div></div><button type="button" class="btn-primary tactical-staff-save" data-tactical-save>💾 ENREGISTRER LA COMPOSITION</button></div>`;
}
function tacticalRosterCards(players, placeForPlayer=()=> 'available') {
  return `<div class="tactical-roster-cards tactical-unified-roster">${players.map(player=>tacticalPlayerCard(player,placeForPlayer(player))).join('')}</div>`;
}
function formationEditor() {
  tacticalEnsure();
  const slots=tacticalSlots(composition.formation);
  const lines=[...new Set(slots.map(slot=>slot.y))];
  const displayY=slot=>12+76*lines.indexOf(slot.y)/(lines.length-1);
  const selectedIds=tacticalSelectedIds();
  const players=roster().filter(player=>!selectedIds.has(player.id)).slice().sort((a,b)=>positions.indexOf(primaryPosition(a))-positions.indexOf(primaryPosition(b))||label(a).localeCompare(label(b),'fr'));
  const playerCards=tacticalRosterCards(players,()=> 'available');
  const bench=composition.benchIds.map(id=>state.players.find(p=>p.id===id)).filter(Boolean);
  return `${header('Formation <span>& composition.</span>','La rencontre choisie en haut de l’application est utilisée pour cette composition.', '<button class="btn-primary" data-tactical-save>💾 ENREGISTRER</button>')}<section class="panel tactical-controls">${tacticalMatchPicker()}${tacticalFormationPicker()}${tacticalStaffPicker()}</section><div class="tactical-workspace"><div class="tactical-left"><section class="panel tactical-field-panel"><div class="tactical-panel-heading"><div><span class="panel-label">COMPOSITION</span><h2>Terrain · ${esc(composition.formation)}</h2></div><span><i class="fit-dot natural"></i> naturel · <i class="fit-dot secondary"></i> secondaire · <i class="fit-dot compatible"></i> compatible · <i class="fit-dot out"></i> hors poste</span></div><div class="tactical-pitch">${pitchArtwork()}${slots.map(slot=>{const player=state.players.find(p=>p.id===composition.assignments[slot.id]),fit=player?playerCanPlay(player,slot.role):'';return `<div class="tactical-slot ${tacticalRole({position:slot.role})} ${player?'occupied':''} ${fit} ${composition.captainId===player?.id?'captain':''}" data-tactical-slot="${slot.id}" style="left:${slot.x}%;top:${displayY(slot)}%" title="${esc(positionName(slot.role))}${player?` · ${fit==='natural'?'Poste naturel':fit==='secondary'?'Poste secondaire':fit==='compatible'?'Même ligne':'Hors poste'}`:''}">${player?`<div draggable="true" data-tactical-player="${esc(player.id)}" class="tactical-pitch-player">${photo(player.photo,label(player),'tactical-pitch-photo')}${composition.captainId===player.id?'<span class="tactical-captain-badge">C</span>':''}<strong>${esc(label(player))}</strong><small>${esc(slot.role)}</small></div>`:`<span>＋</span><small>${esc(slot.role)}</small>`}</div>`}).join('')}</div></section><section class="panel tactical-bench" data-tactical-bench><div class="tactical-panel-heading"><div><span class="panel-label">GROUPE DE MATCH</span><h2>🪑 Banc de touche</h2></div><span>${bench.length} remplaçant${bench.length===1?'':'s'}</span></div><div class="tactical-bench-cards">${bench.length?bench.map(p=>tacticalPlayerCard(p,'bench')).join(''):'<p>Glisse ici les joueurs remplaçants, ou utilise le bouton ＋ de leur fiche.</p>'}</div></section></div><aside class="panel tactical-roster"><div class="tactical-panel-heading"><div><span class="panel-label">ÉQUIPE ACTIVE</span><h2>Effectif par poste</h2></div><span>${players.length} joueurs</span></div><p class="tactical-help">Glisse une fiche vers le terrain ou le banc. Les icônes indiquent le poste de chaque joueur.</p>${playerCards||'<p>Aucun joueur restant dans l’effectif.</p>'}</aside></div>`;
}

const svgEscape = value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
async function studioAsset(path) {
  if (!path) return '';
  if (/^data:image\//.test(path)) return path;
  try { return await window.stadium.readImage(path); } catch { return ''; }
}
async function studioCreateSvg(layout, selectedFormation, requestedOrientation = studioOrientation, eco = studioEcoLayouts.has(layout)) {
  const orientation=requestedOrientation==='landscape'?'landscape':'portrait';
  const layoutKey=layout.replace(/-(portrait|landscape)$/,'');
  const width=1600, ink='#25354d', muted='#748197', navy='#17263d', accent='#9c2346';
  const rect=(x,y,w,h,fill,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const text=(x,y,value,size=20,color=ink,weight=500,anchor='start')=>`<text x="${x}" y="${y}" font-family="Segoe UI,Arial,sans-serif" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${svgEscape(value)}</text>`;
  const fit=(value,max=25)=>String(value||'').length>max?String(value).slice(0,max-1)+'…':String(value||'');
  const imagePaths=new Set([...state.clubs.map(c=>c.logo),...roster().map(p=>p.photo)].filter(Boolean));
  const assets=new Map(await Promise.all([...imagePaths].map(async path=>[path,await studioAsset(path)])));
  const picture=(path,x,y,w,h,initials,align='xMidYMid')=>assets.get(path)?`<image href="${svgEscape(assets.get(path))}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="${align} slice"/>`:`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#e9eef8"/>${text(x+w/2,y+h/2+5,initials||'FC',16,'#536989',700,'middle')}`;
  if (['club','season','squad','players'].includes(layoutKey)) return studioStatsPoster(layoutKey, { text, fit, picture, orientation });
  const active=club(ownClub()),title={club:'STATISTIQUES DU CLUB',season:'RÉSULTAT DE LA SAISON',squad:'STATISTIQUES DE L’EFFECTIF',results:'RÉSULTATS DES RENCONTRES',players:'STATISTIQUES DES JOUEURS',coach:'CLASSEMENTS DU COACH',standings:'CLASSEMENT DU CHAMPIONNAT',formation:'COMPOSITION D’ÉQUIPE',bestteam:'ÉQUIPE TYPE'}[layoutKey]||'SR1 FOOT';
  const banner=`<rect width="1600" height="120" fill="${navy}"/><rect width="1600" height="7" fill="${accent}"/>${picture(active?.logo,42,24,66,66,'FC')}${text(126,55,fit(active?.name||activeTeam()?.name||'Équipe',42),27,'#fff',700)}${text(126,86,title,16,'#c7d4e4',600)}${text(1550,54,fit(activeTeam()?.name||'',35),19,'#fff',600,'end')}${text(1550,82,fit(activeSeasonName(),35),14,'#c7d4e4',500,'end')}`;
  let body='',height=1100;
  if (layoutKey==='coach') {
    const portrait=orientation==='portrait', cols=portrait?2:3, gap=16;
    const stacks=Array.from({length:cols},()=>({cards:[],weight:0,lines:0}));
    for(const card of studioCoachRankings()){
      const stack=stacks.reduce((a,b)=>a.weight<=b.weight?a:b);
      const lines=Math.max(1,card.entries.length);
      stack.cards.push(card);
      stack.lines+=lines;
      stack.weight+=82+gap+lines*58;
    }
    const ratio=portrait?297/210:210/297;
    const sheetWidth=Math.max(cols*460+gap*(cols+1), ...stacks.map(s=>
      (gap+s.cards.length*(82+gap)+s.lines*49)/(ratio-120/width)));
    const sheetHeight=sheetWidth*ratio, cardWidth=(sheetWidth-gap*(cols+1))/cols;
    const start=sheetWidth*120/width+gap;
    stacks.forEach(({cards,lines},column)=>{
      const rowHeight=(sheetHeight-start-cards.length*(82+gap))/Math.max(1,lines);
      let top=start;
      cards.forEach(card=>{
        const cardHeight=82+Math.max(1,card.entries.length)*rowHeight;
        const x=gap+column*(cardWidth+gap);
        body+=`<rect x="${x}" y="${top}" width="${cardWidth}" height="${cardHeight}" rx="12" fill="#fff" stroke="#e1e8f1"/><rect x="${x}" y="${top}" width="${cardWidth}" height="5" rx="2" fill="${card.color}"/><circle cx="${x+27}" cy="${top+33}" r="10" fill="${card.color}" opacity=".15"/><circle cx="${x+27}" cy="${top+33}" r="4" fill="${card.color}"/>${text(x+47,top+31,card.title,17,ink,700)}${text(x+47,top+53,fit(card.description,48),12,muted,500)}<line x1="${x+15}" y1="${top+69}" x2="${x+cardWidth-15}" y2="${top+69}" stroke="#eaf0f6"/>`;
        if(!card.entries.length)body+=text(x+18,top+103,'Pas encore de données pour ce classement.',13,muted);
        card.entries.forEach((entry,index)=>{
          const y=top+76+index*rowHeight+(rowHeight-45)/2,p=entry.player,name=entry.name||label(p),initial=(label(p)||'?').slice(0,2).toUpperCase();
          const value=String(entry.value),valueWidth=Math.max(50,Math.min(118,value.length*8+20));
          body+=`${index?`<line x1="${x+15}" y1="${y-4}" x2="${x+cardWidth-15}" y2="${y-4}" stroke="#edf1f6"/>`:''}${picture(p.photo,x+16,y,33,45,initial,'xMidYMin')}`;
          const nameX = x + 60, maxName = 27;
          const detailParts=entry.detail.split(' · '),detailLines=[''];
          for(const part of detailParts){const last=detailLines.length-1,joined=detailLines[last]?`${detailLines[last]} · ${part}`:part;if(joined.length>37&&detailLines[last])detailLines.push(part);else detailLines[last]=joined;}
          body+=`${text(nameX,y+14,fit(name,maxName),14,ink,700)}${detailLines.slice(0,2).map((line,i)=>text(nameX,y+30+i*13,fit(line,37),10,muted,500)).join('')}<rect x="${x+cardWidth-valueWidth-15}" y="${y+8}" width="${valueWidth}" height="29" rx="7" fill="#edf2ff"/>${text(x+cardWidth-valueWidth/2-15,y+28,value,13,'#4564c8',700,'middle')}`;
        });
        top+=cardHeight+gap;
      });
    });
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${portrait?1680:2376}" height="${portrait?2376:1680}" viewBox="0 0 ${sheetWidth} ${sheetHeight}">${rect(0,0,sheetWidth,sheetHeight,'#f1f5fa')}<g transform="scale(${sheetWidth/width})">${banner}</g>${body}</svg>`;
  } else if (layoutKey==='standings') {
      const portrait=orientation==='portrait';
      const w=portrait?1120:1600, h=w*(portrait?297/210:210/297);
      const record=standingRecord(false), rows=standingRows(record||{rows:[]});
      const top=portrait?235:256;
      const rowHeight=(h-top-48)/Math.max(1,rows.length);
      const size=Math.min(portrait?19:21,rowHeight*.49);
      const logo=Math.min(portrait?48:42,rowHeight*.82);
      const cols=['MJ','G','N','P','BP','BC','DB','PTS'];
      const xCol=i=>w*(.39+i*.058);
      body=rect(0,0,w,h,'#f1f5fa')+`<g transform="scale(${w/width})">${banner}</g>`
        +rect(16,top-116,w-32,h-top+76,'#fff',18)
        +text(38,top-69,fit(record?.name||'Classement',44),30,ink,800)
        +text(w-40,top-69,rows.length+' clubs',20,'#5268c8',750,'end')
        +rect(24,top-49,w-48,43,'#edf2f9',8)
        +text(44,top-21,'#',16,muted,800,'middle')+text(86,top-21,'CLUB',16,muted,800)
        +cols.map((heading,i)=>text(xCol(i),top-21,heading,16,muted,800,'middle')).join('')
        +text(w*.908,top-21,'FORME',16,muted,800,'middle');
      if(!rows.length)body+=text(40,top+56,'Aucun classement renseigné pour cette équipe et cette saison.',21,muted);
      rows.forEach((row,index)=>{
        const item=club(row.clubId),own=row.clubId===ownClub(),y=top+index*rowHeight;
        const mid=y+rowHeight/2,baseline=mid+size*.34;
        const form=record.rows.find(entry=>entry.clubId===row.clubId)?.form||[];
        const values=[row.played,row.wins,row.draws,row.losses,row.goalsFor,row.goalsAgainst,
          (row.difference>0?'+':'')+row.difference,row.points];
        body+=rect(24,y,w-48,rowHeight-2,own?'#e7eeff':index%2?'#fff':'#f7f9fc',8)
          +(own?rect(24,y,5,rowHeight-2,'#536fe2',2):'')
          +text(48,baseline,index+1,size,own?'#405dcc':ink,800,'middle')
          +picture(item?.logo,72,mid-logo/2,logo,logo,fit(item?.shortName||'FC',3))
          +text(84+logo,baseline,fit(item?.name||'Club',portrait?21:30),size,ink,own?800:650)
          +values.map((value,i)=>text(xCol(i),baseline,value,size,i===6&&row.difference?(row.difference>0?'#168457':'#bc374f'):ink,i===7?900:650,'middle')).join('');
        for(let i=0;i<5;i++){
          const result=form[form.length-5+i],cx=w*(.848+i*.03),r=Math.min(w*.012,rowHeight*.37);
          const shade={W:'#209859',D:'#8493a8',L:'#d64d60'}[result]||'#e3eaf2';
          body+=`<circle cx="${cx}" cy="${mid}" r="${r}" fill="${shade}"/>`
            +text(cx,mid+r*.37,({W:'✓',D:'−',L:'×'})[result]||'',r*1.1,'#fff',800,'middle');
        }
      });
      body+=text(28,h-14,'Classement saisi manuellement · Les cinq derniers résultats sont indiqués à droite.',15,muted);
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${portrait?1680:2376}" height="${portrait?2376:1680}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  } else if (layoutKey==='formation' || layoutKey==='bestteam') {
    const best=layoutKey==='bestteam'&&typeof bestTeamData==='function'?bestTeamData():null;
    if(best) {
      const appearances=new Map();
      const played=new Set(fixtures().filter(matchCountsForPlayers).map(match=>match.id));
      for(const saved of state.formations){
        if(saved.teamId!==activeTeam()?.id || (saved.seasonId||'')!==activeSeasonId() ||
          !played.has(saved.matchId) || !saved.captainId) continue;
        appearances.set(saved.captainId,(appearances.get(saved.captainId)||0)+1);
      }
      const picks=[...best.starters].sort((a,b)=>positions.indexOf(a.selectedRole)-positions.indexOf(b.selectedRole)||b.points-a.points);
      const leader=picks.filter(p=>appearances.has(p.player.id)).sort((a,b)=>appearances.get(b.player.id)-appearances.get(a.player.id))[0]?.player;
      const badge=(x,y)=>`<circle cx="${x}" cy="${y}" r="16" stroke="#fff" stroke-width="3" fill="#ffca42"/>`+text(x,y+7,'C',21,'#573700',900,'middle');
      const roles={gk:['#996200','🧤'],def:['#2265bf','🛡'],mid:['#7144bc','◆'],att:['#bd334c','⚽']};
      const field={x:16,y:114,w:780,h:1100};
      body=rect(0,0,1720,1216,'#eff3fa')+rect(0,0,1720,98,navy)
        +picture(active?.logo,20,14,70,70,'FC')+text(110,45,fit(active?.name||'Club',35),28,'#fff',800)
        +text(110,76,fit([activeTeam()?.name,activeSeasonName()].join(' · '),54),18,'#d7e3ff',600)
        +text(1690,61,'ÉQUIPE TYPE   /   '+best.formation,32,'#fff',850,'end');
      body+=rect(16,114,780,1086,'#187447',18);
      for(let i=0;i<5;i++)body+=rect(16,130+i*210,780,105,'#218453');
      body+=`<g transform="translate(36 130) scale(1.088 1.05)" fill="none" stroke="#ffffffaa" stroke-width="3"><rect width="680" height="1000"/><path d="M0 500H680 M135 0V165H545V0 M245 0V55H435V0 M135 1000V835H545V1000 M245 1000V945H435V1000"/><circle cx="340" cy="500" r="92"/></g>`;
      body+=rect(812,114,892,1086,'white',18)+text(840,165,'Joueurs retenus',30,ink,800)+text(1670,164,'Points par poste',19,muted,700,'end');
      if(!picks.length)body+=text(840,240,'Aucune statistique disponible.',22,muted);
      picks.forEach(({player,selectedRole,points},i)=>{
        const slot=best.slots.find(s=>best.assignments[s.id]===player.id);
        const [color,icon]=roles[tacticalRole({position:selectedRole})]||[muted,'•'];
        const x=field.x+field.w*slot.x/100, y=field.y+field.h*(.10+(slot.y-17)*.011);
        const captain=player.id===leader?.id, name=label(player), initials=name.slice(0,2);
        body+=rect(x-59,y-78,118,156,'#fff',12)+rect(x-59,y-78,118,8,color,4)
          +picture(player.photo,x-40,y-68,80,96,initials,'xMidYMin')+(captain?badge(x-38,y+12):'')
          +text(x,y+48,fit(name,12),14,ink,800,'middle')+text(x,y+69,selectedRole,16,color,800,'middle')
          +text(x+42,y+69,icon,18,color,800,'middle');
        const top=188+i*90;
        body+=rect(830,top,856,84,i%2?'#fff':'#f4f7fc',10)+rect(830,top,6,84,color,3)
          +picture(player.photo,850,top+4,62,76,initials,'xMidYMin')+(captain?badge(855,top+62):'')
          +text(940,top+51,fit(name,25),25,ink,750)+text(1400,top+51,icon+'  '+selectedRole,22,color,800)
          +text(1660,top+51,Number(points.toFixed(2))+' pts',23,ink,800,'end');
      });
      return `<svg xmlns="http://www.w3.org/2000/svg" width="2376" height="1680" viewBox="0 0 1720 1216.16">${eco?studioEcoStyle:''}${body}</svg>`;
    }
    const item=best?{formation:best.formation,assignments:best.assignments,benchIds:[],matchId:''}:selectedFormation ? tacticalNormalize(selectedFormation) : tacticalNormalize({formation:'4-3-3'});
    const slots=tacticalSlots(item.formation),match=state.matches.find(m=>m.id===item.matchId);
    const bench=best?[...best.starters].sort((a,b)=>positions.indexOf(a.selectedRole)-positions.indexOf(b.selectedRole)||b.points-a.points).map(entry=>entry.player):item.benchIds.map(id=>state.players.find(p=>p.id===id)).filter(Boolean);
    const starters=slots.filter(slot=>state.players.some(p=>p.id===item.assignments[slot.id]));
    const captain=state.players.find(player=>player.id===item.captainId),coachName=tacticalCoachName(item);
    const home=club(match?.homeClubId),away=club(match?.awayClubId);
    const field={x:55,y:175,w:868,h:990},scoreKnown=Number.isInteger(match?.homeScore)&&Number.isInteger(match?.awayScore),played=match?.status==='played';
    height=Math.max(1240,780+Math.max(bench.length,1)*68);
    body+=`<circle cx="1515" cy="170" r="260" fill="#dfe8ff" opacity=".72"/><circle cx="70" cy="${height-80}" r="250" fill="#f7dce5" opacity=".6"/><path d="M0 365 Q350 185 770 330 T1600 260 V0 H0Z" fill="#e8eefb" opacity=".7"/><g filter="url(#softShadow)"><rect x="${field.x}" y="${field.y}" width="${field.w}" height="${field.h}" rx="30" fill="url(#pitchGradient)"/></g>`;
    for(let i=0;i<10;i++)if(i%2===0)body+=`<rect x="${field.x}" y="${field.y+i*field.h/10}" width="${field.w}" height="${field.h/10}" fill="#0a4f36" opacity=".17"/>`;
    body+=`<rect x="${field.x+12}" y="${field.y+12}" width="${field.w-24}" height="${field.h-24}" rx="22" fill="none" stroke="#ffffff55" stroke-width="3"/><g transform="translate(${field.x} ${field.y}) scale(${field.w/680} ${field.h/1000})" fill="none" stroke="#fff" stroke-width="3"><rect x="16" y="16" width="648" height="968" rx="8"/><path d="M16 500H664 M92 16V180H588V16 M92 984V820H588V984 M235 16V78H445V16 M235 984V922H445V984"/><circle cx="340" cy="500" r="104"/><path d="M250 180Q340 260 430 180 M250 820Q340 740 430 820"/><circle cx="340" cy="500" r="5" fill="#fff"/></g>`;
    for (const slot of slots) {
      const player=state.players.find(p=>p.id===item.assignments[slot.id]);if(!player)continue;
      const x=field.x+field.w*slot.x/100,y=field.y+field.h*slot.y/100;
      const cardColor={Gardien:'#20a873','Défenseur':'#4388e6','Milieu':'#8964da','Attaquant':'#e45d70'}[playerCategory(player)]||'#8392a8';
      body+=`<g transform="translate(${x} ${y}) scale(1.13) translate(${-x-36} ${-y-61})" filter="url(#cardShadow)"><rect x="${x-6}" y="${y-6}" width="84" height="132" rx="16" fill="#fff"/><rect x="${x-6}" y="${y-6}" width="84" height="8" rx="4" fill="${cardColor}"/>${picture(player.photo,x,y,72,98,(label(player)||'?').slice(0,2).toUpperCase(),'xMidYMin')}<rect x="${x}" y="${y+94}" width="72" height="28" rx="8" fill="#fff"/>${text(x+36,y+113,fit(label(player),10),13,ink,750,'middle')}<circle cx="${x+67}" cy="${y+5}" r="15" fill="${cardColor}"/>${text(x+67,y+9,slot.role,10,'#fff',800,'middle')}${item.captainId===player.id?`<circle cx="${x+5}" cy="${y+5}" r="14" fill="#f0b52f" stroke="#fff" stroke-width="3"/>${text(x+5,y+10,'C',12,'#563900',900,'middle')}`:''}</g>`;
    }
    body+=`<g filter="url(#softShadow)"><rect x="938" y="175" width="607" height="${height-235}" rx="28" fill="#ffffffee"/></g><rect x="938" y="175" width="607" height="112" rx="28" fill="url(#headerGradient)"/><path d="M938 258 Q1160 315 1545 235 V175 H938Z" fill="#ffffff12"/>${text(979,213,best?'★  ÉQUIPE DE LA SAISON':'⚽  FEUILLE DE MATCH',16,'#cbd7e8',750)}${text(979,248,best?'ÉQUIPE TYPE':'COMPOSITION D’ÉQUIPE',27,'#fff',800)}`;
    if(match){
      body+=`${picture(home?.logo,958,306,60,60,'FC')}${text(1030,333,fit(home?.name||'Club',18),15,ink,750)}${text(1030,354,'DOMICILE',10,muted,700)}${picture(away?.logo,1480,306,60,60,'FC')}${text(1468,333,fit(away?.name||'Club',18),15,ink,750,'end')}${text(1468,354,'VISITEUR',10,muted,700,'end')}`;
      body+=`<rect x="1180" y="302" width="120" height="70" rx="22" fill="${played?'#17263d':'#edf2ff'}"/>${text(1240,337,scoreKnown?`${match.homeScore} – ${match.awayScore}`:'— : —',26,played?'#fff':'#405dcc',850,'middle')}${text(1240,358,match.forfeitSide ? matchForfeitLabel(match) : played?(scoreKnown?'TERMINÉ':'À COMPLÉTER'):'À VENIR',11,played?'#aebed3':'#7080b5',800,'middle')}`;
      body+=text(958,402,[date(match.date),match.time,match.competition].filter(Boolean).join(' · '),14,muted,600);
      if(match.venue)body+=text(958,427,'⌖  '+fit(match.venue,48),13,muted,500);
    }else body+=text(958,330,best?'Proposition calculée pour la saison active':'Choisir une composition enregistrée',15,muted);
    const coachDisplay=best?'Analyse automatique SR1 Foot':coachName||'À définir',captainDisplay=best?'Non attribué':captain?label(captain):'À choisir';
    body+=`<rect x="958" y="458" width="552" height="92" rx="18" fill="url(#formationGradient)"/><circle cx="992" cy="504" r="21" fill="#ffffffaa"/>${text(992,511,'⚽',18,'#405ccc',700,'middle')}${text(1025,489,'FORMATION CHOISIE',11,'#6375a3',750)}${text(1025,526,item.formation,29,'#314fbf',850)}${text(1490,491,`${starters.length} / ${slots.length} titulaires`,14,ink,700,'end')}${text(1490,520,best?'Points indicatifs · par poste':`${bench.length} remplaçant${bench.length===1?'':'s'}`,13,muted,600,'end')}<rect x="958" y="568" width="552" height="88" rx="18" fill="#17263d"/>${text(982,594,'ENCADREMENT',10,'#aebdd0',750)}${text(982,626,'COACH',11,'#aebdd0',750)}${text(1040,626,fit(coachDisplay,25),16,'#fff',750)}<circle cx="1320" cy="612" r="22" fill="#f0b52f"/>${text(1320,618,'C',16,'#563900',900,'middle')}${text(1354,600,'CAPITAINE',10,'#aebdd0',750)}${text(1354,627,fit(captainDisplay,17),16,'#fff',750)}${text(958,700,(best?'JOUEURS RETENUS · ':'BANC DE TOUCHE · ')+bench.length,16,accent,750)}`;
    if(!bench.length)body+=text(958,735,best?'Aucune statistique disponible.':'Aucun remplaçant sélectionné.',14,muted);
    bench.forEach((p,i)=>{const x=958,y=720+i*68,pick=best?.starters.find(entry=>entry.player.id===p.id),role=pick?.selectedRole||primaryPosition(p)||'—',roleColor={Gardien:'#20a873','Défenseur':'#4388e6','Milieu':'#8964da','Attaquant':'#e45d70'}[playerCategory(p)]||'#8392a8';body+=`<rect x="958" y="${y-4}" width="552" height="62" rx="14" fill="${i%2?'#fff':'#f6f8fc'}" stroke="#e8edf5"/><rect x="958" y="${y-4}" width="5" height="62" rx="3" fill="${roleColor}"/>${picture(p.photo,x+12,y,42,54,(label(p)||'?').slice(0,2).toUpperCase(),'xMidYMin')}${text(x+66,y+23,fit(label(p),27),15,ink,700)}${text(x+66,y+44,role,11,roleColor,750)}${pick?text(1490,y+29,`${Number(pick.points.toFixed(2))} pts`,14,'#405ccc',700,'end'):''}`;});
  } else {
    const matches=fixtures().filter(match=>match.status==='played');
    const portrait=orientation==='portrait';
    height=width*(portrait?297/210:210/297);
    const count=!portrait && matches.length>16?2:1;
    const per=Math.max(1,Math.ceil(matches.length/count));
    const colWidth=(width-20*(count+1))/count;
    const rowHeight=Math.min(118,(height-218)/per);
    const size=Math.min(count===2?18:28,rowHeight*.44);
    const logo=Math.min(count===2?38:62,rowHeight*.78);
    body+=text(32,174,'MATCHS JOUÉS  ·  '+matches.length,24,ink,800);
    if(!matches.length)body+=text(32,245,'Aucune rencontre jouée.',22,muted);
    matches.forEach((match,index)=>{
      const x=20+Math.floor(index/per)*(colWidth+20), y=195+(index%per)*rowHeight;
      const home=club(match.homeClubId),away=club(match.awayClubId);
      const score=[matchForfeitLabel(match),matchHasScore(match)?`${match.homeScore} – ${match.awayScore}`:''].filter(Boolean).join(' · ')||'—';
      const mid=y+rowHeight/2,baseline=mid+size*.34;
      const limit=Math.min(36,Math.floor((colWidth*.36-logo-28)/(size*.65)));
      body+=rect(x,y,colWidth,rowHeight-2,index%2?'#fff':'#e7edf7',8)
        +picture(home?.logo,x+10,mid-logo/2,logo,logo,'FC')
        +text(x+logo+22,baseline,fit(home?.name||'Club',limit),size,ink,700)
        +text(x+colWidth/2,baseline,score,Math.min(size*1.1,colWidth*.25/(score.length*.6)),accent,850,'middle')
        +text(x+colWidth-logo-22,baseline,fit(away?.name||'Club',limit),size,ink,700,'end')
        +picture(away?.logo,x+colWidth-logo-10,mid-logo/2,logo,logo,'FC');
    });
  }
  const defs=`<defs><linearGradient id="pitchGradient" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#23915a"/><stop offset=".52" stop-color="#176f47"/><stop offset="1" stop-color="#0f5a3b"/></linearGradient><linearGradient id="headerGradient" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#17263d"/><stop offset=".58" stop-color="#243d61"/><stop offset="1" stop-color="#9c2346"/></linearGradient><linearGradient id="formationGradient" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef2ff"/><stop offset="1" stop-color="#f8eaf0"/></linearGradient><filter id="softShadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#1b2c46" flood-opacity=".18"/></filter><filter id="cardShadow" x="-35%" y="-25%" width="170%" height="170%"><feDropShadow dx="0" dy="6" stdDeviation="7" flood-color="#102d24" flood-opacity=".38"/></filter></defs>`;
  const [svgWidth,svgHeight]=orientation==='portrait'?[794,1123]:[1123,794];
  const viewHeight=Math.max(height,width*svgHeight/svgWidth);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${width} ${viewHeight}" preserveAspectRatio="xMidYMin meet">${eco && layoutKey==='formation'?studioEcoStyle:defs}<rect width="${width}" height="${viewHeight}" fill="#f1f5fa"/>${banner}${body}</svg>`;
}
function studioEditor() {
  studioImageUrl = '';
  const templates=[['club','📊','Statistiques du club','Vue générale du club'],['season','🏆','Résultat de la saison','Bilan des matchs joués'],['squad','👥','Statistiques de l’effectif','Effectif et chiffres par poste'],['standings','🏅','Classement','Tableau manuel de l’équipe active'],['coach','🏆','Classement du coach','Gardiens, postes et performances'],['bestteam','⭐','Équipe type','Proposition calculée pour la saison'],['results','📅','Résultats des matchs','Scores de la saison'],['players','⚽','Statistiques des joueurs','Matchs, buts, passes et cartons'],['formation','📋','Composition d’équipe','Terrain et banc de touche']];
  const templateButton=([id,icon,title,description])=>`<button type="button" class="studio-template ${studioLayout===id?'selected':''}" data-studio-select="${id}"><span class="studio-template-icon">${icon}</span><span><b>${title}</b><small>${description}</small></span><i>↗</i></button>`;
  const orientationGroups=[['standings','🏅','Classement'],['coach','🏆','Classement du coach'],['results','📅','Résultats des matchs'],['players','⚽','Statistiques des joueurs']];
  const orientationCard=([id,icon,title])=>`<section class="studio-template studio-template-orientation-card ${studioLayout===id?'selected':''}"><div class="studio-orientation-card-heading"><span class="studio-template-icon">${icon}</span><span><b>${title}</b><small>Choisis un format A4</small></span></div><div class="studio-orientation-options"><button type="button" class="studio-orientation-option ${studioLayout===id&&studioOrientation==='portrait'?'selected':''}" data-studio-select="${id}" data-studio-orientation="portrait"><span>▯</span><b>Vertical</b><small>Portrait</small></button><button type="button" class="studio-orientation-option ${studioLayout===id&&studioOrientation==='landscape'?'selected':''}" data-studio-select="${id}" data-studio-orientation="landscape"><span>▭</span><b>Horizontal</b><small>Paysage</small></button></div></section>`;
  const templateLibrary=`${templates.filter(item=>!orientationGroups.some(group=>group[0]===item[0])).map(templateButton).join('')}<div class="studio-orientation-library"><div class="studio-orientation-library-title"><span class="panel-label">FORMATS A4</span><small>Une seule création, puis choisis son orientation</small></div>${orientationGroups.map(orientationCard).join('')}</div>`;
  const formations=state.formations.filter(item=>item.teamId===activeTeam()?.id && (item.seasonId||'')===activeSeasonId());
  if (!formations.some(item=>item.id===studioCompositionId)) studioCompositionId=formations.find(item=>item.matchId===appCurrentMatch()?.id)?.id||'';
  const selected=templates.find(item=>item[0]===studioLayout)||templates[0];
  studioLayout = selected[0];
  const eco=studioEcoLayouts.has(studioLayout);
  const printOptions=['formation','bestteam'].includes(studioLayout)?`
    <div class="studio-print-mode" role="group" aria-label="Rendu de l’impression">
      <button type="button" data-studio-mode="color" aria-pressed="${!eco}">Couleur</button>
      <button type="button" data-studio-mode="eco" aria-pressed="${eco}" title="Fond blanc et photos en gris pour économiser l’encre">Éco · économiser l’encre</button>
    </div>`:'';
  const generation=++studioGeneration;
  Promise.resolve().then(async()=>{
    try {
      const svg=await studioCreateSvg(studioLayout,formations.find(item=>item.id===studioCompositionId),studioOrientation);
      if(generation!==studioGeneration||page!=='studio')return;
      studioImageUrl=`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      const preview=document.getElementById('studio-generated-preview');if(preview)preview.src=studioImageUrl;
    } catch(error) { console.error(error);message('Impossible de préparer l’aperçu.'); }
  });
   return `${header('Studio <span>graphique.</span>','Crée une affiche à partager ou à imprimer.')}<div class="studio-workspace"><aside class="panel studio-library"><div class="studio-library-head"><span class="panel-label">MODÈLES DISPONIBLES</span><h2>Choisis un modèle</h2></div>${templateLibrary}${studioLayout==='formation'?`<label class="studio-formation-select">Composition enregistrée<select name="studio-composition"><option value="">${formations.length?'Choisir une composition':'Aucune composition enregistrée'}</option>${formations.map(item=>{const match=state.matches.find(m=>m.id===item.matchId),scored=Number.isInteger(match?.homeScore)&&Number.isInteger(match?.awayScore),suffix=match?.status==='played'&&scored?` · ${match.homeScore}–${match.awayScore}`:'';return `<option value="${esc(item.id)}" ${item.id===studioCompositionId?'selected':''}>${esc(item.title||'Composition de match')}${suffix}</option>`}).join('')}</select></label><p class="studio-preview-help">Les compositions liées à un match joué affichent automatiquement son score.</p>`:''}</aside><section class="studio-preview-column"><div class="studio-toolbar"><div><span class="panel-label">APERÇU DE LA CRÉATION</span><b>${esc(selected[2])}</b></div><div class="studio-export-actions">${printOptions}<button class="btn-secondary" type="button" data-studio-print>🖨 IMPRIMER</button><button class="btn-secondary" type="button" data-studio-pdf>📄 CRÉER UN PDF</button><button class="btn-primary" type="button" data-studio-png>🖼 EXPORTER PNG</button></div></div><div class="studio-preview-shell"><div class="studio-artboard ${eco?'studio-eco':''} ${studioOrientation==='portrait'?'studio-portrait':'studio-landscape'}" id="studio-artboard"><img id="studio-generated-preview" alt="Aperçu de ${esc(selected[2])}"></div></div><p class="studio-preview-help">L’aperçu utilise les données de l’équipe active.</p></section></div>`;
}
async function tacticalSave() {
  tacticalSync();
  const match=fixtures().find(item=>item.id===composition.matchId);
  if (!match) { message('Choisis une rencontre de l’équipe active.');return; }
  const old=state.formations.find(item=>item.teamId===activeTeam()?.id && (item.seasonId||'')===activeSeasonId() && item.matchId===match.id);
  const record={...old,id:old?.id||crypto.randomUUID(),teamId:activeTeam()?.id,seasonId:activeSeasonId(),title:`${club(match.homeClubId)?.name||'Club'} – ${club(match.awayClubId)?.name||'Club'}`,formation:composition.formation,matchId:match.id,coachName:tacticalCoachName(composition),coachPlayerId:composition.coachPlayerId||'',captainId:composition.captainId||'',assignments:{...composition.assignments},benchIds:[...composition.benchIds],participantIds:[...composition.participantIds],positions:{...composition.positions},createdAt:old?.createdAt||new Date().toISOString(),updatedAt:new Date().toISOString()};
  await save('formations',[...state.formations.filter(item=>item.id!==record.id),record]);
  const participantIds = [...composition.participantIds];
  try { await changeMatches(matches=>matches.map(item=>item.id===match.id?{...item,participantIds}:item)); }
  catch(error) { message('Composition enregistrée. Les participants de la rencontre n’ont pas pu être mis à jour. Réessaie d’enregistrer.');throw error; }
  message('Composition et participants enregistrés.');render();
}
function studioExportFilename(extension) {
  const formation=state.formations.find(item=>item.id===studioCompositionId),match=state.matches.find(item=>item.id===formation?.matchId);
  const home=club(match?.homeClubId)?.shortName||club(match?.homeClubId)?.name,away=club(match?.awayClubId)?.shortName||club(match?.awayClubId)?.name;
  const score=match?.status==='played'&&Number.isInteger(match.homeScore)&&Number.isInteger(match.awayScore)?`${match.homeScore}-${match.awayScore}`:'';
  const detail=match?[home,away,score].filter(Boolean).join('-'):formation?.formation||'';
  return stadiumExportName(studioLayout,extension,[detail,studioEcoLayouts.has(studioLayout)?'eco':''].filter(Boolean).join('-'));
}
async function studioExportPng() {
  if (!studioImageUrl) { message('L’aperçu est en cours de préparation.');return; }
  const image=new Image();
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error('Impossible de préparer l’image.'));image.src=studioImageUrl;});
  const canvas=document.createElement('canvas');canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
  const context=canvas.getContext('2d');context.fillStyle=studioEcoLayouts.has(studioLayout)?'#fff':'#f1f5fa';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0);
  const result=await window.stadium.exportImage(canvas.toDataURL('image/png'),studioExportFilename('png'));
  if(!result.canceled)message(`Image enregistrée : ${exportedFileLabel(result.filePath)}`);
}
content.addEventListener('change',event=>{
  if(event.target.name==='tactical-match'){
    const matchId=event.target.value, existing=state.formations.find(item=>item.teamId===activeTeam()?.id&&(item.seasonId||'')===activeSeasonId()&&item.matchId===matchId),match=fixtures().find(item=>item.id===matchId);
    appChooseMatch(matchId);render();
  } else if(event.target.name==='tactical-captain') {
    composition.captainId=event.target.value;render();
  } else if(event.target.name==='tactical-coach-player') {
    composition.coachPlayerId=event.target.value;render();
  } else if(event.target.name==='tactical-system') {
    const previous={...composition,formation:event.target.value,assignments:{},benchIds:[...composition.benchIds]};
    composition=tacticalNormalize(previous);render();
  } else if(event.target.name==='studio-composition') { const saved=state.formations.find(item=>item.id===event.target.value);if(saved)appChooseMatch(saved.matchId);studioCompositionId=event.target.value;render(); }
},true);
content.addEventListener('input',event=>{if(event.target.name==='tactical-coach'){composition.coachName=event.target.value;const preview=content.querySelector('.tactical-staff-coach');if(preview)preview.textContent=event.target.value.trim()||'À définir'}},true);
content.addEventListener('click',async event=>{
  const button=event.target.closest('button');if(!button)return;
  try {
    if(button.dataset.tacticalSystem){event.stopImmediatePropagation();const previous={...composition,formation:button.dataset.tacticalSystem,assignments:{},benchIds:[...composition.benchIds]};composition=tacticalNormalize(previous);render();}
    else if(button.dataset.tacticalAdd){event.stopImmediatePropagation();tacticalMove(button.dataset.tacticalAdd,'bench');render();}
    else if(button.dataset.tacticalRemove){event.stopImmediatePropagation();tacticalMove(button.dataset.tacticalRemove,'remove');render();}
    else if(button.hasAttribute('data-tactical-save')){event.stopImmediatePropagation();button.disabled=true;await tacticalSave();}
    else if(button.dataset.studioMode){
      event.stopImmediatePropagation();
      if(button.dataset.studioMode==='eco')studioEcoLayouts.add(studioLayout);
      else studioEcoLayouts.delete(studioLayout);
      render();
    }
    else if(button.dataset.studioSelect){event.stopImmediatePropagation();studioLayout=button.dataset.studioSelect;studioOrientation=button.dataset.studioOrientation||(['formation','bestteam'].includes(studioLayout)?'landscape':'portrait');studioImageUrl='';render();}
    else if(button.hasAttribute('data-studio-print')){event.stopImmediatePropagation();if(!studioImageUrl)message('L’aperçu est en cours de préparation.');else window.print();}
    else if(button.hasAttribute('data-studio-pdf')){event.stopImmediatePropagation();if(!studioImageUrl){message('L’aperçu est en cours de préparation.');return;}const result=await window.stadium.exportPdf(studioExportFilename('pdf'));if(!result.canceled)message(`PDF enregistré : ${exportedFileLabel(result.filePath)}`);}
    else if(button.hasAttribute('data-studio-png')){event.stopImmediatePropagation();await studioExportPng();}
  } catch(error){console.error(error);message(error.message||'L’opération a échoué.');button.disabled=false;}
},true);
content.addEventListener('dragstart',event=>{
  const card=event.target.closest('[data-tactical-player]');if(!card)return;
  const player=state.players.find(item=>item.id===card.dataset.tacticalPlayer);
  if (tacticalPlayerIsInjured(player)) { event.preventDefault(); message('Ce joueur est blessé et ne peut pas être sélectionné dans la formation.'); return; }
  event.dataTransfer.setData('text/plain',card.dataset.tacticalPlayer);event.dataTransfer.effectAllowed='move';
},true);
content.addEventListener('dragover',event=>{
  if(event.target.closest('[data-tactical-slot],[data-tactical-bench]')){event.preventDefault();event.dataTransfer.dropEffect='move';}
},true);
content.addEventListener('drop',event=>{
  const target=event.target.closest('[data-tactical-slot],[data-tactical-bench]');if(!target)return;
  event.preventDefault();event.stopImmediatePropagation();
  const playerId=event.dataTransfer.getData('text/plain');
  tacticalMove(playerId,target.dataset.tacticalSlot||'bench');render();
},true);
