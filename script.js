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

  function openLightbox(type, url, orientation) {
    // Eliminar lightbox previo si existe
    closeLightbox();

    lightboxOverlay = document.createElement('div');
    lightboxOverlay.className = 'lightbox-overlay';

    const content = document.createElement('div');
    content.className = 'lightbox-content';
    if (orientation === 'horizontal') {
      content.classList.add('lightbox-content--horizontal');
    }
    // Detener propagación para no cerrar al clicar dentro del contenido
    content.addEventListener('click', e => e.stopPropagation());

    const closeBtn = document.createElement('button');
    closeBtn.className = 'lightbox-close';
    closeBtn.textContent = '\u00D7';
    closeBtn.setAttribute('aria-label', 'Cerrar');
    closeBtn.addEventListener('click', closeLightbox);

    if (type === 'image') {
      const iframe = document.createElement('iframe');
      iframe.setAttribute('allow', '');
      iframe.setAttribute('allowfullscreen', '');
      iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
      iframe.setAttribute('frameborder', '0');
      iframe.src = url;
      content.appendChild(closeBtn);
      content.appendChild(iframe);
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
    let currentAlbum = null;

    const lines = text.split('\n');
    for (const rawLine of lines) {
      const line = rawLine.trim();

      // Detectar encabezados de sección (## fotos, ## videos, ## club)
      const sectionMatch = line.match(/^##\s+(fotos|videos|club)\s*$/i);
      if (sectionMatch) {
        currentSection = sectionMatch[1].toLowerCase();
        currentAlbum = null;
        continue;
      }

      if (!currentSection) continue;

      // Dentro de la sección fotos: detectar ### album: Nombre
      if (currentSection === 'fotos') {
        const albumMatch = line.match(/^###\s+album:\s*(.+)$/i);
        if (albumMatch) {
          currentAlbum = { name: albumMatch[1].trim(), photos: [] };
          sections.fotos.push(currentAlbum);
          continue;
        }
        // URL de Drive en sección fotos
        if (line.startsWith('https://drive.google.com')) {
          if (!currentAlbum) {
            // Retrocompatibilidad: sin ### album declarado, crear uno genérico
            currentAlbum = { name: 'Fotos', photos: [] };
            sections.fotos.push(currentAlbum);
          }
          currentAlbum.photos.push({ type: 'image', url: line });
        }
        continue;
      }

      // Líneas con prefijo video: en la sección club
      if (currentSection === 'club' && line.startsWith('video:')) {
        const url = line.slice(6).trim();
        if (url.startsWith('https://drive.google.com')) {
          sections.club.push({ type: 'video', url });
        }
        continue;
      }

      // Líneas que son URLs de Drive (para videos y club imágenes)
      if (line.startsWith('https://drive.google.com')) {
        sections[currentSection].push({ type: currentSection === 'videos' ? 'video' : 'image', url: line });
      }
    }

    return sections;
  }

  function buildEmbedUrl(type, originalUrl) {
    const fileId = extractFileId(originalUrl);
    if (!fileId) return null;
    // Tanto fotos como videos usan /preview — es el único endpoint
    // que Drive permite embeber sin autenticación
    return 'https://drive.google.com/file/d/' + fileId + '/preview';
  }

  function createPhotoCard(embedUrl) {
    const card = document.createElement('div');
    card.className = 'photo-card';

    const wrapper = document.createElement('div');
    wrapper.className = 'photo-img-wrapper';

    // iframe de preview — único método fiable con Drive público
    const iframe = document.createElement('iframe');
    iframe.src = embedUrl;
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute('tabindex', '-1');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.setAttribute('allow', '');

    // Capa de clic encima del iframe
    const clickLayer = document.createElement('div');
    clickLayer.className = 'photo-click-layer';

    // Overlay hover
    const overlay = document.createElement('div');
    overlay.className = 'photo-overlay';
    const icon = document.createElement('span');
    icon.className = 'photo-overlay-icon';
    icon.textContent = '\u{1F50D}';
    overlay.appendChild(icon);

    wrapper.appendChild(iframe);
    wrapper.appendChild(clickLayer);
    wrapper.appendChild(overlay);
    card.appendChild(wrapper);

    card.addEventListener('click', () => openLightbox('image', embedUrl));
    return card;
  }

  function createVideoCard(embedUrl, orientation) {
    const card = document.createElement('div');
    card.className = 'video-card';
    card.dataset.src = embedUrl;
    card.dataset.type = 'video';

    const wrapper = document.createElement('div');
    wrapper.className = 'video-wrapper';

    // iframe como miniatura (sin autoplay, bloqueado para interacción)
    const iframe = document.createElement('iframe');
    iframe.src = embedUrl;
    iframe.setAttribute('allow', '');
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute('tabindex', '-1');
    iframe.setAttribute('aria-hidden', 'true');
    wrapper.appendChild(iframe);

    // Capa transparente encima para capturar el clic
    const clickLayer = document.createElement('div');
    clickLayer.className = 'video-click-layer';

    // Icono de play
    const playOverlay = document.createElement('div');
    playOverlay.className = 'video-play-overlay';
    const playIcon = document.createElement('span');
    playIcon.className = 'play-icon';
    playIcon.textContent = '\u25B6';
    playOverlay.appendChild(playIcon);

    card.appendChild(wrapper);
    card.appendChild(clickLayer);
    card.appendChild(playOverlay);

    card.addEventListener('click', () => openLightbox('video', embedUrl, orientation));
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
      let card;
      if (item.type === 'video') {
        const orientation = gridEl.id === 'grid-club-videos' ? 'horizontal' : undefined;
        card = createVideoCard(embedUrl, orientation);
      } else {
        card = createPhotoCard(embedUrl);
      }
      gridEl.appendChild(card);
    }
  }

  /* ============================================================
     Sistema de álbumes
     ============================================================ */
  function createAlbumCard(album, gridEl, albums) {
    const card = document.createElement('div');
    card.className = 'album-card';

    const cover = document.createElement('div');
    cover.className = 'album-card__cover';

    if (album.photos.length > 0) {
      const iframe = document.createElement('iframe');
      iframe.src = buildEmbedUrl('image', album.photos[0].url);
      iframe.setAttribute('frameborder', '0');
      iframe.setAttribute('tabindex', '-1');
      iframe.setAttribute('aria-hidden', 'true');
      iframe.setAttribute('allow', '');
      cover.appendChild(iframe);
    } else {
      cover.classList.add('album-card__cover--empty');
      const span = document.createElement('span');
      span.textContent = 'Próximamente ✦';
      cover.appendChild(span);
    }

    const info = document.createElement('div');
    info.className = 'album-card__info';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'album-card__name';
    nameSpan.textContent = album.name;

    const countSpan = document.createElement('span');
    countSpan.className = 'album-card__count';
    countSpan.textContent = album.photos.length + ' fotos';

    info.appendChild(nameSpan);
    info.appendChild(countSpan);

    card.appendChild(cover);
    card.appendChild(info);

    card.addEventListener('click', () => openAlbumView(album, gridEl, albums));
    return card;
  }

  function openAlbumView(album, gridEl, albums) {
    gridEl.innerHTML = '';

    const albumView = document.createElement('div');
    albumView.className = 'album-view';

    // Header
    const header = document.createElement('div');
    header.className = 'album-view__header';

    const backBtn = document.createElement('button');
    backBtn.className = 'album-view__back';
    backBtn.textContent = '← Volver';
    backBtn.addEventListener('click', () => renderAlbumGrid(gridEl, albums));

    const title = document.createElement('h2');
    title.className = 'album-view__title';
    title.textContent = album.name;

    const countSpan = document.createElement('span');
    countSpan.className = 'album-view__count';
    countSpan.textContent = album.photos.length + ' fotos';

    header.appendChild(backBtn);
    header.appendChild(title);
    header.appendChild(countSpan);

    // Photos area
    const photosDiv = document.createElement('div');
    photosDiv.className = 'album-view__photos photo-grid';

    if (album.photos.length > 0) {
      for (const p of album.photos) {
        const embedUrl = buildEmbedUrl('image', p.url);
        if (embedUrl) photosDiv.appendChild(createPhotoCard(embedUrl));
      }
    } else {
      const empty = document.createElement('p');
      empty.className = 'empty-grid';
      empty.textContent = 'Próximamente ✦';
      photosDiv.appendChild(empty);
    }

    albumView.appendChild(header);
    albumView.appendChild(photosDiv);
    gridEl.appendChild(albumView);
  }

  function renderAlbumGrid(gridEl, albums) {
    gridEl.innerHTML = '';
    const albumGrid = document.createElement('div');
    albumGrid.className = 'album-grid';
    for (const album of albums) {
      albumGrid.appendChild(createAlbumCard(album, gridEl, albums));
    }
    gridEl.appendChild(albumGrid);
  }

  /* ============================================================
     Club de Fans — muro de pago con código de acceso
     ============================================================ */
  const CLUB_CODE = 'VALENISI599';
  const STORAGE_KEY = 'club_unlocked';

  const paywall     = document.getElementById('club-paywall');
  const clubContent = document.getElementById('club-content');
  const codeInput   = document.getElementById('club-code-input');
  const btnUnlock   = document.getElementById('btn-unlock');
  const btnLock     = document.getElementById('btn-lock');
  const codeError   = document.getElementById('code-error');

  function showClubContent() {
    if (paywall)     paywall.style.display     = 'none';
    if (clubContent) clubContent.style.display = 'block';
  }

  function showPaywall() {
    if (paywall)     paywall.style.display     = 'block';
    if (clubContent) clubContent.style.display = 'none';
    sessionStorage.removeItem(STORAGE_KEY);
  }

  // Verificar si ya estaba desbloqueado en esta sesión
  if (sessionStorage.getItem(STORAGE_KEY) === '1') {
    showClubContent();
  }

  if (btnUnlock) {
    btnUnlock.addEventListener('click', () => {
      const val = codeInput ? codeInput.value.trim() : '';
      if (val === CLUB_CODE) {
        sessionStorage.setItem(STORAGE_KEY, '1');
        if (codeError) codeError.textContent = '';
        showClubContent();
      } else {
        if (codeError) {
          codeError.textContent = 'Código incorrecto. Verifica con Nisi en Facebook.';
        }
        if (codeInput) {
          codeInput.classList.add('input-error');
          setTimeout(() => codeInput.classList.remove('input-error'), 600);
        }
      }
    });
  }

  if (codeInput) {
    codeInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') btnUnlock && btnUnlock.click();
    });
  }

  if (btnLock) {
    btnLock.addEventListener('click', showPaywall);
  }

  fetch('media-links.md')
    .then(res => {
      if (!res.ok) throw new Error('No se pudo cargar media-links.md: ' + res.status);
      return res.text();
    })
    .then(text => {
      const sections = parseMediaLinks(text);

      const gridFotos = document.getElementById('grid-fotos');
      if (gridFotos) renderAlbumGrid(gridFotos, sections.fotos);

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
