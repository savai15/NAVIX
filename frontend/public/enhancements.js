// NAVIX Visual Enhancements — Shared across all pages
(function(){
  // ── Staggered entrance animations ──
  const animEls = document.querySelectorAll('.glass-panel-dash, .kpi-card, [class*="anim-"]');
  animEls.forEach((el, i) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(16px)';
    el.style.transition = `opacity 0.5s ease ${i * 0.06}s, transform 0.5s ease ${i * 0.06}s`;
    requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translateY(0)'; });
  });

  // ── KPI card hover ripple ──
  document.querySelectorAll('.kpi-card').forEach(card => {
    card.addEventListener('mouseenter', e => {
      card.style.transition = 'border-color 0.3s, box-shadow 0.3s, transform 0.2s';
    });
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 100;
      const y = ((e.clientY - r.top) / r.height) * 100;
      card.style.setProperty('--glow-x', x + '%');
      card.style.setProperty('--glow-y', y + '%');
    });
  });

  // ── Table row glow tracking ──
  document.querySelectorAll('.data-table tbody, #vessels-body, #cargo-body, #trucks-body, #customs-body').forEach(tbody => {
    tbody.addEventListener('mousemove', e => {
      const row = e.target.closest('tr');
      if (!row) return;
      const r = row.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * 100;
      row.style.setProperty('--row-x', x + '%');
    });
  });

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
