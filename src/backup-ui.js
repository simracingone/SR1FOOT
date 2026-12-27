/* Sauvegardes locales déclenchées uniquement par l’utilisateur. */
const backupState = {
  info: null,
  saving: false,
  clubSaving: false,
  historyOpen: false,
  deleting: '',
  lastManualBackup: localStorage.getItem('sr1-foot-last-manual-backup') || ''
};

function backupStorageSize(value) {
  if (value === null || value === undefined) return 'espace non disponible';
  const units = ['octets', 'Ko', 'Mo', 'Go', 'To'];
  let size = Number(value), unit = 0;
  while (size >= 1024 && unit < units.length - 1) { size /= 1024; unit++; }
  return `${size.toLocaleString('fr-FR', { maximumFractionDigits: unit > 2 ? 1 : 0 })} ${units[unit]}`;
}

function backupLastDate() {
  if (!backupState.lastManualBackup) return 'Aucune sauvegarde créée depuis cette installation';
  return `Dernière sauvegarde : ${new Date(backupState.lastManualBackup).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}`;
}

function backupHistoryTable() {
  const backups = backupState.info?.backups || [];
  if (!backups.length) return `<div class="backup-history empty"><span>▣</span><div><b>Aucune sauvegarde</b><small>La première copie apparaîtra ici après ton clic.</small></div></div>`;
  const total = backups.reduce((sum, item) => sum + Number(item.sizeBytes || 0), 0);
  const cleanupSuggested = backups.length >= 8 || total >= 2 * 1024 * 1024 * 1024;
  return `<div class="backup-history">
    <header><div><small>HISTORIQUE LOCAL</small><b>${backups.length} sauvegarde${backups.length > 1 ? 's' : ''}</b></div><span>${backupStorageSize(total)} utilisés</span></header>
    ${cleanupSuggested ? '<div class="backup-cleanup-hint"><span>⚠</span><p><b>Nettoyage conseillé</b>Conserve les copies importantes et supprime les anciennes avec la corbeille.</p></div>' : ''}
    <div class="backup-history-table" role="table" aria-label="Sauvegardes enregistrées">
      <div class="backup-history-row heading" role="row"><span>FICHIER</span><span>DATE</span><span>TAILLE</span><span></span></div>
      ${backups.map(item => `<div class="backup-history-row" role="row">
        <span class="backup-file-name" title="${esc(item.name)}">▣ ${esc(item.name)}</span>
        <span>${new Date(item.modifiedAt).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span>
        <span>${backupStorageSize(item.sizeBytes)}</span>
        <button type="button" data-delete-backup="${esc(item.name)}" title="Supprimer cette ancienne sauvegarde" ${backupState.deleting === item.name ? 'disabled' : ''}>${backupState.deleting === item.name ? '…' : '🗑'}</button>
      </div>`).join('')}
    </div>
  </div>`;
}

function mobilePreparationPanel() {
  return `<section class="panel backup-manager-card mobile-preparation-card">
    <header class="backup-card-head"><span class="backup-card-icon">📱</span><div><small>PRÉPARER LE TÉLÉPHONE</small><h2>Synchronisation de préparation</h2></div></header>
    <p class="backup-summary">Exporte les équipes, les joueurs, les clubs, les photos et les logos dans un paquet à transférer sur le téléphone. La PWA pourra ensuite fonctionner hors connexion pendant le match.</p>
    <div class="backup-content-list"><span><i>✓</i> Toutes les équipes</span><span><i>✓</i> Tous les joueurs</span><span><i>✓</i> Photos et logos</span></div>
    <div class="backup-actions"><button class="btn-primary" type="button" data-mobile-preparation ${backupState.mobileExporting ? 'disabled' : ''}>${backupState.mobileExporting ? 'PRÉPARATION EN COURS…' : '⇄ EXPORTER POUR LE TÉLÉPHONE'}</button></div>
  </section>`;
}

function backupPanel() {
  const free = backupState.info?.freeBytes;
  const lowSpace = free !== null && free !== undefined && free < 500 * 1024 * 1024;
  const backupCount = backupState.info?.backups?.length || 0;
  return `<div class="settings-backup-head">
      <div><span>DONNÉES LOCALES</span><h2 id="settings-data-title">Sauvegarder et restaurer</h2><p>Choisis une copie complète ou l’export d’un seul club.</p></div>
      <span class="backup-local-badge">100 % LOCAL</span>
    </div>
    <div class="settings-backup-grid">
    <section class="panel backup-manager-card">
      <header class="backup-card-head"><span class="backup-card-icon">🛡</span><div><small>TOUTES LES DONNÉES</small><h2>Sauvegarde complète</h2></div></header>
      <p class="backup-summary">Tous les clubs, équipes, joueurs, matchs, saisons et images dans un seul fichier.</p>
      <div class="backup-destination ${lowSpace ? 'low-space' : ''}">
        <span class="backup-folder-icon">▣</span>
        <div><small>DOSSIER DE SAUVEGARDE</small><b>${esc(backupState.info?.directory || 'sauvegarde\\manuelles')}</b><em>${esc(backupLastDate())}</em></div>
        <strong>${lowSpace ? '⚠ ' : ''}${backupStorageSize(free)} libres</strong>
      </div>
      <div class="backup-actions">
        <button class="btn-primary" type="button" data-backup-now ${backupState.saving ? 'disabled' : ''}>${backupState.saving ? 'CRÉATION EN COURS…' : '⬇ SAUVEGARDER TOUT'}</button>
      </div>
    </section>
    <section class="panel backup-manager-card">
      <header class="backup-card-head"><span class="backup-card-icon">♜</span><div><small>UN SEUL CLUB</small><h2>Sauvegarde par club</h2></div></header>
      <p class="backup-summary">Toutes ses équipes, joueurs, matchs, faits de match, saisons, compositions et images associées.</p>
      <div class="backup-club-controls"><label for="backup-club-select">Club à sauvegarder<select id="backup-club-select" ${backupState.clubSaving ? 'disabled' : ''}>${managedClubs().map(item => `<option value="${esc(item.id)}" ${item.id === ownClub() ? 'selected' : ''}>${esc(item.name)} · ${teamsForClub(item.id).length} équipe(s)</option>`).join('')}</select></label><button class="btn-primary" type="button" data-backup-club ${backupState.clubSaving || !managedClubs().length ? 'disabled' : ''}>${backupState.clubSaving ? 'CRÉATION EN COURS…' : '⬇ EXPORTER CE CLUB'}</button></div>
    </section>
    </div>
    <section class="panel panel-pad settings-restore">
      <div><small>IMPORTER UN FICHIER</small><h3>Restaurer une sauvegarde</h3><p>Fusionne les données ou remplace celles du fichier choisi. Pour un export par club, seul ce club est concerné.</p></div>
      <button class="btn-secondary" type="button" data-import>↥ CHOISIR UN FICHIER</button>
    </section>
    <details class="settings-backup-history" ${backupState.historyOpen ? 'open' : ''}><summary>Historique local · ${backupCount} sauvegarde${backupCount > 1 ? 's' : ''}</summary>${backupHistoryTable()}</details>
    ${mobilePreparationPanel()}`;
}

window.stadium.backupInfo().then(info => {
  backupState.info = info;
  if (!backupState.lastManualBackup && info.backups?.[0]?.modifiedAt) {
    backupState.lastManualBackup = info.backups[0].modifiedAt;
    localStorage.setItem('sr1-foot-last-manual-backup', backupState.lastManualBackup);
  }
  if (page === 'settings') render();
}).catch(() => {});

function suggestRegularBackup() {
  const now = Date.now(), firstSeenKey = 'sr1-foot-backup-reminder-start', reminderKey = 'sr1-foot-backup-reminder-last';
  const reference = Number(new Date(backupState.lastManualBackup || localStorage.getItem(firstSeenKey) || 0));
  if (!reference) { localStorage.setItem(firstSeenKey, new Date(now).toISOString()); return; }
  const lastReminder = Number(new Date(localStorage.getItem(reminderKey) || 0));
  if (now - reference >= 7 * 86400000 && now - lastReminder >= 86400000) {
    localStorage.setItem(reminderKey, new Date(now).toISOString());
    SR1Notifications.add({ type: 'warning', title: 'Sauvegarde conseillée', message: 'Plus de sept jours se sont écoulés. Clique pour créer une copie complète de tes données.', page: 'settings' });
  }
}
window.addEventListener('DOMContentLoaded', suggestRegularBackup);
content.addEventListener('toggle', event => {
  if (event.target.matches?.('.settings-backup-history')) backupState.historyOpen = event.target.open;
}, true);

content.addEventListener('click', async event => {
  const importButton = event.target.closest('[data-import]');
  if (importButton) {
    event.stopImmediatePropagation();
    try {
      const result = await window.stadium.selectBackup();
      if (result.canceled) return;
      transferToken = result.token;
      const counts = result.counts;
      const summary = result.scope === 'club'
        ? `<p><b>${esc(result.clubName)}</b> · ${counts.teams} équipes · ${counts.players} joueurs · ${counts.matches} matchs · ${counts.formations} compositions · ${counts.standings} classements · ${result.images} images.</p><p>Fusionner met à jour les fiches du club. Remplacer retire les données locales de ce club avant import, sans toucher aux autres clubs.</p>`
        : `<p>Sauvegarde complète · ${counts.clubs} clubs · ${counts.teams} équipes · ${counts.matches} matchs.</p><p>Fusionner ajoute ou met à jour les fiches. Remplacer utilise entièrement le fichier importé.</p>`;
      modal('Importer une sauvegarde', `${summary}<button class="btn-secondary" data-import-mode="merge">FUSIONNER</button> <button class="btn-primary" data-import-mode="replace">REMPLACER</button>`);
    } catch (error) { message(error.message); }
    return;
  }
  const button = event.target.closest('[data-backup-now],[data-backup-club],[data-delete-backup],[data-mobile-preparation]');
  if (!button) return;
  event.stopImmediatePropagation();

  if (button.hasAttribute('data-delete-backup')) {
    const name = button.dataset.deleteBackup;
    if (!confirm(`Supprimer définitivement cette ancienne sauvegarde ?\n\n${name}`)) return;
    backupState.deleting = name;
    render();
    try {
      const result = await window.stadium.deleteBackup(name);
      backupState.info = { ...backupState.info, freeBytes: result.freeBytes, backups: result.backups };
      backupState.lastManualBackup = result.backups[0]?.modifiedAt || '';
      if (backupState.lastManualBackup) localStorage.setItem('sr1-foot-last-manual-backup', backupState.lastManualBackup);
      else localStorage.removeItem('sr1-foot-last-manual-backup');
      SR1Notifications.add({ type: 'info', title: 'Ancienne sauvegarde supprimée', message: `${name} a été retiré du dossier de sauvegarde.`, page: 'settings' });
    } catch (error) {
      SR1Notifications.add({ type: 'error', title: 'Suppression impossible', message: error.message, page: 'settings' });
      message(error.message);
    } finally {
      backupState.deleting = '';
      render();
    }
    return;
  }

  if (button.hasAttribute('data-mobile-preparation')) {
    backupState.mobileExporting = true;
    render();
    try {
      const result = await window.stadium.exportMobilePreparation();
      if (!result.canceled) message(`Préparation mobile créée : ${result.teams} équipes, ${result.players} joueurs.`);
    } catch (error) {
      SR1Notifications.add({ type: 'error', title: 'Préparation mobile impossible', message: error.message, page: 'settings' });
      message(error.message);
    } finally {
      backupState.mobileExporting = false;
      render();
    }
    return;
  }

  if (button.hasAttribute('data-backup-club')) {
    const clubId = content.querySelector('#backup-club-select')?.value;
    backupState.clubSaving = true;
    render();
    try {
      const result = await window.stadium.exportClubBackup(clubId);
      backupState.info = await window.stadium.backupInfo();
      backupState.lastManualBackup = new Date().toISOString();
      localStorage.setItem('sr1-foot-last-manual-backup', backupState.lastManualBackup);
      message(`Club sauvegardé : ${result.counts.teams} équipes, ${result.counts.matches} matchs.`);
    } catch (error) {
      SR1Notifications.add({ type: 'error', title: 'Sauvegarde du club impossible', message: error.message, page: 'settings' });
      message(error.message);
    } finally {
      backupState.clubSaving = false;
      render();
    }
    return;
  }

  backupState.saving = true;
  render();
  try {
    const result = await window.stadium.exportBackup();
    if (!result.canceled) {
      backupState.lastManualBackup = new Date().toISOString();
      localStorage.setItem('sr1-foot-last-manual-backup', backupState.lastManualBackup);
      backupState.info = await window.stadium.backupInfo();
      message(result.lowSpace ? 'Sauvegarde créée. Attention : espace restant faible.' : 'Sauvegarde complète créée avec succès.');
    }
  } catch (error) {
    SR1Notifications.add({ type: 'error', title: 'Sauvegarde impossible', message: error.message, page: 'settings' });
    message(error.message);
  } finally {
    backupState.saving = false;
    render();
  }
}, true);
