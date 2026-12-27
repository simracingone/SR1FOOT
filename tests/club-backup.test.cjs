const test = require('node:test');
const assert = require('node:assert/strict');
const { clubData, referencedImages, mergeClubData, validateClubData } = require('../src/club-backup.js');

const current = {
  clubs: [{ id: 'a', name: 'A', logo: 'img/club/a.png' }, { id: 'b', name: 'B', logo: 'img/club/b.png' }, { id: 'c', name: 'C' }],
  teams: [{ id: 'a1', clubId: 'a' }, { id: 'a2', clubId: 'a' }, { id: 'b1', clubId: 'b' }],
  players: [{ id: 'p1', clubId: 'a', teamIds: ['a1', 'a2'], photo: 'img/joueurs/p1.png' }, { id: 'p2', clubId: 'b', teamId: 'b1' }],
  matches: [{ id: 'm1', teamId: 'a1', homeClubId: 'a', awayClubId: 'c', events: [{ playerId: 'p1', type: 'goal' }] },
    { id: 'm2', teamId: 'a2', homeClubId: 'b', awayClubId: 'a' }, { id: 'm3', teamId: 'b1', homeClubId: 'b', awayClubId: 'a' }],
  formations: [{ id: 'f1', teamId: 'a1', matchId: 'm1' }, { id: 'f2', teamId: 'b1', matchId: 'm3' }],
  seasons: [{ id: 's1', teamId: 'a2' }, { id: 's2', teamId: 'b1' }],
  standings: [{ id: 'st1', teamId: 'a1', rows: [{ clubId: 'c' }] }, { id: 'st2', teamId: 'b1' }],
  settings: [{ mainClubId: 'b', activeTeamId: 'b1', activeSeasons: { a1: 'old', b1: 's2' }, bestTeamFormations: { 'a1:': '4-3-3', 'b1:': '4-4-2' }, headerLogo: 'img/application/header.png' }]
};

test('export du club avec toutes ses équipes, références et faits de match', () => {
  const data = clubData(current, 'a');
  assert.deepEqual(data.teams.map(item => item.id), ['a1', 'a2']);
  assert.deepEqual(data.matches.map(item => item.id), ['m1', 'm2']);
  assert.deepEqual(data.players.map(item => item.id), ['p1']);
  assert.deepEqual(data.clubs.map(item => item.id), ['a', 'b', 'c']);
  assert.equal(data.matches[0].events[0].type, 'goal');
  assert.deepEqual([...referencedImages(data)].sort(), ['img/club/a.png', 'img/club/b.png', 'img/joueurs/p1.png']);
  assert.deepEqual(data.settings[0].activeSeasons, { a1: 'old' });
});

test('remplacement du club sans effacer les autres clubs', () => {
  const data = clubData(current, 'a');
  data.matches = [data.matches[0]];
  data.clubs = data.clubs.filter(item => item.id !== 'b');
  const bundle = { clubId: 'a', data, assets: [] };
  validateClubData(bundle);
  const next = mergeClubData(current, bundle, 'replace');
  assert.deepEqual(next.matches.map(item => item.id), ['m3', 'm1']);
  assert.deepEqual(next.teams.map(item => item.id), ['b1', 'a1', 'a2']);
  assert.equal(next.settings[0].activeTeamId, 'b1');
  assert.equal(next.clubs.find(item => item.id === 'b').name, 'B');
  assert.throws(() => validateClubData({ ...bundle, data: { ...data, matches: [current.matches[2]] } }), /invalides|hors du club/);
});
