/* Cartes joueurs : calcul local à partir des données de l'équipe et de la saison actives. */
let ratingSelectedPlayerId = '';

function ratingCard(player, compact = false, rating = playerRating(player)) {
  const a = rating.attributes, availability = playerAvailability(player), stateLabel = playerAvailabilityLabel(player);
  return `<article class="rating-card ${rating.tier} ${compact?'compact':''}" data-rating-card="${esc(player.id)}">
    <div class="rating-card-glow"></div><header><div class="rating-card-meta"><b>${rating.overall}</b><span>Note</span><em>${esc(primaryPosition(player)||'—')}</em>${logo(club(player.clubId||ownClub()),'rating-club-logo')}</div></header>
    <div class="rating-player-image">${photo(player.photo,label(player),'rating-player-photo')}</div>${availability.status!=='available'?`<span class="rating-status-pill ${availability.status}">${availability.status==='injured'?'⚕ ':availability.status==='suspended'?'⛔ ':'! '}${stateLabel}</span>`:''}
    <h3>${esc(label(player))}</h3><div class="rating-divider"></div>
    <div class="rating-attributes"><span><b>${a.pace}</b> VIT</span><span><b>${a.shooting}</b> TIR</span><span><b>${a.passing}</b> PAS</span><span><b>${a.dribbling}</b> DRI</span><span><b>${a.defending}</b> DEF</span><span><b>${a.physical}</b> PHY</span></div>
    ${rating.specialStyle?`<small class="rating-card-mode">CARTE ${rating.specialStyle==='blue'?'BLEUE':rating.specialStyle==='champion'?'CHAMPION':'ROUGE'} · COACH</small>`:rating.manual?'<small class="rating-card-mode">NOTE COACH</small>':rating.adjustment?`<small class="rating-card-mode">AJUSTEMENT ${rating.adjustment>0?'+':''}${rating.adjustment}</small>`:'<small class="rating-card-mode">CALCUL AUTOMATIQUE</small>'}
  </article>`;
}

function ratingCardsPage() {
  const players = roster();
  if (!players.length) return `${header('Cartes <span>joueurs.</span>','Les notes évoluent avec les performances.')}<section class="panel rating-empty">Ajoute d’abord des joueurs à cette équipe.</section>`;
  if (!players.some(player=>player.id===ratingSelectedPlayerId)) ratingSelectedPlayerId=players[0].id;
  const totals = stats();
  const selected=players.find(player=>player.id===ratingSelectedPlayerId),rating=playerRating(selected, totals.get(selected.id));
  return `${header('Cartes <span>joueurs.</span>','Une lecture ludique des performances de l’équipe.',`<span class="season-tag">★ ${esc(activeTeam()?.name||'ÉQUIPE')}</span>`)}<div class="rating-page">
    <section class="panel rating-feature"><div class="rating-feature-card">${ratingCard(selected, false, rating)}</div><div class="rating-feature-info"><span class="panel-label">CARTE SÉLECTIONNÉE</span><h2>${esc(label(selected))}</h2><p>Note calculée sur ${rating.matches} match${rating.matches>1?'s':''}, selon le poste ${esc(primaryPosition(selected)||'non défini')} et les faits enregistrés.</p><div class="rating-score-summary"><span><b>${rating.automatic}</b> Calcul</span><span><b>${rating.adjustment>0?'+':''}${rating.adjustment}</b> Coach</span><span><b>${rating.overall}</b> Note finale</span></div><div class="rating-feature-actions"><button class="btn-primary" data-export-rating="${esc(selected.id)}">⬇ EXPORTER EN PNG</button></div><small>Les réglages du joueur restent disponibles dans l’Effectif joueur. Bronze &lt; 65 · Argent 65–74 · Or ≥ 75.</small></div></section>
    <section class="panel rating-collection"><div class="panel-heading"><div><span class="panel-label">COLLECTION DE L’ÉQUIPE</span><h2>Toutes les cartes</h2></div><span>${players.length} joueurs</span></div><div class="rating-card-grid">${players.map(player=>`<button type="button" class="rating-card-choice ${player.id===selected.id?'active':''}" data-rating-player="${esc(player.id)}">${ratingCard(player, true, playerRating(player, totals.get(player.id)))}</button>`).join('')}</div></section>
  </div>`;
}

