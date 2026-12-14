/* Interacción de la galería: álbumes, filtros, tarjetas 3D y visor. */
(() => {
  'use strict';

  const { groups, descriptions } = galeriaDatos;
  const base = 'img/galeria/desarrollo/';
  const pageSize = 12;

  // Elementos de la interfaz.
  const albums = document.getElementById('gal-albums');
  const filters = document.getElementById('gal-filters');
  const grid = document.getElementById('gal-grid');
  const more = document.getElementById('gal-more');
  const results = document.getElementById('gal-results');
  const heading = document.getElementById('gal-photo-title');
  const viewer = document.getElementById('gal-viewer');
  const viewImage = document.getElementById('gal-view-image');
  const viewTitle = document.getElementById('gal-view-title');
  const viewCount = document.getElementById('gal-view-count');
  const viewDescription = document.getElementById('gal-view-description');

  // Estado de la galería y catálogo de fotografías.
  const all = [];
  let selected = 'all';
  let shown = 0;
  let current = 0;
  let lastFocus = null;

  // Alterna categorías en la vista general para mostrar variedad.
  for (let n = 1; n <= Math.max(...groups.map(g => g.count)); n++) {
    for (const g of groups) {
      if (n <= g.count) {
        const file = base + g.id + '/' + String(n).padStart(2, '0');
        all.push({
          id: g.id,
          title: g.title,
          n,
          desc: descriptions[g.id][n - 1],
          full: file + '.webp',
          thumb: file + '-mini.webp'
        });
      }
    }
  }

  function activePhotos() {
    return selected === 'all' ? all : all.filter(p => p.id === selected);
  }

  // Álbumes de actividades y botones de filtrado.
  function createAlbums() {
    groups.forEach(g => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'gal-album';
      button.dataset.category = g.id;
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label', `Ver ${g.title}: ${g.count} fotografías`);
      button.innerHTML = `
        <img src="${base + g.id}/01-mini.webp" alt="" loading="lazy" decoding="async">
        <span class="gal-album-copy">
          <span class="gal-album-title">${g.title}</span>
          <span class="gal-album-meta">
            <span>${g.count} fotos</span>
            <strong>Ver &rarr;</strong>
          </span>
        </span>`;
      button.addEventListener('click', () => {
        select(g.id);
        heading.scrollIntoView({
          block: 'start',
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
        });
      });
      albums.appendChild(button);
    });
  }

  function createFilters() {
    const categories = [{ id: 'all', title: 'Todas', count: all.length }, ...groups];
    categories.forEach(g => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'gal-filter';
      button.dataset.category = g.id;
      button.textContent = `${g.title} (${g.count})`;
      button.setAttribute('aria-pressed', String(g.id === selected));
      button.addEventListener('click', () => select(g.id));
      filters.appendChild(button);
    });
  }

  function select(id) {
    selected = id;
    shown = 0;
    grid.replaceChildren();
    document.querySelectorAll('.gal-filter,.gal-album').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.category === id));
    });
    heading.textContent = id === 'all'
      ? 'Todas las fotografías'
      : groups.find(g => g.id === id).title;
    appendPhotos();
  }

  // Tarjeta individual: foto frontal, descripción posterior y botón Ver.
  function createPhotoCard(photo, index) {
    const card = document.createElement('figure');
    card.className = 'gal-photo';

    const flip = document.createElement('button');
    flip.type = 'button';
    flip.className = 'gal-flip';
    flip.setAttribute('aria-label', `Descripción de ${photo.title}, fotografía ${photo.n}: ${photo.desc}`);
    flip.setAttribute('aria-pressed', 'false');
    flip.innerHTML = `
      <span class="gal-flip-inner">
        <span class="gal-flip-face gal-flip-front">
          <img src="${photo.thumb}" alt="" loading="lazy" decoding="async">
          <span class="gal-flip-front-hint" aria-hidden="true">↻ Descripción</span>
        </span>
        <span class="gal-flip-face gal-flip-back" aria-hidden="true">
          <span class="gal-flip-mark">▤</span>
          <span class="gal-flip-tag">INNOVATECNM 2026</span>
          <span class="gal-flip-description"></span>
          <span class="gal-flip-hint">Toca para girar</span>
        </span>
      </span>`;
    flip.querySelector('.gal-flip-description').textContent = photo.desc;
    flip.addEventListener('click', () => {
      const turned = card.classList.toggle('is-flipped');
      flip.setAttribute('aria-pressed', String(turned));
    });
    // El giro por cursor es temporal; en móvil se alterna con un toque.
    flip.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse') {
        card.classList.remove('is-flipped');
        flip.setAttribute('aria-pressed', 'false');
      }
    });

    const footer = document.createElement('figcaption');
    footer.className = 'gal-photo-footer';
    const label = document.createElement('span');
    label.className = 'gal-photo-label';
    label.textContent = `${photo.title} · ${String(photo.n).padStart(2, '0')}`;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'gal-open';
    button.textContent = 'Ver';
    button.setAttribute('aria-label', `Ampliar ${photo.title}, fotografía ${photo.n}: ${photo.desc}`);
    button.addEventListener('click', () => openPhoto(index, button));

    footer.append(label, button);
    card.append(flip, footer);
    return card;
  }

  // Carga progresiva: 12 fotografías por bloque.
  function appendPhotos() {
    const photos = activePhotos();
    const end = Math.min(shown + pageSize, photos.length);
    for (let i = shown; i < end; i++) {
      grid.appendChild(createPhotoCard(photos[i], i));
    }
    shown = end;
    results.textContent = `Mostrando ${shown} de ${photos.length} fotografías`;
    more.hidden = shown >= photos.length;
  }

  // Visor ampliado y navegación entre fotografías.
  function showPhoto() {
    const photos = activePhotos();
    const photo = photos[current];
    viewImage.src = photo.full;
    viewImage.alt = photo.desc;
    viewDescription.textContent = photo.desc;
    viewTitle.textContent = photo.title;
    viewCount.textContent = `Fotografía ${current + 1} de ${photos.length}`;
  }

  function openPhoto(index, button) {
    current = index;
    lastFocus = button;
    showPhoto();
    viewer.showModal();
    document.body.style.overflow = 'hidden';
  }

  function move(step) {
    const total = activePhotos().length;
    current = (current + step + total) % total;
    showPhoto();
  }

  // Eventos del visor y de la carga progresiva.
  document.getElementById('gal-prev').addEventListener('click', () => move(-1));
  document.getElementById('gal-next').addEventListener('click', () => move(1));
  document.getElementById('gal-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) {
      const rect = viewer.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) {
        viewer.close();
      }
    }
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  viewer.addEventListener('close', () => {
    document.body.style.overflow = '';
    lastFocus?.focus();
  });
  more.addEventListener('click', appendPhotos);

  // Inicialización de la página.
  createAlbums();
  createFilters();
  select('all');
})();
