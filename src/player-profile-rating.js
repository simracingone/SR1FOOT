/* Calcul des profils de joueurs. Le module Effectif possède les réglages ;
 * l’extension Cartes joueurs ne fait que consommer ces valeurs en lecture. */
const ratingClamp = (value, min = 20, max = 99) => Math.max(min, Math.min(max, Math.round(Number(value) || 0)));
const ratingLevels = [
  ['pace','VIT · Vitesse',['Lent','Normal','Rapide','Très rapide']],
  ['shooting','TIR · Tir',['Tir faible','Tir correct','Bon tireur','Excellent tireur']],
  ['passing','PAS · Passe',['Passes imprécises','Passes correctes','Bon passeur','Excellent passeur']],
  ['dribbling','DRI · Dribble',['Peu à l’aise','À l’aise','Bon dribbleur','Excellent dribbleur']],
  ['defending','DEF · Défense',['Défense faible','Défense correcte','Bon défenseur','Excellent défenseur']],
  ['physical','PHY · Physique',['Physique faible','Physique correct','Solide','Très puissant']]
];
const ratingLevelValues = [20,40,60,80];
const ratingSettings = player => player?.ratingSettingsByTeam ?? player?.futSettingsByTeam ?? {};

function ratingPlayerCoachFieldsLegacy(player, team) {
  const config = ratingSettings(player)[team?.id] || {};
  return `<div class="field full form-disclosure rating-coach-settings"><div class="form-section-heading"><span class="form-section-icon rating">★</span><span><b>Carte joueur · contrôle coach</b><small>Propre à ${esc(team?.name || 'l’équipe active')}</small></span></div><p>Laisse la note vide pour utiliser le calcul automatique. Les cartes Bronze, Argent et Or sont automatiques. Seul le coach peut attribuer une carte Bleue, Champion ou Rouge.</p><div class="rating-coach-fields">${field('ratingManualOverall','Note manuelle',config.manualOverall??'','number','min="1" max="99" placeholder="Auto"')}${field('ratingAdjustment','Ajustement permanent',config.adjustment??0,'number','min="-10" max="10"')}<div class="field"><label>Carte spéciale attribuée par le coach</label><select name="ratingSpecialStyle"><option value="" ${!config.specialStyle?'selected':''}>Automatique</option><option value="blue" ${config.specialStyle==='blue'?'selected':''}>Bleue</option><option value="champion" ${config.specialStyle==='champion'?'selected':''}>Champion</option><option value="red" ${config.specialStyle==='red'?'selected':''}>Rouge</option></select></div></div></div>`;
}

