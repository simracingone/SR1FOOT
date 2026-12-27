/* Chargeur, navigation et activation des extensions locales. */
(function () {
  const registry = new Map(), loaded = new Set();
  const manager = {
    ready: null,
    manifests: [],
    renderers: Object.create(null),
    titles: Object.create(null),
    register(extension) {
      if (!extension?.id || typeof extension.render !== 'function') throw new Error('Extension invalide.');
      registry.set(extension.id, extension);
      manager.renderers[extension.page || extension.id] = extension.render;
      manager.titles[extension.page || extension.id] = extension.title || extension.name || extension.id.toUpperCase();
    },
    get(id) { return registry.get(id); }
  };

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.onload = resolve;
      script.onerror = () => reject(new Error(`Impossible de charger l’extension : ${src}`));
      document.head.appendChild(script);
    });
  }

  function mountNavigation(extension) {
    if (!extension.page?.id || !extension.page?.label) return;
    const sideNav = document.querySelector('.side-nav'), anchor = document.getElementById('extension-nav');
    if (!sideNav || sideNav.querySelector(`[data-nav-id="${CSS.escape(extension.page.id)}"]`)) return;
    const button = document.createElement('button');
    button.className = 'nav-item extension-nav-item';
    button.dataset.page = extension.page.id;
    button.dataset.navId = extension.page.id;
    button.draggable = true;
    button.innerHTML = `<span class="nav-symbol" aria-hidden="true">${extension.page.icon || '◈'}</span><span>${extension.page.label}</span>`;
    sideNav.insertBefore(button, anchor || null);
  }

  async function readSettings() {
    try { return (await window.stadium.read('settings'))[0] || {}; }
    catch (error) { console.warn('[extensions] ordre du menu indisponible', error); return {}; }
  }

  function navItems() {
    return [...document.querySelectorAll('.side-nav > .nav-item')];
  }

  async function applyNavOrder() {
    const sideNav = document.querySelector('.side-nav');
    if (!sideNav) return;
    const items = navItems();
    items.forEach(item => { item.dataset.navId ||= item.dataset.page; item.draggable = true; });
    const settings = await readSettings(), order = Array.isArray(settings.navOrder) ? settings.navOrder : [];
    const byId = new Map(items.map(item => [item.dataset.navId, item])), ordered = [...order.map(id => byId.get(id)).filter(Boolean), ...items.filter(item => !order.includes(item.dataset.navId))];
    const anchor = document.getElementById('extension-nav');
    ordered.forEach(item => sideNav.insertBefore(item, anchor || null));
  }

  async function saveNavOrder() {
    const current = await readSettings();
    const navOrder = navItems().map(item => item.dataset.navId || item.dataset.page).filter(Boolean);
    await window.stadium.write('settings', [{ ...current, navOrder }]);
  }

  function setupNavigationDnD() {
    const sideNav = document.querySelector('.side-nav');
    if (!sideNav) return;
    sideNav.addEventListener('dragstart', event => {
      const item = event.target.closest('.nav-item');
      if (!item) return;
      item.classList.add('nav-dragging');
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', item.dataset.navId || item.dataset.page);
    });
    sideNav.addEventListener('dragend', event => event.target.closest('.nav-item')?.classList.remove('nav-dragging'));
    sideNav.addEventListener('dragover', event => { if (event.target.closest('.nav-item')) event.preventDefault(); });
    sideNav.addEventListener('drop', async event => {
      event.preventDefault();
      const sourceId = event.dataTransfer.getData('text/plain'), target = event.target.closest('.nav-item');
      const source = navItems().find(item => (item.dataset.navId || item.dataset.page) === sourceId);
      if (!source || !target || source === target) return;
      const rect = target.getBoundingClientRect();
      const anchor = document.getElementById('extension-nav');
      if (event.clientY < rect.top + rect.height / 2) sideNav.insertBefore(source, target);
      else sideNav.insertBefore(source, target.nextSibling || anchor || null);
      await saveNavOrder();
    });
  }

  function managerModal() {
    let modal = document.querySelector('.extension-manager-modal');
    if (modal) { modal.remove(); return; }
    modal = document.createElement('div');
    modal.className = 'extension-manager-modal';
    modal.innerHTML = `<div class="extension-manager-dialog" role="dialog" aria-modal="true" aria-label="Gestionnaire d’extensions"><div class="extension-manager-head"><div><span class="panel-label">SR1 FOOT</span><h2>Gestionnaire d’extensions</h2><p>Active ou désactive les modules sans modifier leurs données.</p></div><button type="button" class="extension-manager-close" aria-label="Fermer">×</button></div><div class="extension-manager-list">${manager.manifests.map(extension => `<label class="extension-manager-row"><span class="extension-manager-info"><b>${extension.name}</b><small>v${extension.version} · ${extension.page?.label || 'Extension sans page'}</small></span><span class="extension-manager-toggle"><input type="checkbox" data-extension-toggle="${extension.id}" ${extension.enabled!==false?'checked':''}><i></i></span></label>`).join('') || '<p class="empty-inline">Aucune extension installée.</p>'}</div><div class="extension-manager-foot"><span>Les changements sont appliqués au prochain rechargement.</span><button type="button" class="btn-primary" data-extension-reload>Recharger SR1 Foot</button></div></div>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', event => { if (event.target === modal || event.target.closest('.extension-manager-close')) modal.remove(); });
    modal.querySelectorAll('[data-extension-toggle]').forEach(input => input.addEventListener('change', async () => {
      input.disabled = true;
      try { await window.stadium.setExtensionEnabled(input.dataset.extensionToggle, input.checked); }
      catch (error) { input.checked = !input.checked; console.error(error); }
      finally { input.disabled = false; }
    }));
    modal.querySelector('[data-extension-reload]')?.addEventListener('click', () => location.reload());
  }

  async function loadExtensions() {
    manager.manifests = await window.stadium.listExtensions();
    for (const extension of manager.manifests) {
      if (extension.enabled === false || loaded.has(extension.id)) continue;
      const base = `../extensions/${encodeURIComponent(extension.id)}/`;
      for (const css of [].concat(extension.assets?.css || [])) { const link=document.createElement('link');link.rel='stylesheet';link.href=`${base}${css}`;document.head.appendChild(link); }
      for (const script of [].concat(extension.assets?.script || [])) await loadScript(`${base}${script}`);
      mountNavigation(extension); loaded.add(extension.id);
    }
    await applyNavOrder();
    setupNavigationDnD();
    document.getElementById('manage-extensions')?.addEventListener('click', managerModal);
    return manager.manifests;
  }

  window.sr1Extensions = manager;
  manager.ready = loadExtensions().catch(error => { console.error(error); return []; });
})();
