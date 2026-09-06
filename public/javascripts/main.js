document.addEventListener('DOMContentLoaded', () => {
  const lista = document.querySelector('#lista-puntos');
  const btnLogin = document.querySelector('#btn-login');
  const btnLogout = document.querySelector('#btn-logout');
  const formLogin = document.querySelector('#form-login');
  const usuarioActivo = document.querySelector('#usuario-activo');
  const buscador = document.querySelector('#buscador');
  const filtroTitularidad = document.querySelector('#filtro-titularidad');
  const contador = document.querySelector('#contador');
  const sinResultados = document.querySelector('#sin-resultados');
  const btnVerTodos = document.querySelector('#btn-ver-todos');
  const modal = new bootstrap.Modal(document.getElementById('modalLogin'));

  const CLAVE_FAV = 'favoritos-malaga';
  const CLAVE_SESION = 'sesion-malaga';

  let estaLogueado = sessionStorage.getItem(CLAVE_SESION) === 'admin';
  let filtroActivo = 'todos';
  const monumentos = [];
  const marcadores = {};

  const iconoNormal = L.icon({
    iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
    iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });

  const iconoFavorito = L.icon({
    iconUrl: 'https://cdn.jsdelivr.net/gh/pointhi/leaflet-color-markers@master/img/marker-icon-red.png',
    iconRetinaUrl: 'https://cdn.jsdelivr.net/gh/pointhi/leaflet-color-markers@master/img/marker-icon-2x-red.png',
    shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });

  const mapa = L.map('mapa').setView([36.7213, -4.4214], 15);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap'
  }).addTo(mapa);

  function escapeHtml(texto) {
    return String(texto)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getFavs() {
    try {
      return JSON.parse(localStorage.getItem(CLAVE_FAV) || '[]').map(Number);
    } catch (err) {
      return [];
    }
  }

  function setFavs(favs) {
    localStorage.setItem(CLAVE_FAV, JSON.stringify(favs));
  }

  function etiquetaTitularidad(valor) {
    const etiquetas = {
      MUNICIPAL: 'Municipal',
      AUTONOMICA: 'Autonómica',
      PRIVADA: 'Privada'
    };
    return etiquetas[valor] || valor || '';
  }

  function normalizarUrl(url) {
    if (!url) return '';
    const limpia = String(url).trim();
    if (!limpia) return '';
    return /^https?:\/\//i.test(limpia) ? limpia : 'https://' + limpia;
  }

  function actualizarSesionUI() {
    btnLogin.classList.toggle('d-none', estaLogueado);
    btnLogout.classList.toggle('d-none', !estaLogueado);
    usuarioActivo.classList.toggle('d-none', !estaLogueado);
  }

  function iconoDe(id) {
    return estaLogueado && getFavs().includes(Number(id)) ? iconoFavorito : iconoNormal;
  }

  function pintarFavs() {
    const favs = getFavs();

    lista.querySelectorAll('li').forEach((li) => {
      const id = Number(li.dataset.id);
      const btnFav = li.querySelector('.btn-fav');
      if (!btnFav) return;

      btnFav.classList.toggle('d-none', !estaLogueado);
      btnFav.classList.toggle('btn-fav-activo', favs.includes(id));

      const marker = marcadores[id];
      if (marker) marker.setIcon(iconoDe(id));
    });
  }

  function itemVisible(monumento) {
    const texto = (buscador.value || '').trim().toLowerCase();
    const titularidad = filtroTitularidad.value;
    const favs = getFavs();

    if (texto) {
      const hay = monumento.nombre.toLowerCase().includes(texto)
        || monumento.direccion.toLowerCase().includes(texto);
      if (!hay) return false;
    }

    if (titularidad && monumento.titularidad !== titularidad) return false;

    if (filtroActivo === 'favoritos') {
      if (!estaLogueado || !favs.includes(monumento.id)) return false;
    }

    if (filtroActivo === 'accesible' && !monumento.accesible) return false;

    return true;
  }

  function aplicarFiltros() {
    let visibles = 0;

    monumentos.forEach((monumento) => {
      const visible = itemVisible(monumento);
      const li = lista.querySelector(`[data-id="${monumento.id}"]`);
      const marker = marcadores[monumento.id];

      if (li) li.classList.toggle('d-none', !visible);

      if (marker) {
        if (visible) {
          if (!mapa.hasLayer(marker)) marker.addTo(mapa);
        } else if (mapa.hasLayer(marker)) {
          mapa.removeLayer(marker);
        }
      }

      if (visible) visibles += 1;
    });

    contador.textContent = monumentos.length
      ? `${visibles} de ${monumentos.length} monumentos`
      : 'Sin monumentos';
    sinResultados.classList.toggle('d-none', visibles !== 0 || monumentos.length === 0);
  }

  function verTodos() {
    const visibles = monumentos.filter(itemVisible);
    if (!visibles.length) return;

    const grupo = L.featureGroup(visibles.map((m) => marcadores[m.id]).filter(Boolean));
    mapa.fitBounds(grupo.getBounds().pad(0.08));
  }

  function mostrarFicha(id) {
    const monumento = monumentos.find((m) => Number(m.id) === Number(id));
    if (!monumento) return;

    lista.querySelectorAll('li').forEach((li) => {
      li.classList.toggle('activo', Number(li.dataset.id) === monumento.id);
    });

    const li = lista.querySelector(`[data-id="${monumento.id}"]`);
    if (li && !li.classList.contains('d-none')) {
      li.scrollIntoView({ block: 'nearest' });
    }

    mapa.flyTo([monumento.lat, monumento.lng], 17);
    const marker = marcadores[monumento.id];
    if (marker) marker.openPopup();

    const url = normalizarUrl(monumento.url);
    const badges = [];
    if (monumento.accesible) badges.push('<span class="badge text-bg-success">Accesible PMR</span>');
    if (monumento.titularidad) {
      badges.push(`<span class="badge text-bg-secondary">${escapeHtml(etiquetaTitularidad(monumento.titularidad))}</span>`);
    }

    const horarios = monumento.horarios
      ? `<p><strong>Horarios:</strong><br>${escapeHtml(monumento.horarios).replace(/\n/g, '<br>')}</p>`
      : '';
    const precios = monumento.precios
      ? `<p><strong>Precios:</strong> ${escapeHtml(monumento.precios)}</p>`
      : '';
    const web = url
      ? `<p><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">Sitio web</a></p>`
      : '';

    Swal.fire({
      icon: 'info',
      title: monumento.nombre,
      html: `
        <p><strong>Dirección:</strong> ${escapeHtml(monumento.direccion)}</p>
        ${badges.length ? `<p>${badges.join(' ')}</p>` : ''}
        ${horarios}
        ${precios}
        <p class="texto-descripcion">${escapeHtml(monumento.descripcion)}</p>
        ${web}
      `,
      confirmButtonText: 'OK',
      width: '60rem',
      customClass: {
        popup: 'swal-monumento'
      }
    });
  }

  function crearItem(monumento) {
    const li = document.createElement('li');
    li.className = 'list-group-item d-flex align-items-start';
    li.dataset.id = String(monumento.id);

    const badges = [];
    if (monumento.accesible) {
      badges.push('<span class="badge text-bg-success">Accesible</span>');
    }
    if (monumento.titularidad) {
      badges.push(`<span class="badge text-bg-light text-dark">${escapeHtml(etiquetaTitularidad(monumento.titularidad))}</span>`);
    }

    li.innerHTML = `
      <button class="btn btn-light btn-sm btn-fav me-1" type="button" aria-label="Favorito">❤</button>
      <div class="flex-grow-1">
        <div class="fw-bold">${escapeHtml(monumento.nombre)}</div>
        <small>${escapeHtml(monumento.direccion)}</small>
        ${badges.length ? `<div class="item-meta">${badges.join('')}</div>` : ''}
      </div>
    `;
    lista.appendChild(li);
  }

  function crearMarcador(monumento) {
    const marker = L.marker([monumento.lat, monumento.lng], { icon: iconoDe(monumento.id) });
    marker.bindPopup(`<b>${escapeHtml(monumento.nombre)}</b><br>${escapeHtml(monumento.direccion)}`);
    marker.on('click', () => mostrarFicha(monumento.id));
    marker.addTo(mapa);
    marcadores[monumento.id] = marker;
  }

  function pintarSesion() {
    actualizarSesionUI();
    pintarFavs();
    aplicarFiltros();
  }

  btnLogin.addEventListener('click', () => modal.show());

  formLogin.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const usuario = document.querySelector('#login-usuario').value.trim();
    const pass = document.querySelector('#login-pass').value.trim();

    if (usuario === 'admin' && pass === '1234') {
      estaLogueado = true;
      sessionStorage.setItem(CLAVE_SESION, 'admin');
      modal.hide();
      formLogin.reset();
      pintarSesion();
      Swal.fire({
        icon: 'success',
        title: 'Bienvenido, admin!',
        confirmButtonText: 'OK'
      });
    } else {
      Swal.fire('Error', 'Credenciales incorrectas', 'error');
    }
  });

  btnLogout.addEventListener('click', () => {
    estaLogueado = false;
    sessionStorage.removeItem(CLAVE_SESION);
    if (filtroActivo === 'favoritos') {
      filtroActivo = 'todos';
      document.querySelectorAll('.filtro-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.filtro === 'todos');
      });
    }
    pintarSesion();
  });

  lista.addEventListener('click', (ev) => {
    const btnFav = ev.target.closest('.btn-fav');
    if (btnFav) {
      if (!estaLogueado) {
        Swal.fire('Login requerido', 'Inicia sesión para usar favoritos', 'warning');
        return;
      }

      const li = btnFav.closest('li');
      const id = Number(li.dataset.id);
      const favs = getFavs();
      const idx = favs.indexOf(id);

      if (idx === -1) favs.push(id);
      else favs.splice(idx, 1);

      setFavs(favs);
      pintarFavs();
      aplicarFiltros();
      return;
    }

    const li = ev.target.closest('li.list-group-item');
    if (li) mostrarFicha(li.dataset.id);
  });

  document.querySelectorAll('.filtro-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.filtro === 'favoritos' && !estaLogueado) {
        Swal.fire('Login requerido', 'Inicia sesión para ver tus favoritos', 'warning');
        return;
      }

      filtroActivo = btn.dataset.filtro;
      document.querySelectorAll('.filtro-btn').forEach((otro) => {
        otro.classList.toggle('active', otro === btn);
      });
      aplicarFiltros();
    });
  });

  buscador.addEventListener('input', aplicarFiltros);
  filtroTitularidad.addEventListener('change', aplicarFiltros);
  btnVerTodos.addEventListener('click', verTodos);

  actualizarSesionUI();

  fetch('/data/monumentos.geojson')
    .then((res) => {
      if (!res.ok) throw new Error('No se pudo cargar el GeoJSON');
      return res.json();
    })
    .then((geo) => {
      (geo.features || []).forEach((f) => {
        if (!f.geometry || !f.geometry.coordinates) return;

        const props = f.properties || {};
        const coords = f.geometry.coordinates;
        const id = Number(props.ID);
        if (!id) return;

        const monumento = {
          id,
          nombre: props.NOMBRE || props.Nombre || props.nombre || 'Sin nombre',
          direccion: (props.DIRECCION || props.Direccion || props.direccion || '').trim(),
          descripcion: props.DESCRIPCION || props.Descripcion || props.descripcion || '',
          url: props.URL || '',
          horarios: props.HORARIOS || '',
          precios: props.PRECIOS || '',
          titularidad: props.TITULARIDAD || '',
          accesible: String(props.ACCESOPMR || '').toLowerCase() === 'si',
          lat: coords[1],
          lng: coords[0]
        };

        monumentos.push(monumento);
        crearItem(monumento);
        crearMarcador(monumento);
      });

      pintarFavs();
      aplicarFiltros();
      verTodos();
      setTimeout(() => mapa.invalidateSize(), 200);
    })
    .catch(() => {
      contador.textContent = 'No se pudieron cargar los monumentos';
      Swal.fire('Error', 'No se han podido cargar los monumentos', 'error');
    });
});
