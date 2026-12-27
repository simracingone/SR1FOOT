/* PippoFoot extension.
 * This module is deliberately isolated from SR1 Foot's clubs, teams, matches
 * and standings. It reads only extensions/pippofoot/data through the read-only
 * preload bridge and never writes to the SR1 Foot collections.
 */
let pippoFootData = null;
let pippoFootLoading = null;
let pippoFootError = '';
let pippoFootDivision = 'D1';
let pippoFootPool = 'Unique';
let pippoFootMatchday = 0;
let pippoFootTop = '';

const pippoFootTopDefinitions = [
  ['attack', 'Top attaques', 'Buts marqués', 'top-attaques.png'],
  ['defense', 'Top défenses', 'Buts encaissés', 'top-defenses.png'],
  ['wins', 'Plus de victoires', 'Victoires', 'top-victoires.png'],
  ['form', 'Équipes en forme', 'Résultats sur les 5 derniers matchs', 'top-forme.png'],
  ['progress', 'Plus belles progressions', 'Évolution entre deux journées', 'top-progressions.png'],
  ['draws', 'Rois du nul', 'Matchs nuls', 'top-nuls.png'],
  ['away', 'Meilleurs à l’extérieur', 'Points à l’extérieur', 'top-exterieur.png'],
  ['home', 'Forteresses à domicile', 'Points à domicile', 'top-domicile.png'],
  ['spectacle', 'Matchs spectaculaires', 'Buts marqués + encaissés', 'top-spectacle.png'],
  ['worst', 'La pire équipe', 'Points', 'top-catastrophe.png']
];