function ratingImage(source) { return new Promise(resolve=>{ if(!source)return resolve(null);const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src=source; }); }
async function ratingExportCard(player) {
  const rating = playerRating(player);
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1256;
  const ctx = canvas.getContext('2d');
  const accent = { bronze:'#9a5331', silver:'#526477', gold:'#8a620a', blue:'#2e5daf', champion:'#6a46a0', red:'#a12e48' }[rating.tier];
  const [portrait, badge] = await Promise.all([
    ratingImage(imageUrl(player.photo)),
    ratingImage(imageUrl(club(player.clubId || ownClub())?.logo))
  ]);
  ctx.fillStyle = '#f5f7fb';
  ctx.fillRect(0, 0, 900, 1256);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 900, 18);
  ctx.font = 'bold 28px Segoe UI';
  ctx.fillText('SR1 FOOT  /  PROFIL JOUEUR', 56, 83);
  if (badge) {
    const scale = 76 / Math.max(badge.width, badge.height);
    ctx.drawImage(badge, 768, 39, badge.width * scale, badge.height * scale);
  }
  ctx.fillStyle = '#e5eaf3';
  ctx.fillRect(56, 125, 788, 570);
  if (portrait) {
    const scale = Math.min(788 / portrait.width, 570 / portrait.height);
    const width = portrait.width * scale, height = portrait.height * scale;
    ctx.drawImage(portrait, (900 - width) / 2, 125 + (570 - height) / 2, width, height);
  }
  ctx.fillStyle = '#18243a';
  ctx.font = 'bold 52px Segoe UI';
  ctx.fillText(label(player), 56, 770, 788);
  ctx.fillStyle = accent;
  ctx.font = 'bold 30px Segoe UI';
  ctx.fillText(`${primaryPosition(player) || 'Poste libre'}  ·  Note ${rating.overall} / 99`, 56, 823, 788);
  const labels = ['Vitesse', 'Tir', 'Passe', 'Dribble', 'Défense', 'Physique'];
  Object.values(rating.attributes).forEach((value, index) => {
    const x = 56 + (index % 2) * 402, y = 865 + Math.floor(index / 2) * 88;
    ctx.fillStyle = '#fff';
    ctx.fillRect(x, y, 386, 72);
    ctx.fillStyle = '#18243a';
    ctx.font = '28px Segoe UI';
    ctx.textAlign = 'left';
    ctx.fillText(labels[index], x + 20, y + 46);
    ctx.fillStyle = accent;
    ctx.font = 'bold 30px Segoe UI';
    ctx.textAlign = 'right';
    ctx.fillText(String(value), x + 366, y + 46);
  });
  ctx.textAlign = 'left';
  ctx.fillStyle = '#526477';
  ctx.font = '24px Segoe UI';
  ctx.fillText(activeSeasonName(), 56, 1196, 788);
  return window.stadium.exportImage(canvas.toDataURL('image/png'),`SR1FOOT-Carte-Joueur-${label(player)}.png`);
}

document.getElementById('content')?.addEventListener('click',async event=>{const selectPlayer=event.target.closest('[data-rating-player]');if(selectPlayer){event.preventDefault();event.stopImmediatePropagation();ratingSelectedPlayerId=selectPlayer.dataset.ratingPlayer;page='rating';render();return}const exportButton=event.target.closest('[data-export-rating]');if(exportButton){event.preventDefault();event.stopImmediatePropagation();const player=state.players.find(item=>item.id===exportButton.dataset.exportRating);if(!player)return;exportButton.disabled=true;try{const result=await ratingExportCard(player);if(!result.canceled)message('Carte joueur enregistrée en PNG.')}catch(error){message(`Export impossible : ${error.message}`)}finally{exportButton.disabled=false}}},true);

window.sr1Extensions?.register({
  id: 'player-cards',
  page: 'rating',
  title: 'CARTES JOUEURS',
  render: ratingCardsPage,
  api: { playerRating, ratingMiniRating }
});
