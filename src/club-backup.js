const collections = ['players', 'matches', 'clubs', 'settings', 'teams', 'formations', 'seasons', 'standings'];

function clubData(data, clubId) {
  const owner = data.clubs.find(item => item.id === clubId);
  if (!owner) throw new Error('Club introuvable.');
  const teams = data.teams.filter(item => item.clubId === clubId);
  if (!teams.length) throw new Error('Ce club ne possède aucune équipe.');
  const teamIds = new Set(teams.map(item => item.id));
  const matches = data.matches.filter(item => teamIds.has(item.teamId));
  const standings = data.standings.filter(item => teamIds.has(item.teamId));
  const opponentIds = new Set(matches.flatMap(item => [item.homeClubId, item.awayClubId]));
  for (const standing of standings) for (const row of standing.rows || []) opponentIds.add(row.clubId);
  opponentIds.add(clubId);
  const settings = data.settings[0] || {};
  return {
    players: data.players.filter(item => item.clubId === clubId || (!item.clubId && [item.teamId, ...(item.teamIds || [])].some(id => teamIds.has(id)))),
    matches,
    clubs: data.clubs.filter(item => opponentIds.has(item.id)),
    settings: [{ mainClubId: clubId, activeTeamId: teamIds.has(settings.activeTeamId) ? settings.activeTeamId : teams[0].id,
      activeSeasons: Object.fromEntries(Object.entries(settings.activeSeasons || {}).filter(([id]) => teamIds.has(id))),
      bestTeamFormations: Object.fromEntries(Object.entries(settings.bestTeamFormations || {}).filter(([key]) => teams.some(team => key.startsWith(`${team.id}:`)))) }],
    teams,
    formations: data.formations.filter(item => teamIds.has(item.teamId)),
    seasons: data.seasons.filter(item => teamIds.has(item.teamId)),
    standings
  };
}

function referencedImages(data) {
  const found = new Set();
  const pattern = /^img\/(?:club|joueurs|application)\/[\w.-]+\.(?:png|jpe?g|webp)$/i;
  function visit(value) {
    if (typeof value === 'string') { if (pattern.test(value)) found.add(value); }
    else if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === 'object') Object.values(value).forEach(visit);
  }
  for (const key of collections) visit(data[key]);
  return found;
}

function validateClubData(bundle) {
  const id = bundle.clubId, data = bundle.data;
  if (typeof id !== 'string' || !id || !data.clubs.some(item => item.id === id)) throw new Error('Le club de la sauvegarde est invalide.');
  const teams = data.teams.filter(item => item.clubId === id);
  if (!teams.length || teams.length !== data.teams.length) throw new Error('Les équipes de la sauvegarde sont invalides.');
  const teamIds = new Set(teams.map(item => item.id));
  const referencedClubs = new Set([id]);
  for (const match of data.matches) {
    if (match.homeClubId !== id && match.awayClubId !== id) throw new Error('Un match ne concerne pas ce club.');
    referencedClubs.add(match.homeClubId);
    referencedClubs.add(match.awayClubId);
  }
  for (const standing of data.standings) for (const row of standing.rows || []) referencedClubs.add(row.clubId);
  if (data.clubs.some(item => !referencedClubs.has(item.id)) ||
      [...referencedClubs].some(clubId => !data.clubs.some(item => item.id === clubId))) {
    throw new Error('Les clubs référencés par la sauvegarde sont invalides.');
  }
  if (data.players.some(item => item.clubId && item.clubId !== id) ||
      data.players.some(item => [item.teamId, ...(item.teamIds || [])].filter(Boolean).some(teamId => !teamIds.has(teamId))) ||
      data.matches.some(item => !teamIds.has(item.teamId)) ||
      ['formations', 'seasons', 'standings'].some(key => data[key].some(item => !teamIds.has(item.teamId)))) {
    throw new Error('La sauvegarde contient des données hors du club sélectionné.');
  }
  if (data.settings.length !== 1 || data.settings[0].mainClubId !== id) throw new Error('Les paramètres du club sont invalides.');
  if (bundle.assets.some(asset => !referencedImages(data).has(asset.path))) throw new Error('La sauvegarde contient une image hors du club sélectionné.');
}

function mergeClubData(current, bundle, mode) {
  validateClubData(bundle);
  const id = bundle.clubId, incoming = bundle.data;
  const oldTeamIds = new Set(current.teams.filter(item => item.clubId === id).map(item => item.id));
  const merge = (old, added) => {
    const records = new Map(old.map(item => [item.id, item]));
    added.forEach(item => records.set(item.id, item));
    return [...records.values()];
  };
  const next = {};
  for (const key of collections) {
    if (key === 'settings') continue;
    let old = current[key];
    if (mode === 'replace') {
      if (key === 'clubs') old = old.filter(item => item.id !== id);
      else if (key === 'teams') old = old.filter(item => item.clubId !== id);
      else if (key === 'players') old = old.filter(item => item.clubId !== id && !(!item.clubId && oldTeamIds.has(item.teamId)));
      else if (key === 'matches') old = old.filter(item => !oldTeamIds.has(item.teamId));
      else old = old.filter(item => !oldTeamIds.has(item.teamId));
    }
    // Les clubs adverses servent de références : conserver leurs fiches locales.
    const added = key === 'clubs' ? incoming.clubs.filter(item => item.id === id || !old.some(record => record.id === item.id)) : incoming[key];
    next[key] = merge(old, added);
  }
  const settings = current.settings[0] || {}, selected = incoming.settings[0];
  const activeTeamId = settings.activeTeamId && next.teams.some(item => item.id === settings.activeTeamId) ? settings.activeTeamId : selected.activeTeamId;
  next.settings = [{ ...settings, mainClubId: next.teams.find(item => item.id === activeTeamId)?.clubId || id, activeTeamId,
    activeSeasons: { ...settings.activeSeasons, ...selected.activeSeasons },
    bestTeamFormations: { ...settings.bestTeamFormations, ...selected.bestTeamFormations } }];
  return next;
}

module.exports = { clubData, referencedImages, validateClubData, mergeClubData };