const pfText = value => String(value ?? '');
const pfEscape = value => pfText(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// index.html lives in src/, while the isolated extension lives at the project root.
const pfAsset = relative => `../extensions/pippofoot/assets/${relative}`;
const pfNorm = value => pfText(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
const pfNumber = value => Number.isFinite(Number(value)) ? Number(value) : 0;

async function loadPippoFootData() {
  if (pippoFootLoading) return pippoFootLoading;
  pippoFootLoading = window.stadium.readExtensionData('pippofoot')
    .then(data => { pippoFootData = data; pippoFootError = ''; pippoFootLoading = null; if (typeof render === 'function') render(); return data; })
    .catch(error => { pippoFootError = error.message || 'Impossible de charger les données PippoFoot.'; pippoFootLoading = null; if (typeof render === 'function') render(); throw error; });
  return pippoFootLoading;
}

function pippoFootDivisions() {
  return Object.keys(pippoFootData?.official || {}).filter(id => /^D[1-5]$/.test(id)).sort((a, b) => Number(a.slice(1)) - Number(b.slice(1)));
}
function pippoFootPools(division = pippoFootDivision) {
  const pools = Object.keys(pippoFootData?.official?.[division] || {});
  return pools.sort((a, b) => a === 'Unique' ? -1 : b === 'Unique' ? 1 : a.localeCompare(b, 'fr'));
}
function pippoFootPoolRecord(division = pippoFootDivision, pool = pippoFootPool) {
  return pippoFootData?.official?.[division]?.[pool] || null;
}
function pippoFootDays(division = pippoFootDivision, pool = pippoFootPool) {
  return pippoFootData?.archive?.[division]?.[pool] || [];
}
function pippoFootClampDay(day, division = pippoFootDivision, pool = pippoFootPool) {
  const days = pippoFootDays(division, pool);
  return days.length ? Math.max(1, Math.min(Number(day) || days.length, days.length)) : 0;
}
function pippoFootEnsureContext() {
  const divisions = pippoFootDivisions();
  if (!divisions.includes(pippoFootDivision)) pippoFootDivision = divisions[0] || 'D1';
  const pools = pippoFootPools();
  if (!pools.includes(pippoFootPool)) pippoFootPool = pools[0] || 'Unique';
  pippoFootMatchday = pippoFootClampDay(pippoFootMatchday);
}
function pippoFootOfficialRows(division = pippoFootDivision, pool = pippoFootPool) {
  const raw = pippoFootPoolRecord(division, pool)?.standings || [];
  return raw.map((row, index) => ({
    team: pfText(row?.[0]), officialRank: index + 1, officialPoints: pfNumber(row?.[1]),
    officialPlayed: pfNumber(row?.[2]), officialWins: pfNumber(row?.[3]), officialDraws: pfNumber(row?.[4]),
    officialGoalsFor: pfNumber(row?.[5]), officialGoalsAgainst: pfNumber(row?.[6])
  })).filter(row => row.team);
}
function pippoFootTeamNames(division, pool) {
  return pippoFootOfficialRows(division, pool).map(row => row.team);
}
function pippoFootPenalty(division, pool, team) {
  const key = `${division}/${pool}|${team}`;
  return pfNumber(pippoFootData?.penalties?.[key]);
}
function pippoFootEmptyStats(team) {
  return { team, j: 0, w: 0, n: 0, l: 0, bp: 0, bc: 0, pts: 0, homePts: 0, awayPts: 0, formResults: [] };
}
function pippoFootStats(division, pool, until = pippoFootMatchday) {
  const official = pippoFootOfficialRows(division, pool);
  const byName = new Map(official.map(row => [pfNorm(row.team), pippoFootEmptyStats(row.team)]));
  const days = pippoFootDays(division, pool);
  const end = Math.max(0, Math.min(Number(until) || days.length, days.length));
  const canonical = name => byName.get(pfNorm(name));
  const add = (team, scored, conceded, venue) => {
    const row = canonical(team); if (!row) return;
    row.j++; row.bp += scored; row.bc += conceded;
    const points = scored > conceded ? 3 : scored === conceded ? 1 : 0;
    row.pts += points; row[scored > conceded ? 'w' : scored === conceded ? 'n' : 'l']++;
    if (venue === 'home') row.homePts += points; else row.awayPts += points;
    row.formResults.push(points === 3 ? 'V' : points === 1 ? 'N' : 'D');
  };
  days.slice(0, end).forEach(day => (day.matches || []).forEach(match => {
    const homeScore = Number(match.homeScore), awayScore = Number(match.awayScore);
    if (Number.isFinite(homeScore) && Number.isFinite(awayScore)) {
      add(match.home, homeScore, awayScore, 'home'); add(match.away, awayScore, homeScore, 'away');
    } else if (String(match.status || '').toUpperCase() === 'NON JOUÉ') {
      const home = canonical(match.home), away = canonical(match.away);
      if (home) home.j++;
      if (away) away.j++;
    }
  }));
  byName.forEach(row => { row.formPts = row.formResults.slice(-5).reduce((sum, mark) => sum + (mark === 'V' ? 3 : mark === 'N' ? 1 : 0), 0); row.penalty = pippoFootPenalty(division, pool, row.team); row.pts -= row.penalty; row.difference = row.bp - row.bc; });
  return [...byName.values()];
}
function pippoFootRanks(division, pool, day) {
  return pippoFootStats(division, pool, day).filter(row => row.j > 0).sort((a, b) => b.pts - a.pts || b.difference - a.difference || b.bp - a.bp || a.bc - b.bc || a.team.localeCompare(b.team, 'fr'));
}
function pippoFootProgress(division, pool, day, team) {
  if (day <= 1) return 0;
  const before = pippoFootRanks(division, pool, day - 1).findIndex(row => row.team === team);
  const now = pippoFootRanks(division, pool, day).findIndex(row => row.team === team);
  return before < 0 || now < 0 ? 0 : Math.max(0, before - now);
}
function pippoFootTopRows(type) {
  const rows = [];
  pippoFootPools().forEach(pool => {
    const day = pippoFootClampDay(pippoFootMatchday || pippoFootDays(pippoFootDivision, pool).length, pippoFootDivision, pool);
    pippoFootStats(pippoFootDivision, pool, day).filter(row => row.j > 0).forEach(row => rows.push({ ...row, pool, progress: pippoFootProgress(pippoFootDivision, pool, day, row.team) }));
  });
  const sorters = {
    attack: (a, b) => b.bp - a.bp || a.bc - b.bc,
    defense: (a, b) => a.bc - b.bc || b.pts - a.pts,
    wins: (a, b) => b.w - a.w || b.pts - a.pts,
    form: (a, b) => b.formPts - a.formPts || b.pts - a.pts,
    progress: (a, b) => b.progress - a.progress || b.pts - a.pts,
    draws: (a, b) => b.n - a.n || b.pts - a.pts,
    away: (a, b) => b.awayPts - a.awayPts || b.pts - a.pts,
    home: (a, b) => b.homePts - a.homePts || b.pts - a.pts,
    spectacle: (a, b) => (b.bp + b.bc) - (a.bp + a.bc) || b.bp - a.bp,
    worst: (a, b) => a.pts - b.pts || a.difference - b.difference
  };
  return rows.sort(sorters[type] || sorters.attack).slice(0, 5);
}
function pippoFootTopValue(type, row) {
  if (type === 'attack') return `${row.bp} buts`;
  if (type === 'defense') return `${row.bc} encaissés`;
  if (type === 'wins') return `${row.w} victoire${row.w > 1 ? 's' : ''}`;
  if (type === 'form') { const marks = row.formResults.slice(-5); return `${row.formPts} points · ${marks.filter(x => x === 'V').length} V · ${marks.filter(x => x === 'N').length} N · ${marks.filter(x => x === 'D').length} D`; }
  if (type === 'progress') return `+${row.progress} place${row.progress > 1 ? 's' : ''}`;
  if (type === 'draws') return `${row.n} nul${row.n > 1 ? 's' : ''}`;
  if (type === 'away') return `${row.awayPts} point${row.awayPts > 1 ? 's' : ''}`;
  if (type === 'home') return `${row.homePts} point${row.homePts > 1 ? 's' : ''}`;
  if (type === 'spectacle') return `${row.bp + row.bc} buts cumulés (${row.bp} marqués · ${row.bc} encaissés)`;
  return `${row.pts} point${row.pts > 1 ? 's' : ''}`;
}
function pippoFootLogo(team, className = 'pf-club-logo') {
  const file = pippoFootClubFile(team);
  return file ? `<img class="${className}" src="${pfAsset(`logos/${encodeURI(file)}`)}" alt="Écusson ${pfEscape(team)}" loading="lazy">` : `<span class="pf-club-fallback" aria-hidden="true">⚽</span>`;
}
function pippoFootTopIcon(type, className = 'pf-top-icon') {
  const def = pippoFootTopDefinitions.find(item => item[0] === type);
  return def ? `<img class="${className}" src="${pfAsset(`img/${def[3]}`)}" alt="${pfEscape(def[1])}" loading="lazy">` : '';
}
function pippoFootDate(day) { return pfText(day?.date || '').replace(/^./, c => c.toUpperCase()); }
function pippoFootPenaltyNote(division, pool) {
  const entries = Object.entries(pippoFootData?.penalties || {}).filter(([key, value]) => key.startsWith(`${division}/${pool}|`) && pfNumber(value));
  return entries.length ? `<p class="pf-penalty-note"><span class="pf-penalty-icon" aria-hidden="true">!</span><strong>Pénalité FFF :</strong> ${entries.map(([key, value]) => `${pfEscape(key.split('|')[1])} −${pfNumber(value)} point${pfNumber(value) > 1 ? 's' : ''}`).join(' · ')}</p>` : '';
}
function pippoFootClubKey(team) {
  return pfNorm(team).replace(/\s+(?:FC|US|AS|CS|ES|CA|SP|SMH|OC|F\.C\.)?\s*\d+$/, '').trim();
}
function pippoFootClubFile(team) {
  let file = pippoFootData?.logos?.[team];
  if (team === 'VALLEE BLEU BOUVESSE' || team === 'VALLEE BLEU BOUVESSE 2') file = 'fff-550795.jpg';
  if (file === '553559896f6a02d.jpg') file = 'fff-581454.jpg';
  return file || '';
}
function pippoFootWatchRisks() {
  const rows = [];
  pippoFootDivisions().forEach(division => pippoFootPools(division).forEach(pool => {
    const standings = pippoFootOfficialRows(division, pool);
    standings.forEach((row, index) => {
      const team = row.team, root = team.replace(/\s+[2-9]$/, '').trim();
      rows.push({ team, root, division, pool, rank: index + 1, count: standings.length, level: Number(division.slice(1)) });
    });
  }));
  const bases = rows.filter(row => !/\s[2-9]$/.test(row.team));
  const reserves = rows.filter(row => /\s[2-9]$/.test(row.team));
  const risks = [];
  bases.forEach(base => reserves.filter(reserve => reserve.root === base.root && [base.level + 1, base.level + 2].includes(reserve.level)).forEach(reserve => {
    const red = base.rank >= base.count - 2 && reserve.rank <= 3;
    const orange = !red && base.rank >= base.count - 3 && reserve.rank <= 4;
    if (red || orange) risks.push({ root: base.root, base, reserve, level: red ? 'red' : 'orange', label: red ? 'Conflit possible' : 'À surveiller' });
  }));
  return risks.sort((a, b) => (a.level === 'red' ? 0 : 1) - (b.level === 'red' ? 0 : 1));
}
function pippoFootWatchForTeam(team) {
  return pippoFootWatchRisks().find(risk => risk.base.team === team || risk.reserve.team === team);
}
function pippoFootWatchBadge(team) {
  const risk = pippoFootWatchForTeam(team);
  return risk ? `<button type="button" class="pf-watch-badge ${risk.level}" data-pf-watch="${pfEscape(team)}" title="Voir le conflit de montée"><img src="${pfAsset(`img/watch-${risk.level === 'red' ? 'conflict' : 'monitor'}.png`)}" alt=""><span>${risk.label}</span></button>` : '';
}
const pippoFootHighlightDefinitions = [
  ['forfeit', 'Forfait général', 'highlight-forfait-general.png'],
  ['promotion', 'En route vers la montée', 'highlight-montee.png'],
  ['relegation', 'Relégable', 'highlight-relegable.png'],
  ['watch', 'Équipe à surveiller', 'highlight-surveiller.png']
];
function pippoFootStored(key) {
  try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { return {}; }
}
const pippoFootHighlights = pippoFootStored('pippofoot-team-highlights');
const pippoFootFavorites = pippoFootStored('pippofoot-team-favorites');
const pippoFootMarkKey = (division, pool, team) => `${division}|${pool}|${team}`;
function pippoFootMarks(division, pool, team) {
  const key = pippoFootMarkKey(division, pool, team), marks = [];
  if (pippoFootFavorites[key]) marks.push(['favorite', 'Coup de cœur', 'highlight-coup-de-coeur.png']);
  const saved = pippoFootHighlights[key];
  (Array.isArray(saved) ? saved : saved ? [saved] : []).forEach(item => {
    const definition = pippoFootHighlightDefinitions.find(entry => entry[0] === item.effectId);
    if (definition) marks.push(definition);
  });
  return marks;
}
function pippoFootMarkIcon(mark) { return `<img src="${pfAsset(`img/${mark[2]}`)}" alt="${pfEscape(mark[1])}" title="${pfEscape(mark[1])}">`; }
function pippoFootMarkCell(division, pool, team) {
  const marks = pippoFootMarks(division, pool, team);
  return `<button type="button" class="pf-mark-cell" data-pf-mark="${pfEscape(team)}" title="Mettre en avant ${pfEscape(team)}">${marks.length ? marks.map(pippoFootMarkIcon).join('') : '<span>＋</span>'}</button>`;
}
function pippoFootSaveMarks() {
  localStorage.setItem('pippofoot-team-highlights', JSON.stringify(pippoFootHighlights));
  localStorage.setItem('pippofoot-team-favorites', JSON.stringify(pippoFootFavorites));
}
function pippoFootOpenMarkPicker(division, pool, team) {
  document.querySelector('.pf-mark-modal-backdrop')?.remove();
  const key = pippoFootMarkKey(division, pool, team), selected = new Set(pippoFootMarks(division, pool, team).map(mark => mark[0]));
  const options = [['favorite', 'Coup de cœur', 'highlight-coup-de-coeur.png'], ...pippoFootHighlightDefinitions];
  document.body.insertAdjacentHTML('beforeend', `<div class="pf-mark-modal-backdrop"><div class="pf-mark-modal" role="dialog" aria-modal="true" aria-label="Mettre en avant une équipe"><header>${pippoFootLogo(team)}<div><h2>Mettre en avant</h2><small>${pfEscape(team)} · ${pfEscape(division)} · ${pfEscape(pool)}</small></div><button type="button" class="pf-mark-close" aria-label="Fermer">×</button></header><div class="pf-mark-options">${options.map(mark => `<button type="button" data-pf-mark-option="${mark[0]}" class="${selected.has(mark[0]) ? 'selected' : ''}">${pippoFootMarkIcon(mark)}<span>${mark[1]}</span></button>`).join('')}</div><footer><button type="button" class="pf-mark-save">Valider</button><button type="button" class="pf-mark-clear">Tout retirer</button></footer></div></div>`);
  const modal = document.querySelector('.pf-mark-modal-backdrop'), close = () => modal.remove();
  modal.querySelector('.pf-mark-close').onclick = close;
  modal.onclick = event => { if (event.target === modal) close(); };
  modal.querySelectorAll('[data-pf-mark-option]').forEach(button => button.onclick = () => { const id = button.dataset.pfMarkOption; if (selected.has(id)) selected.delete(id); else selected.add(id); button.classList.toggle('selected', selected.has(id)); });
  modal.querySelector('.pf-mark-save').onclick = () => {
    if (selected.has('favorite')) pippoFootFavorites[key] = true; else delete pippoFootFavorites[key];
    const effects = pippoFootHighlightDefinitions.filter(mark => selected.has(mark[0])).map(mark => ({ effectId: mark[0], division, pool, team }));
    if (effects.length) pippoFootHighlights[key] = effects; else delete pippoFootHighlights[key];
    pippoFootSaveMarks(); close(); render();
  };
  modal.querySelector('.pf-mark-clear').onclick = () => { delete pippoFootFavorites[key]; delete pippoFootHighlights[key]; pippoFootSaveMarks(); close(); render(); };
}
function pippoFootOpenWatchModal(team) {
  const risk = pippoFootWatchForTeam(team);
  if (!risk) return;
  document.querySelector('.pf-watch-modal-backdrop')?.remove();
  const direct = risk.reserve.level === risk.base.level + 1;
  const explanation = risk.level === 'red' ? (direct ? 'L’équipe première est en zone basse et la réserve en zone haute. Une descente et une montée pourraient rapprocher les deux équipes dans la même division.' : 'L’équipe première est en zone basse et la réserve en zone haute. Une descente et une montée pourraient les placer dans la même division.') : 'Les positions actuelles peuvent provoquer un mouvement de division. La situation devra être confirmée par les règlements et les résultats finaux.';
  const line = (row, label) => `<button type="button" data-pf-watch-division="${pfEscape(row.division)}" data-pf-watch-pool="${pfEscape(row.pool)}"><strong>${label}</strong><span>${pfEscape(row.team)} · ${pfEscape(row.division)} ${pfEscape(row.pool)} · ${row.rank}e/${row.count}</span></button>`;
  document.body.insertAdjacentHTML('beforeend', `<div class="pf-watch-modal-backdrop"><div class="pf-watch-modal" role="dialog" aria-modal="true" aria-label="Conflit de montée"><div class="pf-watch-modal-head">${pippoFootLogo(risk.root, 'pf-watch-logo')}<div><small>CLUB À SURVEILLER</small><h2>${pfEscape(risk.root)}</h2></div><button type="button" class="pf-watch-close" aria-label="Fermer">×</button></div><div class="pf-watch-level ${risk.level}"><img src="${pfAsset(`img/watch-${risk.level === 'red' ? 'conflict' : 'monitor'}.png`)}" alt="">${risk.label}</div><p>${pfEscape(explanation)}</p><div class="pf-watch-lines">${line(risk.base, 'Équipe première')}${line(risk.reserve, 'Réserve')}</div><small>Projection sportive uniquement, pas une décision officielle du District.</small></div></div>`);
  const modal = document.querySelector('.pf-watch-modal-backdrop');
  modal.querySelector('.pf-watch-close').addEventListener('click', () => modal.remove());
  modal.addEventListener('click', event => { if (event.target === modal) modal.remove(); });
  modal.querySelectorAll('[data-pf-watch-division]').forEach(button => button.addEventListener('click', () => {
    pippoFootDivision = button.dataset.pfWatchDivision; pippoFootPool = button.dataset.pfWatchPool; pippoFootMatchday = 0; pippoFootTop = '';
    modal.remove(); render();
  }));
}
function pippoFootTeamEntries(team) {
  const file = pippoFootClubFile(team), entries = [];
  pippoFootDivisions().forEach(division => pippoFootPools(division).forEach(pool => pippoFootOfficialRows(division, pool).forEach(row => {
    const sameClub = file ? pippoFootClubFile(row.team) === file : row.team === team;
    if (sameClub) entries.push({ team: row.team, division, pool });
  })));
  return entries;
}
function pippoFootOpenTeamModal(team) {
  document.querySelector('.pf-team-modal')?.remove();
  const entries = pippoFootTeamEntries(team);
  const list = entries.map(entry => `<button type="button" class="pf-team-entry" data-pf-modal-division="${entry.division}" data-pf-modal-pool="${pfEscape(entry.pool)}"><strong>${pfEscape(entry.team)}</strong><small>${pfEscape(entry.division)} · ${pfEscape(entry.pool === 'Unique' ? 'Poule unique' : `Poule ${entry.pool}`)} →</small></button>`).join('');
  document.body.insertAdjacentHTML('beforeend', `<div class="pf-team-modal" role="dialog" aria-modal="true" aria-label="Équipes référencées"><div class="pf-team-modal-card"><div class="pf-team-modal-head">${pippoFootLogo(team, 'pf-modal-logo')}<div><span class="pf-kicker">ÉQUIPES RÉFÉRENCÉES</span><h2>${pfEscape(pippoFootClubKey(team))}</h2><p>${entries.length} équipe${entries.length > 1 ? 's' : ''} trouvée${entries.length > 1 ? 's' : ''} dans les divisions FFF.</p></div><button type="button" class="pf-team-modal-close" aria-label="Fermer">×</button></div><div class="pf-team-entry-list">${list || '<p class="pf-empty">Aucune autre équipe référencée.</p>'}</div></div></div>`);
  const modal = document.querySelector('.pf-team-modal');
  modal.querySelector('.pf-team-modal-close')?.addEventListener('click', () => modal.remove());
  modal.addEventListener('click', event => { if (event.target === modal) modal.remove(); });
  modal.querySelectorAll('[data-pf-modal-division]').forEach(entry => entry.addEventListener('click', () => {
    pippoFootDivision = entry.dataset.pfModalDivision;
    pippoFootPool = entry.dataset.pfModalPool;
    pippoFootMatchday = 0;
    pippoFootTop = '';
    modal.remove();
    if (typeof render === 'function') render();
  }));
}
function pippoFootTopCards() {
  return `<section class="pf-top-panel"><div class="pf-section-heading"><div><span class="pf-kicker">PIPPOFOOT · TOPS DISTRICT</span><h2>Les tops de la division</h2></div><small>Les classements regroupent toutes les poules de la division sélectionnée.</small></div><div class="pf-top-grid">${pippoFootTopDefinitions.map(([id, title, subtitle]) => `<button class="pf-top-card ${pippoFootTop === id ? 'active' : ''}" data-pf-top="${id}">${pippoFootTopIcon(id)}<strong>${pfEscape(title)}</strong><small>${pfEscape(subtitle)}</small></button>`).join('')}</div></section>`;
}
// Tableau District de l'Isère Seniors 2026/2027, colonne de référence :
// 3 descentes de Ligue (mise en évidence dans le document du 8 décembre 2026).
// https://isere.fff.fr/wp-content/uploads/sites/102/2026/10/TABLEAU-MONTEES-DESCENTES-SENIORS-2026-2027.pdf
// Les rangs à départager entre poules restent orange : l'article 24.3 exige
// un mini-championnat et PippoFoot ne dispose pas du Fair-Play ni des décisions finales.
const pippoFootMovementRules = {
  D1: { up: 3, down: 4, uncertain: 0 },
  D2: { up: 2, down: 4, uncertain: 1, contestedDrops: 1, contestedPools: 2 },
  D3: { up: 2, down: 2, uncertain: 1, contestedDrops: 3, contestedPools: 4 },
  D4: { up: 2, down: 3, uncertain: 0 },
  D5: { up: 2, down: 0, uncertain: 0 }
};
function pippoFootRankingZone(division, index, count, complete = true) {
  const rule = pippoFootMovementRules[division];
  if (!complete || !rule) return '';
  if (index < rule.up) return 'promotion';
  if (index >= count - rule.down) return 'relegation';
  if (index >= count - rule.down - rule.uncertain) return 'risk';
  return '';
}
function pippoFootRanking() {
  const day = pippoFootClampDay(pippoFootMatchday), rows = pippoFootRanks(pippoFootDivision, pippoFootPool, day);
  const complete = rows.length === pippoFootOfficialRows(pippoFootDivision, pippoFootPool).length && rows.length > 0;
  const rule = pippoFootMovementRules[pippoFootDivision];
  const legend = complete && rule ? `<div class="pf-zone-legend"><span><i class="pf-zone-key promotion"></i>${rule.up} places · montée possible</span>${rule.down ? `<span><i class="pf-zone-key relegation"></i>${rule.down} dernières places · descente possible</span>` : ''}${rule.uncertain ? `<span><i class="pf-zone-key risk"></i>Rang à départager · ${rule.contestedDrops} sur ${rule.contestedPools} descendent</span>` : ''}<small>Projection 2026/2027 avec 3 descentes de Ligue. Départages, réserves et décisions du District peuvent modifier les mouvements.</small></div>` : '';
  return `<section class="pf-panel"><div class="pf-section-heading"><div><span class="pf-kicker">CLASSEMENT OFFICIEL · ${pfEscape(pippoFootDivision)} · ${pfEscape(pippoFootPool === 'Unique' ? 'Poule unique' : `Poule ${pippoFootPool}`)}</span><h2>Classement</h2></div><span class="pf-badge">${rows.length} équipes</span></div>${legend}<div class="pf-table-wrap"><table class="pf-table"><thead><tr><th>#</th><th>Équipe</th><th>Pts</th><th>J</th><th>V</th><th>N</th><th>BP</th><th>BC</th><th>Forme</th><th>Repère</th></tr></thead><tbody>${rows.map((row, index) => { const zone = pippoFootRankingZone(pippoFootDivision, index, rows.length, complete); return `<tr class="${zone ? `pf-zone-${zone}` : ''}" title="${zone === 'promotion' ? 'Montée possible · position provisoire' : zone === 'relegation' ? 'Descente possible · position provisoire' : zone === 'risk' ? 'Départage entre poules nécessaire' : ''}"><td class="pf-rank">${index + 1}</td><td><div class="pf-team-cell" data-pf-team="${pfEscape(row.team)}" tabindex="0" title="Voir les équipes référencées">${pippoFootLogo(row.team)}<strong>${pfEscape(row.team)}</strong></div>${pippoFootWatchBadge(row.team)}</td><td class="pf-points">${row.pts}</td><td>${row.j}</td><td>${row.w}</td><td>${row.n}</td><td>${row.bp}</td><td>${row.bc}</td><td><span class="pf-form">${row.formResults.slice(-5).map(mark => `<i class="${mark === 'V' ? 'win' : mark === 'N' ? 'draw' : 'loss'}">${mark}</i>`).join('') || '—'}</span></td><td>${pippoFootMarkCell(pippoFootDivision, pippoFootPool, row.team)}</td></tr>`; }).join('') || '<tr><td colspan="10">Aucune donnée validée pour cette poule.</td></tr>'}</tbody></table></div>${pippoFootPenaltyNote(pippoFootDivision, pippoFootPool)}<p class="pf-source">Source séparée : relevés officiels FFF archivés dans l’extension PippoFoot.</p></section>`;
}
function pippoFootWatchList() {
  const risks = pippoFootWatchRisks();
  return `<section class="pf-panel pf-watch-list"><div class="pf-section-heading"><div><span class="pf-kicker">SITUATIONS SPORTIVES À SUIVRE</span><h2>Clubs à surveiller</h2><p>Montées et descentes possibles entre équipe première et réserve.</p></div><span class="pf-badge">${risks.length} situation${risks.length > 1 ? 's' : ''}</span></div><div class="pf-watch-grid">${risks.map(risk => `<button type="button" class="pf-watch-card ${risk.level}" data-pf-watch="${pfEscape(risk.base.team)}">${pippoFootLogo(risk.root)}<span><strong>${pfEscape(risk.root)}</strong><small>${pfEscape(risk.base.division)} ${pfEscape(risk.base.pool)} · ${risk.base.rank}e/${risk.base.count} → ${pfEscape(risk.reserve.team)} en ${pfEscape(risk.reserve.division)} ${pfEscape(risk.reserve.pool)} · ${risk.reserve.rank}e</small></span><em>${risk.label}</em></button>`).join('') || '<p>Aucune situation sensible détectée sur le classement actuel.</p>'}</div></section>`;
}
function pippoFootResults() {
  const days = pippoFootDays(), day = days[pippoFootClampDay(pippoFootMatchday) - 1], matches = day?.matches || [];
  return `<section class="pf-panel pf-results"><div class="pf-section-heading"><div><span class="pf-kicker">RÉSULTATS FFF · ${pfEscape(pippoFootDivision)} · ${pfEscape(pippoFootPool)}</span><h2>Journée ${day?.day || '—'}</h2></div><small>${pfEscape(pippoFootDate(day))}</small></div><div class="pf-match-list">${matches.length ? matches.map(match => `<article class="pf-match"><div class="pf-match-meta">${pfEscape(match.day || day.day || '')} <span>·</span> ${pfEscape(day?.date || '')}</div><div class="pf-match-teams"><span>${pfEscape(match.home)}</span>${pippoFootLogo(match.home, 'pf-match-logo')}<strong>${Number.isFinite(Number(match.homeScore)) && Number.isFinite(Number(match.awayScore)) ? `${match.homeScore} – ${match.awayScore}` : '—'}</strong>${pippoFootLogo(match.away, 'pf-match-logo')}<span>${pfEscape(match.away)}</span></div></article>`).join('') : '<div class="pf-empty">Aucun résultat publié pour cette journée.</div>'}</div><p class="pf-source">Les résultats affichés restent indépendants des rencontres enregistrées dans SR1 Foot.</p></section>`;
}
function pippoFootTopTable() {
  const def = pippoFootTopDefinitions.find(item => item[0] === pippoFootTop), rows = pippoFootTopRows(pippoFootTop);
  return `<section class="pf-panel pf-top-results"><div class="pf-top-result-head">${pippoFootTopIcon(pippoFootTop, 'pf-top-result-icon')}<div><span class="pf-kicker">STATISTIQUE À L’AFFICHE · TOUTES LES POules</span><h2>${pfEscape(def?.[1] || 'Top')}</h2><p>${pfEscape(def?.[2] || '')} · ${pfEscape(pippoFootDivision)} · journée ${pippoFootMatchday}</p></div><button class="pf-back" data-pf-back>← Classement et résultats</button></div><div class="pf-top-table-wrap"><table class="pf-top-table"><thead><tr><th>#</th><th>Club</th><th>Poule</th><th>Valeur</th></tr></thead><tbody>${rows.map((row, index) => `<tr><td class="pf-rank">${index + 1}</td><td><div class="pf-team-cell pf-big-team" data-pf-team="${pfEscape(row.team)}" tabindex="0" title="Voir les équipes référencées">${pippoFootLogo(row.team)}<strong>${pfEscape(row.team)}</strong></div></td><td class="pf-pool">${pfEscape(row.pool === 'Unique' ? 'Unique' : `Poule ${row.pool}`)}</td><td class="pf-top-value">${pfEscape(pippoFootTopValue(pippoFootTop, row))}</td></tr>`).join('') || '<tr><td colspan="4">Aucune donnée validée pour ce top.</td></tr>'}</tbody></table></div></section>`;
}
function pippoFootPage() {
  if (!pippoFootData) { if (!pippoFootLoading) loadPippoFootData(); return `<div class="pippofoot-page"><section class="pf-panel pf-loading"><span class="pf-spinner"></span><h2>Chargement de PippoFoot…</h2><p>Les données FFF de l’extension sont chargées séparément.</p>${pippoFootError ? `<p class="pf-error">${pfEscape(pippoFootError)}</p>` : ''}</section></div>`; }
  pippoFootEnsureContext();
  const divisions = pippoFootDivisions(), pools = pippoFootPools(), days = pippoFootDays(), day = days[pippoFootMatchday - 1];
  const body = pippoFootTop ? pippoFootTopTable() : `<div class="pf-overview-grid"><div>${pippoFootRanking()}</div><div>${pippoFootResults()}</div></div>`;
  return `<div class="pippofoot-page"><header class="pf-header"><div><span class="pf-kicker">EXTENSION INDÉPENDANTE · DONNÉES FFF</span><h1>PippoFoot <span>/ Classements district</span></h1><p>Classements, résultats et tops vidéo en pleine largeur.</p></div><span class="pf-isolation-badge">Données isolées</span></header><nav class="pf-nav" aria-label="Navigation PippoFoot"><span class="pf-nav-label">Division</span>${divisions.map(id => `<button class="pf-nav-button ${id === pippoFootDivision ? 'active' : ''}" data-pf-division="${id}">${id}</button>`).join('')}<i></i><span class="pf-nav-label">Poule</span>${pools.map(id => `<button class="pf-nav-button ${id === pippoFootPool ? 'active' : ''}" data-pf-pool="${pfEscape(id)}">${id === 'Unique' ? 'Unique' : `Poule ${pfEscape(id)}`}</button>`).join('')}<div class="pf-day-nav"><button data-pf-day="1" class="${pippoFootMatchday === 1 ? 'active' : ''}">J1</button><button data-pf-day="${Math.max(1, Math.ceil(days.length / 2))}" class="${pippoFootMatchday === Math.ceil(days.length / 2) ? 'active' : ''}">Mi-saison</button><button data-pf-day="${days.length}" class="${pippoFootMatchday === days.length ? 'active' : ''}">Dernière journée</button><button data-pf-step="-1" ${pippoFootMatchday <= 1 ? 'disabled' : ''}>‹</button><span>Journée ${pippoFootMatchday || '—'}<small>${pfEscape(pippoFootDate(day))}</small></span><button data-pf-step="1" ${pippoFootMatchday >= days.length ? 'disabled' : ''}>›</button></div></nav>${pippoFootTopCards()}${body}${pippoFootTop ? '' : pippoFootWatchList()}</div>`;
}

document.getElementById('content')?.addEventListener('click', event => {
  const button = event.target.closest('[data-pf-division],[data-pf-pool],[data-pf-day],[data-pf-step],[data-pf-top],[data-pf-back],[data-pf-team],[data-pf-watch],[data-pf-mark]');
  if (!button) return;
  event.preventDefault(); event.stopImmediatePropagation();
  if (button.dataset.pfWatch) { pippoFootOpenWatchModal(button.dataset.pfWatch); return; }
  if (button.dataset.pfMark) { pippoFootOpenMarkPicker(pippoFootDivision, pippoFootPool, button.dataset.pfMark); return; }
  if (button.dataset.pfTeam) { pippoFootOpenTeamModal(button.dataset.pfTeam); return; }
  if (button.dataset.pfDivision) { pippoFootDivision = button.dataset.pfDivision; pippoFootPool = pippoFootPools(pippoFootDivision)[0] || 'Unique'; pippoFootMatchday = 0; pippoFootTop = ''; }
  if (button.dataset.pfPool) { pippoFootPool = button.dataset.pfPool; pippoFootMatchday = 0; pippoFootTop = ''; }
  if (button.dataset.pfDay) pippoFootMatchday = Number(button.dataset.pfDay);
  if (button.dataset.pfStep) pippoFootMatchday += Number(button.dataset.pfStep);
  if (button.dataset.pfTop) pippoFootTop = button.dataset.pfTop;
  if (button.hasAttribute('data-pf-back')) pippoFootTop = '';
  if (typeof render === 'function') render();
}, true);

window.sr1Extensions?.register({
  id: 'pippofoot',
  page: 'pippofoot',
  title: 'PIPPOFOOT · FFF',
  render: pippoFootPage
});
