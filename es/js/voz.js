// ── Voz de Papachoz: el cliente la toca y le contamos quiénes somos (el navegador no deja sonar solo)
(() => {
  const caja = document.getElementById('voz'), btn = document.getElementById('vozBtn'), audio = document.getElementById('vozAudio');
  if (!caja || !btn || !audio) return;
  const ico = document.getElementById('vozIco'), etiqueta = document.getElementById('vozEtiqueta'), ring = caja.querySelector('.voz-ring circle');
  const burbuja = document.getElementById('vozBurbuja');
  const PLAY = '<path d="M8 5v14l11-7z"/>', PAUSA = '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>';
  const LARGO = 138.2;
  let visto = false; try { visto = sessionStorage.getItem('vozVista') === '1'; } catch {}
  const ocultarBurbuja = () => { burbuja.classList.remove('show'); try { sessionStorage.setItem('vozVista', '1'); } catch {} };
  if (!visto) setTimeout(() => { if (audio.paused && !document.body.classList.contains('has-order')) burbuja.classList.add('show'); }, 6000);
  document.getElementById('vozCerrar').addEventListener('click', (e) => { e.stopPropagation(); ocultarBurbuja(); });
  const pintar = () => {
    const sonando = !audio.paused && !audio.ended;
    caja.classList.toggle('sonando', sonando);
    btn.setAttribute('aria-pressed', String(sonando));
    ico.innerHTML = sonando ? PAUSA : PLAY;
    etiqueta.textContent = sonando ? 'Pausar' : audio.currentTime > 0 && !audio.ended ? 'Seguir escuchando' : 'Escucha a Papachoz';
  };
  btn.addEventListener('click', () => {
    ocultarBurbuja();
    if (audio.paused) { if (audio.ended) audio.currentTime = 0; audio.play().catch(() => {}); } else audio.pause();
  });
  audio.addEventListener('play', pintar); audio.addEventListener('pause', pintar);
  audio.addEventListener('ended', () => { ring.style.setProperty('--o', LARGO); pintar(); });
  audio.addEventListener('timeupdate', () => { if (audio.duration) ring.style.setProperty('--o', LARGO * (1 - audio.currentTime / audio.duration)); });
})();
