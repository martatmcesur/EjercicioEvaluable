document.addEventListener('DOMContentLoaded', () => {
    const lista = document.querySelector('#lista-puntos');
    const btnLogin = document.querySelector('#btn-login');
    const btnLogout = document.querySelector('#btn-logout');
    const formLogin = document.querySelector('#form-login');
  
    let estaLogueado = false;
  
    const mapa = L.map('mapa').setView([36.7213, -4.4214], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(mapa);
  
    const marcadores = {};
  
    function claveFav() {
      return 'favoritos-malaga';
    }
  
    function getFavs() {
      return JSON.parse(localStorage.getItem(claveFav()) || '[]');
    }
  
    function setFavs(favs) {
      localStorage.setItem(claveFav(), JSON.stringify(favs));
    }
  
    function pintarFavs() {
      const favs = getFavs();
      lista.querySelectorAll('li').forEach(li => {
        const id = Number(li.dataset.id);
        const btnFav = li.querySelector('.btn-fav');
        if (!btnFav) return;
  
        if (!estaLogueado) {
          btnFav.classList.add('d-none');
          return;
        }
  
        btnFav.classList.remove('d-none');

        if (favs.includes(id)) {
          btnFav.classList.add('btn-fav-activo');
        } else {
          btnFav.classList.remove('btn-fav-activo');
        }
      });
    }
  
    fetch('/data/monumentos.geojson')
      .then(res => res.json())
      .then(geo => {
        console.log('CARGADO', geo.features.length);
  
        geo.features.forEach((f, i) => {
          const coords = f.geometry.coordinates;
          const props = f.properties;
  
          const id = i + 1;
          const lat = coords[1];
          const lng = coords[0];
  
          const nombre = props.NOMBRE || props.Nombre || props.nombre || 'Sin nombre';
          const direccion = props.DIRECCION || props.Direccion || props.direccion || '';
          const descripcion = props.DESCRIPCION || props.Descripcion || props.descripcion || '';
  
          const li = document.createElement('li');
          li.className = 'list-group-item d-flex align-items-center';
          li.dataset.id = id;
          li.dataset.lat = lat;
          li.dataset.lng = lng;
          li.dataset.descripcion = descripcion;
          li.innerHTML = `
            <button class="btn btn-light btn-sm btn-fav me-2">❤</button>
            <div class="flex-grow-1">
              <div class="fw-bold">${nombre}</div>
              <small>${direccion}</small>
            </div>
          `;
          lista.appendChild(li);
  
          const marker = L.marker([lat, lng]).addTo(mapa);
          marker.bindPopup(`<b>${nombre}</b><br>${direccion}`);
          marcadores[id] = marker;
        });
  
        lista.addEventListener('click', (ev) => {
          if (ev.target.closest('.btn-fav')) return;
  
          const li = ev.target.closest('li.list-group-item');
          if (!li) return;
  
          const id = li.dataset.id;
          const lat = Number(li.dataset.lat);
          const lng = Number(li.dataset.lng);
          const nombre = li.querySelector('.fw-bold').textContent;
          const dir = li.querySelector('small').textContent;
          const descripcion = li.dataset.descripcion || '';
  
          mapa.setView([lat, lng], 17);
          marcadores[id].openPopup();
  
          Swal.fire({
            icon: 'info',
            title: nombre,
            html: `
              <p><strong>Dirección:</strong> ${dir}</p>
              <p class="texto-descripcion">${descripcion}</p>
            `,
            confirmButtonText: 'OK',
            width: '60rem',
            customClass: {
              popup: 'swal-monumento'
            }
          });
          
        });
  
        const modal = new bootstrap.Modal(document.getElementById('modalLogin'));
  
        btnLogin.addEventListener('click', () => {
          modal.show();
        });
  
        formLogin.addEventListener('submit', (ev) => {
          ev.preventDefault();
          const usuario = document.querySelector('#login-usuario').value.trim();
          const pass = document.querySelector('#login-pass').value.trim();
  
          if (usuario === 'admin' && pass === '1234') {
            estaLogueado = true;
            modal.hide();
            btnLogin.classList.add('d-none');
            btnLogout.classList.remove('d-none');
            Swal.fire({
              icon: 'success',
              title: 'Bienvenido, admin!',
              showConfirmButton: true,
              confirmButtonText: 'OK'
            });
            pintarFavs();
          } else {
            Swal.fire('Error', 'Credenciales incorrectas', 'error');
          }
        });
  
        btnLogout.addEventListener('click', () => {
          estaLogueado = false;
          btnLogout.classList.add('d-none');
          btnLogin.classList.remove('d-none');
          pintarFavs(); 
        });
  
        lista.addEventListener('click', (ev) => {
          const btnFav = ev.target.closest('.btn-fav');
          if (!btnFav) return;
  
          if (!estaLogueado) {
            Swal.fire('Login requerido', 'Inicia sesión para usar favoritos', 'warning');
            return;
          }
  
          const li = btnFav.closest('li');
          const id = Number(li.dataset.id);
          let favs = getFavs();
          const idx = favs.indexOf(id);
  
          if (idx === -1) {
            favs.push(id);
          } else {
            favs.splice(idx, 1);
          }
          setFavs(favs);
          pintarFavs();
        });
  
        pintarFavs();
      });
  });
  