function playerRating(player, data = stats().get(player.id) || {}) {
  const matches = data.matchesPlayed || 0, played = Math.max(1, matches), per = key => (data[key] || 0) / played;
  const attributes = {
    pace: ratingClamp(49 + per('successfulDribbles') * 2.2 + per('defensiveReturns') * 1.5 + Math.min(played, 12) * .35),
    shooting: ratingClamp(40 + per('goals') * 13 + per('shotsOnTarget') * 3 + per('shots') * .8 + per('penaltiesScored') + per('woodwork') * .5 - per('chancesMissed') * 1.2 - per('penaltiesMissed') * 2),
    passing: ratingClamp(43 + per('assists') * 11 + per('keyPasses') * 3.2 + Math.min(10, per('passesCompleted') * .25) + per('throughBalls') * 1.1 + per('longPasses') * .5 + per('crossesCompleted') * .8 - per('passesFailed') * .5),
    dribbling: ratingClamp(45 + per('successfulDribbles') * 4 + per('keyPasses') * .8 - per('turnovers') * .7 - per('failedDribbles') - per('offsides') * .4),
    defending: ratingClamp(36 + per('tackles') * 3 + per('interceptions') * 3.2 + per('defensiveReturns') * 2 + per('recoveries') * 1.1 + per('clearances') * 2 + per('blocks') * 2 + per('goalLineClearances') * 2 + per('saves') * 2.4 + per('penaltySaves') * 3 + per('keeperWon') * 2 + per('keeperClaims') - per('keeperLost') - per('keeperErrors') * 2 - per('tacklesMissed') - per('errorsToShot') * 2 - per('errorsToGoal') * 4 - per('ownGoals') * 3),
    physical: ratingClamp(47 + per('physicalDuelsWon') * 3 + per('defensiveReturns') * 1.2 + per('aerialWon') * .5 + per('foulsWon') * .4 - per('physicalDuelsLost') - per('fouls') * .3 + Math.min(played, 15) * .4)
  };
  const code = primaryPosition(player), keeper = isGoalkeeper(player), defensive = ['DC','DG','DD','DLD','DLG'].includes(code), midfield = ['MDC','MC','MOC','MD','MG'].includes(code);
  const weights = keeper ? [.04,.03,.18,.08,.48,.19] : defensive ? [.14,.05,.15,.09,.40,.17] : midfield ? [.13,.12,.27,.21,.14,.13] : [.20,.30,.15,.23,.04,.08];
  const discipline = per('yellowCards') * .3 + per('redCards') * 1.5 + per('whiteCards') * .4, config = ratingSettings(player)[activeTeam()?.id] || {};
  for (const [key] of ratingLevels) if (ratingLevelValues.includes(Number(config.attributeLevels?.[key]))) attributes[key] = Number(config.attributeLevels[key]);
  const values = Object.values(attributes), automatic = ratingClamp(values.reduce((sum,value,index)=>sum+value*weights[index],0) + (data.coachAdjustment || 0) / Math.max(1, data.coachMatches || 0) - discipline);
  const adjusted = ratingClamp(automatic + (Number(config.adjustment)||0));
  const overall = config.manualOverall !== null && config.manualOverall !== undefined && config.manualOverall !== '' ? ratingClamp(config.manualOverall,1,99) : adjusted;
  const automaticTier = overall >= 75 ? 'gold' : overall >= 65 ? 'silver' : 'bronze', specialStyle=['blue','champion','red'].includes(config.specialStyle)?config.specialStyle:'';
  return { overall, automatic, tier:specialStyle||automaticTier, automaticTier, specialStyle, attributes, matches, manual:overall!==adjusted, adjustment:Number(config.adjustment)||0 };
}

function ratingMiniRating(player, rating = playerRating(player)) {
  return `<button type="button" class="player-gen-badge ${rating.tier}" data-rating-player="${esc(player.id)}" title="Voir la carte joueur de ${esc(label(player))}" aria-label="Note générale ${rating.overall} de ${esc(label(player))}"><span>Note</span><b>${rating.overall}</b></button>`;
}

function ratingPlayerCoachFields(player, team) {
  const stateInfo=playerAvailability(player,team?.id);
  const availability=`<div class="field full player-availability-settings"><div class="form-section-heading"><span class="form-section-icon">⚕</span><span><b>État actuel du joueur</b><small>Visible dans l’effectif et la composition</small></span></div>${select('availabilityStatus','État',[['available','Disponible'],['injured','Blessé'],['suspended','Suspendu'],['unavailable','Indisponible']],stateInfo.status)}${field('availabilitySince','Depuis le',stateInfo.since||'','date')}${field('availabilityNote','Détail',stateInfo.note||'','text','placeholder="Ex. Entorse · retour prévu le 18/12"')}</div>`;
  const config=ratingSettings(player)[team?.id]||{};
  const levels=`<div class="field full rating-level-settings"><div class="form-section-heading"><span class="form-section-icon rating">★</span><span><b>Caractéristiques du joueur</b><small>Choisis un niveau par capacité, ou laisse le calcul des matchs.</small></span></div><p>Chaque choix fixe la statistique à 20, 40, 60 ou 80. La note générale est recalculée selon le poste.</p><div class="rating-level-grid">${ratingLevels.map(([key,title,names])=>`<div class="field"><label for="rating-level-${key}">${title}</label><select id="rating-level-${key}" name="ratingLevel_${key}"><option value="">Calcul automatique</option>${names.map((name,index)=>`<option value="${ratingLevelValues[index]}" ${Number(config.attributeLevels?.[key])===ratingLevelValues[index]?'selected':''}>${name} · ${ratingLevelValues[index]}</option>`).join('')}</select></div>`).join('')}</div></div>`;
  return availability+levels+`<details class="field full rating-advanced"><summary>Options avancées · note et carte spéciale</summary>${ratingPlayerCoachFieldsLegacy(player,team)}</details>`;
}
