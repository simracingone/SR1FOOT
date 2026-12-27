function studioStatsPoster(layout, { text, fit, picture, orientation = 'landscape' }) {
  const width = 1120, margin = layout === 'squad' ? 16 : 52, contentWidth = width - 2 * margin;
  const ink = '#20344e', muted = '#526681';
  const colors = {
    blue: ['#edf3ff', '#3155a8'], green: ['#e7f6ef', '#196748'],
    violet: ['#f1ebff', '#6540a6'], amber: ['#fff3d4', '#855819'],
    red: ['#fff0f2', '#a23b55'], gray: ['#edf2f7', '#4b5e76']
  };
  const isClub = layout === 'club', isSeason = layout === 'season', isSquad = layout === 'squad', totals = stats();
  const players = roster(), own = ownClub(), active = club(own);
  const matches = fixtures().filter(match => match.status === 'played')
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const record = { wins: 0, draws: 0, losses: 0, goals: 0, conceded: 0 };
  for (const match of matches.filter(matchHasScore)) {
    const [scored, conceded] = match.homeClubId === own
      ? [match.homeScore, match.awayScore] : [match.awayScore, match.homeScore];
    record[scored > conceded ? 'wins' : scored < conceded ? 'losses' : 'draws']++;
    record.goals += scored;
    record.conceded += conceded;
  }
  const goals = [...totals.values()].reduce((sum, item) => sum + item.goals, 0);
  const assists = [...totals.values()].reduce((sum, item) => sum + item.assists, 0);
  const initials = name => String(name || 'FC').slice(0, 2).toUpperCase();
  const rect = (x, y, w, h, fill, radius = 12) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${fill}"/>`;
  const caption = (x, y, value, anchor = 'start') => text(x, y, value, 15, muted, 700, anchor);
  const [svgWidth, svgHeight] = orientation === 'portrait' ? [794, 1123] : [1123, 794];
  const a4Svg = (content, contentHeight) => {
    const viewHeight = Math.max(contentHeight, width * svgHeight / svgWidth);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${svgWidth}" height="${svgHeight}" viewBox="0 0 ${width} ${viewHeight}" preserveAspectRatio="xMidYMin meet">${rect(0, 0, width, viewHeight, '#f3f6fb', 0)}${content}</svg>`;
  };
  const header = `${rect(margin, 42, contentWidth, 170, '#eef3fd', 20)}
    ${rect(margin + 22, 65, 78, 78, '#fff')}${picture(active?.logo, margin + 31, 74, 60, 60, initials(active?.name))}
    ${text(margin + 120, 97, fit(active?.name || 'Club', 46), 25, ink, 750)}
    ${caption(margin + 120, 126, fit([activeTeam()?.name, activeSeasonName()].filter(Boolean).join(' · '), 64))}
    ${text(margin + 22, 184, isSeason ? 'Résultat de la saison' : isSquad ? 'Statistiques de l’effectif' : isClub ? 'Statistiques du club' : 'Statistiques des joueurs', 42, ink, 850)}`;
  const indicators = isClub || isSeason ? [
    ['Victoires', record.wins, 'green'], ['Nuls', record.draws, 'blue'], ['Défaites', record.losses, 'red'],
    ['Buts marqués', record.goals, 'violet'], ['Buts encaissés', record.conceded, 'amber']
  ] : [['Joueurs', players.length, 'blue'], ['Buts', goals, 'green'], ['Passes décisives', assists, 'violet']];
  const gap = 10, cardWidth = (contentWidth - gap * (indicators.length - 1)) / indicators.length;
  let body = header + indicators.map(([title, value, color], index) => {
    const x = margin + index * (cardWidth + gap), [fill, foreground] = colors[color];
    return `${rect(x, 227, cardWidth, 80, fill)}${text(x + 13, 264, value, 30, foreground, 850)}
      ${text(x + 13, 289, title, 15, foreground, 680)}`;
  }).join('');

  let y = 345;
  if (isSeason) {
    const w = contentWidth, rowHeight = Math.min(68, (width * svgHeight / svgWidth - y - 116) / Math.max(1,matches.length));
    body += `${rect(margin, y, w, 80 + Math.max(matches.length, 1) * rowHeight, '#fff', 15)}
      ${text(margin + 16, y + 34, 'Résultats de la saison', 25, ink, 800)}`;
    y += 50;
    body += `${caption(margin + 15, y + 13, 'Date')}${caption(410, y + 13, 'Domicile', 'end')}
      ${caption(560, y + 13, 'Score', 'middle')}${caption(710, y + 13, 'Visiteur')}${caption(width - margin - 16, y + 13, 'Résultat', 'end')}`;
    y += 23;
    if (!matches.length) body += text(margin + 16, y + 29, 'Aucune rencontre jouée.', 17, muted);
    for (const [index, match] of matches.entries()) {
      const home = club(match.homeClubId), away = club(match.awayClubId);
      const scoreKnown = matchHasScore(match), ownHome = match.homeClubId === own;
      const difference = (match.homeScore - match.awayScore) * (ownHome ? 1 : -1);
      const result = !scoreKnown ? ['À compléter', 'gray'] : difference > 0 ? ['Victoire', 'green'] : difference < 0 ? ['Défaite', 'red'] : ['Nul', 'blue'];
      const [fill, foreground] = colors[result[1]];
      const scale = Math.min(1, rowHeight/45);
      const center = y + rowHeight/2;
      const fontSize = 17*scale;
      const logo = 26*scale;
      body += `${rect(margin + 7, y, w - 14, rowHeight - 2, index % 2 ? '#fff' : '#f7f9fd', 7)}
        ${text(margin + 15, center + fontSize*.33, match.date ? date(match.date) : '—', 15*scale, muted, 650)}
        ${text(410, center + fontSize*.33, fit(home?.name || 'Club', 24), fontSize, ink, 720, 'end')}
        ${picture(home?.logo, 422, center-logo/2, logo, logo, initials(home?.name))}
        ${rect(507, center-15*scale, 106, 30*scale, '#edf3fc', 9)}
        ${text(560, center+6*scale, scoreKnown ? `${match.homeScore} – ${match.awayScore}` : '—', 19*scale, ink, 850, 'middle')}
        ${picture(away?.logo, 672, center-logo/2, logo, logo, initials(away?.name))}
        ${text(710, center + fontSize*.33, fit(away?.name || 'Club', 21), fontSize, ink, 720)}
        ${rect(width - margin - 113, center-logo/2, 105, logo, fill, 13)}
        ${text(width - margin - 60, center+4*scale, result[0], 13*scale, foreground, 750, 'middle')}`;
      y += rowHeight;
    }
    if (!matches.length) y += rowHeight;

    return a4Svg(body, Math.max(640, y + 42));
  }
  if (isClub) {
    const scoredMatches = matches.filter(matchHasScore);
    const points = record.wins * 3 + record.draws;
    const difference = record.goals - record.conceded;
    const winRate = scoredMatches.length ? Math.round(record.wins / scoredMatches.length * 100) : 0;
    const goalsPerMatch = scoredMatches.length ? (record.goals / scoredMatches.length).toFixed(1) : '0.0';
    const concededPerMatch = scoredMatches.length ? (record.conceded / scoredMatches.length).toFixed(1) : '0.0';
    const maxResult = Math.max(record.wins, record.draws, record.losses, 1);
    const maxGoals = Math.max(record.goals, record.conceded, 1);
    const resultBars = [['Victoires', record.wins, 'green'], ['Nuls', record.draws, 'blue'], ['Défaites', record.losses, 'red']];
    const resultFor = match => {
      const ownHome = match.homeClubId === own;
      const difference = (match.homeScore - match.awayScore) * (ownHome ? 1 : -1);
      return difference > 0 ? ['V', 'Victoire', 'green'] : difference < 0 ? ['D', 'Défaite', 'red'] : ['N', 'Nul', 'blue'];
    };
    body += `${rect(margin, 345, contentWidth, 260, '#fff', 18)}
      ${text(margin + 22, 385, 'Bilan du club', 25, ink, 850)}
      ${caption(margin + 22, 413, 'Les chiffres clés de la saison active')}
      ${rect(margin + 22, 442, 148, 112, '#f1f5ff', 14)}${text(margin + 38, 478, scoredMatches.length, 32, '#3f5fc6', 850)}${text(margin + 38, 520, 'Matchs joués', 14, '#526681', 700)}
      ${rect(margin + 184, 442, 148, 112, '#edf9f2', 14)}${text(margin + 200, 478, points, 32, '#198457', 850)}${text(margin + 200, 520, 'Points', 14, '#526681', 700)}
      ${rect(margin + 346, 442, 148, 112, difference >= 0 ? '#fff5df' : '#fff0f2', 14)}${text(margin + 362, 478, difference > 0 ? `+${difference}` : difference, 32, difference >= 0 ? '#9a6818' : '#b43e55', 850)}${text(margin + 362, 520, 'Différence de buts', 14, '#526681', 700)}
      ${text(margin + 548, 413, 'Répartition des résultats', 18, ink, 800)}
      ${resultBars.map(([title, value, color], index) => { const yBar = 448 + index * 42, [fill, foreground] = colors[color], barWidth = Math.max(value ? 8 : 0, 250 * value / maxResult); return `${text(margin + 548, yBar + 17, title, 14, muted, 700)}${rect(margin + 650, yBar, 250, 22, '#edf1f6', 11)}${rect(margin + 650, yBar, barWidth, 22, foreground, 11)}${text(margin + 920, yBar + 17, value, 15, foreground, 850, 'end')}`; }).join('')}`;
    body += `${rect(margin, 625, contentWidth, 220, '#fff', 18)}
      ${text(margin + 22, 665, 'Équilibre des buts', 24, ink, 850)}${caption(margin + 22, 691, 'Production offensive et solidité défensive')}
      ${text(margin + 22, 735, 'Buts marqués', 15, muted, 700)}${rect(margin + 155, 719, 440, 26, '#edf1f6', 13)}${rect(margin + 155, 719, 440 * record.goals / maxGoals, 26, '#6540a6', 13)}${text(margin + 620, 739, record.goals, 18, '#6540a6', 850)}
      ${text(margin + 22, 790, 'Buts encaissés', 15, muted, 700)}${rect(margin + 155, 774, 440, 26, '#edf1f6', 13)}${rect(margin + 155, 774, 440 * record.conceded / maxGoals, 26, '#855819', 13)}${text(margin + 620, 794, record.conceded, 18, '#855819', 850)}
      ${rect(margin + 715, 710, 245, 104, '#f7f9fd', 14)}${text(margin + 735, 742, 'Moyenne / match', 13, muted, 700)}${text(margin + 735, 774, `${goalsPerMatch}  ·  ${concededPerMatch}`, 25, ink, 850)}${text(margin + 735, 797, 'marqués  ·  encaissés', 12, muted, 650)}`;
    const recent = scoredMatches.slice(0, 5);
    body += `${rect(margin, 865, contentWidth, 230, '#fff', 18)}${text(margin + 22, 905, 'Forme récente', 24, ink, 850)}${caption(margin + 22, 931, 'Les cinq dernières rencontres enregistrées')}`;
    if (!recent.length) body += text(margin + 22, 1000, 'Aucune rencontre jouée avec un score renseigné.', 16, muted);
    recent.forEach((match, index) => {
      const [letter, title, color] = resultFor(match), foreground = colors[color][1], x = margin + 22 + index * 194;
      const opponent = club(match.homeClubId === own ? match.awayClubId : match.homeClubId);
      body += `${rect(x, 958, 166, 100, colors[color][0], 14)}<circle cx="${x + 29}" cy="991" r="18" fill="${foreground}"/>${text(x + 29, 997, letter, 15, '#fff', 900, 'middle')}${text(x + 58, 985, title, 13, foreground, 800)}${text(x + 58, 1007, fit(opponent?.name || 'Adversaire', 16), 12, ink, 700)}${text(x + 20, 1040, `${match.homeScore} – ${match.awayScore}`, 16, ink, 850)}${text(x + 146, 1040, match.date ? date(match.date) : '—', 11, muted, 650, 'end')}`;
    });
    body += `${rect(margin, 1115, contentWidth, 190, '#17263d', 18)}${text(margin + 22, 1155, 'Repères de la saison', 24, '#fff', 850)}${text(margin + 22, 1190, 'Taux de victoire', 13, '#aebdd0', 700)}${text(margin + 22, 1232, `${winRate} %`, 30, '#fff', 850)}${text(margin + 270, 1190, 'Buts par match', 13, '#aebdd0', 700)}${text(margin + 270, 1232, goalsPerMatch, 30, '#fff', 850)}${text(margin + 518, 1190, 'Buts encaissés', 13, '#aebdd0', 700)}${text(margin + 518, 1232, concededPerMatch, 30, '#fff', 850)}${text(margin + 766, 1190, 'Bilan', 13, '#aebdd0', 700)}${text(margin + 766, 1232, `${record.wins}V · ${record.draws}N · ${record.losses}D`, 21, '#fff', 850)}${text(margin + 22, 1275, 'Statistiques collectives uniquement · les joueurs sont présentés dans le modèle « Statistiques de l’effectif ».', 12, '#c7d4e4', 600)}`;
    return a4Svg(body, 1345);
  }
  const groups = [
    ['Gardien', 'Gardiens', 'green'], ['Défenseur', 'Défenseurs', 'blue'], ['Milieu', 'Milieux', 'violet'],
    ['Attaquant', 'Attaquants', 'red'], ['À définir', 'Postes à préciser', 'gray']
  ];
  const wide = orientation === 'landscape';
  const w = wide ? 1600 : 1120, h = w * (wide ? 210/297 : 297/210);
  const title = isSquad ? 'Statistiques de l’effectif' : 'Statistiques des joueurs';
  const subtitle = [active?.name, activeTeam()?.name, activeSeasonName()].filter(Boolean).join(' · ');
  body = rect(16, 16, w-32, 112, '#17263d', 16)
    + rect(32, 32, 80, 80, '#fff') + picture(active?.logo, 39, 39, 66, 66, initials(active?.name))
    + text(132, 62, title, 34, '#fff', 800)
    + text(132, 97, fit(subtitle, wide ? 78 : 44), 18, '#d4e3fa', 600)
    + indicators.map(([name, value], i) => {
      const x = w - 406 + i * 144;
      return text(x, 68, value, 34, '#fff', 800, 'middle') + text(x, 96, name, 16, '#bcd5ff', 650, 'middle');
    }).join('');

  const ordered = groups.flatMap(([category, title, color]) => players
    .filter(p => playerCategory(p) === category)
    .sort((a,b) => totals.get(b.id).goals - totals.get(a.id).goals ||
      totals.get(b.id).assists - totals.get(a.id).assists || label(a).localeCompare(label(b),'fr'))
    .map(player => ({player,title,color})));
  if (!ordered.length) body += text(36, 200, 'Aucun joueur enregistré.', 24, muted);
  const split = wide && ordered.length > 1;
  const half = Math.ceil(ordered.length / 2);
  const tables = split ? [ordered.slice(0,half), ordered.slice(half)] : [ordered];
  const tw = split ? (w-48)/2 : w-32;
  const headings = ['Matchs','Buts','Passes','Jaunes','Rouges','Blancs'];
  const shades = ['blue','green','violet','amber','red','gray'];
  const centers = headings.map((_,i) => tw * (.49 + i * .092));
  tables.forEach((rows, column) => {
    if (!rows.length) return;
    const sections = new Set(rows.map(row => row.title)).size;
    const rowHeight = Math.min(84, (h-160-sections*44)/rows.length);
    const size = Math.min(split ? 19 : 24, rowHeight*.58);
    const photoSize = Math.min(62, rowHeight*.88);
    let top = 144;
    body += `<g transform="translate(${16+column*(tw+16)} 0)">`;
    rows.forEach(({player,title,color}, index) => {
      const [fill, foreground] = colors[color];
      if (title !== rows[index-1]?.title) {
        body += rect(0, top, tw, 41, fill, 8)
          + text(12, top+28, title, split?19:23, foreground, 800)
          + text(tw*.395, top+27, 'Poste', split?16:19, foreground, 700, 'middle')
          + headings.map((name,i) => text(centers[i],top+27,name,split?16:19,colors[shades[i]][1],750,'middle')).join('');
        top += 44;
      }
      const s = totals.get(player.id), mid = top + rowHeight/2, baseline = mid + size*.34;
      const numbers = [s.matchesPlayed,s.goals,s.assists,s.yellowCards,s.redCards,s.whiteCards];
      const nameWidth = tw*.35 - photoSize - 25;
      body += rect(0,top,tw,rowHeight,index%2?'#f8faff':'#fff',0)
        + picture(player.photo,10,mid-photoSize/2,photoSize,photoSize,initials(label(player)),'xMidYMin')
        + text(20+photoSize,baseline,fit(label(player),Math.floor(nameWidth/(size*.68))),size,ink,700)
        + text(tw*.395,baseline,primaryPosition(player)||'—',size*.9,foreground,800,'middle')
        + numbers.map((value,i) => rect(centers[i]-tw*.035,mid-size*.7,tw*.07,size*1.4,colors[shades[i]][0],8)
          + text(centers[i],baseline,value??0,size,colors[shades[i]][1],800,'middle')).join('');
      top += rowHeight;
    });
    body += '</g>';
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${wide?2376:1680}" height="${wide?1680:2376}" viewBox="0 0 ${w} ${h}">${rect(0,0,w,h,'#f3f6fb',0)}${body}</svg>`;
}
