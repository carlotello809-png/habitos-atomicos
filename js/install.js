/* ==========================================================================
   Hábitos Atómicos — instalar como app (pantalla de inicio)
   - Android / Chrome / Edge: usa el diálogo nativo de instalación.
   - iPhone / iPad: muestra los pasos de Safari (Compartir → Agregar a inicio),
     porque iOS no permite instalar con un botón.
   ========================================================================== */
(function () {
  'use strict';

  const HA = window.HA;
  const U = HA.util;
  const ui = HA.ui;

  const DISMISS_KEY = 'habitos-atomicos:instalar-despues';
  const DISMISS_DAYS = 4;
  let deferred = null;

  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const iosBrowser = !isIOS ? null : /CriOS/.test(ua) ? 'Chrome' : /FxiOS/.test(ua) ? 'Firefox' : /EdgiOS/.test(ua) ? 'Edge' : 'Safari';
  const isMacSafari = !isIOS && /Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg|Firefox/.test(ua);
  const isFirefoxDesktop = !isIOS && !isAndroid && /Firefox/.test(ua);

  const standalone = () =>
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    navigator.standalone === true;

  /* ---------- estado ---------- */
  function sync() {
    const on = standalone();
    document.documentElement.classList.toggle('is-standalone', on);
    document.querySelectorAll('[data-install-open]').forEach((el) => { el.hidden = on; });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    sync();
  });

  window.addEventListener('appinstalled', () => {
    deferred = null;
    hideBanner();
    remember();
    sync();
    if (HA.sound) HA.sound.goal();
    ui.toast({ title: 'App instalada', message: 'Ábrela desde tu pantalla de inicio.', icon: 'device-mobile' });
  });

  window.matchMedia('(display-mode: standalone)').addEventListener('change', sync);

  function remember() {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) { /* nada */ }
  }
  function dismissedRecently() {
    try {
      const t = Number(localStorage.getItem(DISMISS_KEY) || 0);
      return Date.now() - t < DISMISS_DAYS * 86400000;
    } catch (e) {
      return false;
    }
  }

  /* ---------- pasos según el dispositivo ---------- */
  function steps() {
    if (isIOS) {
      const where = iosBrowser === 'Safari'
        ? 'En la barra de Safari. Si solo ves <b>⋯</b>, tócalo primero y luego <b>Compartir</b>.'
        : `Junto a la barra de direcciones de ${iosBrowser}, arriba a la derecha.`;
      return {
        title: 'Agrégala a tu iPhone',
        note: iosBrowser === 'Safari' ? '' : `También puedes abrir el enlace en Safari y hacerlo desde ahí.`,
        list: [
          { icon: 'export', title: 'Toca Compartir', text: where },
          { icon: 'plus-square', title: 'Agregar a pantalla de inicio', text: 'Desliza la lista hacia abajo si no aparece a la primera.' },
          { icon: 'check-circle', title: 'Toca Agregar', text: 'Deja activado <b>Abrir como app web</b>. ¡Listo!' },
        ],
      };
    }
    if (isAndroid) {
      return {
        title: 'Instálala en tu teléfono',
        note: '',
        list: [
          { icon: 'dots-three-vertical', title: 'Abre el menú ⋮', text: 'Arriba a la derecha de Chrome.' },
          { icon: 'download-simple', title: 'Instalar app', text: 'O <b>Agregar a pantalla principal</b>, según tu versión.' },
          { icon: 'check-circle', title: 'Confirma con Instalar', text: 'Aparecerá en tu pantalla de inicio y en tus apps.' },
        ],
      };
    }
    if (isMacSafari) {
      return {
        title: 'Agrégala a tu Mac',
        note: '',
        list: [
          { icon: 'export', title: 'Menú Archivo', text: 'O el botón Compartir de Safari.' },
          { icon: 'app-window', title: 'Añadir al Dock', text: 'Se abrirá en su propia ventana, como una app.' },
          { icon: 'check-circle', title: 'Confirma con Añadir', text: '' },
        ],
      };
    }
    if (isFirefoxDesktop) {
      return {
        title: 'Instálala como app',
        note: 'Firefox en computadora no instala apps web.',
        list: [
          { icon: 'browser', title: 'Abre el enlace en Chrome o Edge', text: 'También funciona en Safari de Mac.' },
          { icon: 'download-simple', title: 'Toca el ícono de instalar', text: 'Está en la barra de direcciones.' },
          { icon: 'check-circle', title: 'Confirma con Instalar', text: '' },
        ],
      };
    }
    return {
      title: 'Instálala como app',
      note: '',
      list: [
        { icon: 'download-simple', title: 'Ícono de instalar', text: 'En la barra de direcciones (o menú ⋮ → <b>Instalar Hábitos Atómicos</b>).' },
        { icon: 'check-circle', title: 'Confirma con Instalar', text: 'Se abrirá en su propia ventana y quedará con tus apps.' },
      ],
    };
  }

  function homeScreenArt() {
    const others = ['#ff9500', '#34c759', '#007aff', '#ff2d55', '#5856d6', '#30b0c7', '#ffcc00', '#8e8e93', '#ff3b30', '#af52de', '#00c7be'];
    const tiles = others.map((c, i) => `<span class="hs-app" style="--c:${c};--i:${i}"></span>`).join('');
    return `
      <div class="hs" aria-hidden="true">
        <div class="hs-phone">
          <div class="hs-grid">
            ${tiles}
            <span class="hs-me"><img src="assets/icon-180.png" alt=""><small>Hábitos</small></span>
          </div>
        </div>
      </div>`;
  }

  /* ---------- abrir: diálogo nativo o pasos ---------- */
  async function open() {
    hideBanner();
    if (standalone()) {
      ui.toast({ title: 'Ya la estás usando como app', icon: 'check-circle' });
      return;
    }
    if (deferred) {
      const ev = deferred;
      deferred = null;
      try {
        ev.prompt();
        const choice = await ev.userChoice;
        if (choice && choice.outcome === 'dismissed') remember();
      } catch (e) { /* el navegador lo canceló */ }
      return;
    }
    const s = steps();
    const html = `
      <div class="dlg-panel install-panel">
        <header class="dlg-head">
          <img class="install-icon" src="assets/icon-180.png" alt="">
          <div class="dlg-titles">
            <p class="eyebrow">App en tu pantalla de inicio</p>
            <h2 id="modalTitle">${U.esc(s.title)}</h2>
          </div>
          <button type="button" class="icon-btn" data-close aria-label="Cerrar">${ui.icon('x', 'bold')}</button>
        </header>
        <div class="dlg-body">
          ${homeScreenArt()}
          <p class="install-lede">Ábrela a pantalla completa, con su propio ícono y sin buscar el enlace. Funciona aunque no tengas internet.</p>
          ${s.note ? `<p class="install-note">${ui.icon('info')} ${U.esc(s.note)}</p>` : ''}
          <ol class="install-steps">
            ${s.list.map((st, i) => `
              <li style="--i:${i}">
                <span class="install-num">${i + 1}</span>
                <span class="install-step-icon">${ui.icon(st.icon, 'bold')}</span>
                <span class="install-step-text"><b>${U.esc(st.title)}</b>${st.text ? `<small>${st.text}</small>` : ''}</span>
              </li>`).join('')}
          </ol>
        </div>
        <footer class="dlg-foot">
          <span class="spacer"></span>
          <button type="button" class="btn btn-primary" data-close><span>Entendido</span><span class="btn-orb">${ui.icon('check', 'bold')}</span></button>
        </footer>
      </div>`;
    const dlg = document.getElementById('modal');
    dlg._dismiss = () => { remember(); ui.dialog.close(dlg); };
    ui.dialog.open(dlg, html);
    if (HA.sound) HA.sound.open();
  }

  /* ---------- aviso que aparece solo una vez cada pocos días ---------- */
  let banner = null;
  function showBanner() {
    if (banner || standalone() || dismissedRecently()) return;
    if (!(deferred || isIOS || isAndroid)) return;
    banner = document.createElement('div');
    banner.className = 'install-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', 'Instalar Hábitos Atómicos');
    banner.innerHTML = `
      <img class="ib-icon" src="assets/icon-180.png" alt="">
      <div class="ib-text"><strong>Instala la app</strong><span>Tenla en tu pantalla de inicio, sin abrir el enlace.</span></div>
      <button type="button" class="btn btn-primary btn-sm" data-ib="open">Instalar</button>
      <button type="button" class="icon-btn xs" data-ib="close" aria-label="Ahora no">${ui.icon('x', 'bold')}</button>`;
    document.body.appendChild(banner);
    requestAnimationFrame(() => requestAnimationFrame(() => banner && banner.classList.add('is-in')));
    banner.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ib]');
      if (!b) return;
      if (b.dataset.ib === 'open') open();
      else {
        remember();
        hideBanner();
        if (HA.sound) HA.sound.close();
      }
    });
  }
  function hideBanner() {
    if (!banner) return;
    const el = banner;
    banner = null;
    el.classList.remove('is-in');
    el.classList.add('is-out');
    setTimeout(() => el.remove(), 400);
  }

  /** Se llama al entrar a la app: espera un momento y ofrece instalarla. */
  function maybePrompt() {
    if (standalone()) return;
    setTimeout(showBanner, 3500);
  }

  // Cualquier elemento con data-install-open abre la instalación
  document.addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('[data-install-open]')) open();
  });

  document.addEventListener('DOMContentLoaded', sync);
  sync();

  HA.install = { open, maybePrompt, standalone, sync, get canPrompt() { return !!deferred; } };
})();
