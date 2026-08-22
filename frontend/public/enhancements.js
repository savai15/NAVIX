// NAVIX Visual Enhancements — Shared across all pages
(function(){
  // ── Global auth guard: any 401 (except auth endpoints) => session expired, go to login ──
  const _origFetch = window.fetch ? window.fetch.bind(window) : null;
  if (_origFetch) {
    window.fetch = async (input, init) => {
      const res = await _origFetch(input, init);
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      if (res.status === 401 && !url.includes('/api/auth/')) {
        try { localStorage.removeItem('navix_token'); localStorage.removeItem('navix_user'); } catch (_) {}
        window.location.href = '/login.html';
      }
      return res;
    };
  }

  // ── Cursor glow (global; present on every app page) ──
  const glow = document.getElementById('cursor-glow');
  if (glow) {
    document.addEventListener('mousemove', e => {
      glow.style.left = e.clientX + 'px';
      glow.style.top = e.clientY + 'px';
      if (!glow.classList.contains('visible')) glow.classList.add('visible');
    }, { passive: true });
    document.addEventListener('mouseleave', () => glow.classList.remove('visible'));
  }

  // ── Staggered entrance animations ──
  const animEls = document.querySelectorAll('.glass-panel-dash, .kpi-card, [class*="anim-"]');
  animEls.forEach((el, i) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(16px)';
    el.style.transition = `opacity 0.5s ease ${i * 0.06}s, transform 0.5s ease ${i * 0.06}s`;
    requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translateY(0)'; });
  });

  // ── KPI card cursor-follow glow (delegated so dynamically-injected cards work) ──
  document.addEventListener('mousemove', e => {
    const card = e.target.closest && e.target.closest('.kpi-card');
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty('--glow-x', ((e.clientX - r.left) / r.width) * 100 + '%');
    card.style.setProperty('--glow-y', ((e.clientY - r.top) / r.height) * 100 + '%');
  }, { passive: true });

  // ── Table row glow tracking (delegated so dynamically-injected rows work) ──
  document.addEventListener('mousemove', e => {
    const row = e.target.closest && e.target.closest('.data-table tr, #vessels-body tr, #cargo-body tr, #trucks-body tr, #customs-body tr, #alerts-body tr');
    if (!row) return;
    const r = row.getBoundingClientRect();
    row.style.setProperty('--row-x', ((e.clientX - r.left) / r.width) * 100 + '%');
  }, { passive: true });

  // ── Button click ripple & sound ──
  document.querySelectorAll('.btn-primary, button[onclick], .filter-btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
      this.style.transform = 'scale(0.96)';
      setTimeout(() => { this.style.transform = ''; }, 150);
      if (window.playNavixSound) window.playNavixSound('click');
    });
  });

  // ── Synthesized Audio Feedback ──
  window._navixMuted = localStorage.getItem('navix_muted') === 'true';
  window.playNavixSound = function(type) {
    if (window._navixMuted) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'click') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
        osc.start(); osc.stop(ctx.currentTime + 0.08);
      } else if (type === 'alert') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(320, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(640, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
        osc.start(); osc.stop(ctx.currentTime + 0.15);
      }
    } catch (_) {}
  };

  // ── Settings Modal Controller ──
  window.openSettingsModal = function() {
    const modal = document.getElementById('settings-modal');
    if (modal) modal.classList.add('active');
    if (window.playNavixSound) window.playNavixSound('click');
  };

  window.closeSettingsModal = function() {
    const modal = document.getElementById('settings-modal');
    if (modal) modal.classList.remove('active');
  };

  // Live pulse for status dots
  document.querySelectorAll('.animate-pulse').forEach(dot => {
    dot.style.animation = 'none';
    dot.offsetHeight; // reflow
    dot.style.animation = '';
  });

  // Table row hover lift
  document.querySelectorAll('.data-table tr').forEach(row => {
    row.style.transition = 'background 0.2s, transform 0.15s';
    row.addEventListener('mouseenter', () => { row.style.transform = 'translateX(2px)'; });
    row.addEventListener('mouseleave', () => { row.style.transform = ''; });
  });
})();
