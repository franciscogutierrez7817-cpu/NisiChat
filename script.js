document.addEventListener('DOMContentLoaded', () => {

  /* ============================================================
     Sistema de pestañas con indicador animado
     ============================================================ */
  const tabBtns = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');
  const indicator = document.querySelector('.tab-indicator');

  function moveIndicator(btn) {
    if (!indicator) return;
    indicator.style.left  = btn.offsetLeft + 'px';
    indicator.style.width = btn.offsetWidth + 'px';
  }

  // Posiciona el indicador en el tab activo al cargar
  const activeBtn = document.querySelector('.tab-btn.active');
  if (activeBtn) moveIndicator(activeBtn);

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;

      tabBtns.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));

      btn.classList.add('active');
      const targetEl = document.getElementById(target);
      if (targetEl) targetEl.classList.add('active');

      moveIndicator(btn);
    });
  });

  // Recalcula si la ventana cambia de tamaño
  window.addEventListener('resize', () => {
    const current = document.querySelector('.tab-btn.active');
    if (current) moveIndicator(current);
  });

});
