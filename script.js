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

  window.addEventListener('resize', () => {
    const current = document.querySelector('.tab-btn.active');
    if (current) moveIndicator(current);
  });

  /* ============================================================
     Lightbox
     ============================================================ */
  let lightboxOverlay = null;

  function openLightbox(type, url) {
    // Eliminar lightbox previo si existe
    closeLightbox();

    lightboxOverlay = document.createElement('div');
    lightboxOverlay.className = 'lightbox-overlay';

    const content = document.createElement('div');
    content.className = 'lightbox-content';
    // Detener propagación para no cerrar al clicar dentro del contenido
    content.addEventListener('click', e => e.stopPropagation());

    const closeBtn = document.createElement('button');
    closeBtn.className = 'lightbox-close';
    closeBtn.textContent = '\u00D7';
    closeBtn.setAttribute('aria-label', 'Cerrar');
    closeBtn.addEventListener('click', closeLightbox);

    if (type === 'image') {
      const img = document.createElement('img');
      img.alt = 'Imagen ampliada';
      img.setAttribute('oncontextmenu', 'return false');
      // Asignar src vía JS para no exponer en HTML
      img.src = url;
      content.appendChild(closeBtn);
      content.appendChild(img);
    } else {
      const iframe = document.createElement('iframe');
      iframe.setAttribute('allow', 'autoplay');
      iframe.setAttribute('allowfullscreen', '');
      iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
      iframe.setAttribute('frameborder', '0');
      // Asignar src vía JS
      iframe.src = url;
      content.appendChild(closeBtn);
      content.appendChild(iframe);
    }

    lightboxOverlay.appendChild(content);
    document.body.appendChild(lightboxOverlay);
    document.body.style.overflow = 'hidden';

    // Cerrar al hacer clic en el fondo
    lightboxOverlay.addEventListener('click', closeLightbox);
  }

  function closeLightbox() {
    if (lightboxOverlay) {
      // Limpiar iframe src antes de remover para detener reproducción
      const iframe = lightboxOverlay.querySelector('iframe');
      if (iframe) iframe.src = '';
      lightboxOverlay.remove();
      lightboxOverlay = null;
      document.body.style.overflow = '';
    }
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeLightbox();
  });

  /* ============================================================
     Parsear media-links.md y renderizar grillas
     ============================================================ */
  function extractFileId(url) {
    const match = url.match(/\/d\/([^/?]+)/);
    return match ? match[1] : null;
  }

  function parseMediaLinks(text) {
    const sections = { fotos: [], videos: [], club: [] };
    let currentSection = null;

    const lines = text.split('\n');
    for (const rawLine of lines) {
      const line = rawLine.trim();

      // Detectar encabezados de sección (## fotos, ## videos, ## club)
      const sectionMatch = line.match(/^##\s+(fotos|videos|club)\s*$/i);
      if (sectionMatch) {
        currentSection = sectionMatch[1].toLowerCase();
        continue;
      }

      if (!currentSection) continue;

      // Líneas con prefijo video: en la sección club
      if (currentSection === 'club' && line.startsWith('video:')) {
        const url = line.slice(6).trim();
        if (url.startsWith('https://drive.google.com')) {
          sections.club.push({ type: 'video', url });
        }
        continue;
      }

      // Líneas que son URLs de Drive
      if (line.startsWith('https://drive.google.com')) {
        sections[currentSection].push({ type: currentSection === 'videos' ? 'video' : 'image', url: line });
      }
    }

    return sections;
  }

  function buildEmbedUrl(type, originalUrl) {
    const fileId = extractFileId(originalUrl);
    if (!fileId) return null;
    if (type === 'video') {
      return 'https://drive.google.com/file/d/' + fileId + '/preview';
    } else {
      return 'https://drive.google.com/uc?export=view&id=' + fileId;
    }
  }

  function createPhotoCard(embedUrl) {
    const card = document.createElement('div');
    card.className = 'photo-card';
    card.dataset.src = embedUrl;
    card.dataset.type = 'image';

    const wrapper = document.createElement('div');
    wrapper.className = 'photo-img-wrapper';

    const img = document.createElement('img');
    img.alt = 'Foto';
    img.loading = 'lazy';
    img.src = embedUrl;

    const overlay = document.createElement('div');
    overlay.className = 'photo-overlay';
    const icon = document.createElement('span');
    icon.className = 'photo-overlay-icon';
    icon.textContent = '\u29C2'; // ⤢
    overlay.appendChild(icon);

    wrapper.appendChild(img);
    wrapper.appendChild(overlay);
    card.appendChild(wrapper);

    card.addEventListener('click', () => openLightbox('image', embedUrl));
    return card;
  }

  function createVideoCard(embedUrl) {
    const card = document.createElement('div');
    card.className = 'video-card';
    card.dataset.src = embedUrl;
    card.dataset.type = 'video';

    const wrapper = document.createElement('div');
    wrapper.className = 'video-wrapper';

    const thumbnail = document.createElement('div');
    thumbnail.className = 'video-thumbnail';

    const playIcon = document.createElement('span');
    playIcon.className = 'play-icon';
    playIcon.textContent = '\u25B6';
    thumbnail.appendChild(playIcon);
    wrapper.appendChild(thumbnail);
    card.appendChild(wrapper);

    card.addEventListener('click', () => openLightbox('video', embedUrl));
    return card;
  }

  function renderGrid(gridEl, items) {
    gridEl.innerHTML = '';
    if (items.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'empty-grid';
      empty.textContent = 'Pr\u00F3ximamente \u2726';
      gridEl.appendChild(empty);
      return;
    }
    for (const item of items) {
      const embedUrl = buildEmbedUrl(item.type, item.url);
      if (!embedUrl) continue;
      const card = item.type === 'video' ? createVideoCard(embedUrl) : createPhotoCard(embedUrl);
      gridEl.appendChild(card);
    }
  }

  fetch('media-links.md')
    .then(res => {
      if (!res.ok) throw new Error('No se pudo cargar media-links.md: ' + res.status);
      return res.text();
    })
    .then(text => {
      const sections = parseMediaLinks(text);

      const gridFotos = document.getElementById('grid-fotos');
      if (gridFotos) renderGrid(gridFotos, sections.fotos);

      const gridVideos = document.getElementById('grid-videos');
      if (gridVideos) renderGrid(gridVideos, sections.videos);

      const gridClubFotos = document.getElementById('grid-club-fotos');
      const gridClubVideos = document.getElementById('grid-club-videos');
      if (gridClubFotos || gridClubVideos) {
        const clubImages = sections.club.filter(i => i.type === 'image');
        const clubVideos = sections.club.filter(i => i.type === 'video');
        if (gridClubFotos) renderGrid(gridClubFotos, clubImages);
        if (gridClubVideos) renderGrid(gridClubVideos, clubVideos);
      }
    })
    .catch(err => {
      console.warn('Media-links:', err.message);
    });

});
