// Idioma y moneda de la página. Los pedidos se cobran siempre en pesos colombianos: la otra moneda es una guía con la tasa del día.
(() => {
  const idioma = document.documentElement.lang || 'es', TX = window.TEXTOS || {};
  const LOC = { es: 'es-CO', en: 'en-US', fr: 'fr-FR', pt: 'pt-BR', de: 'de-DE' }[idioma] || 'es-CO';
  const POR_IDIOMA = { es: 'COP', en: 'USD', fr: 'EUR', pt: 'BRL', de: 'EUR' };
  const API = 'https://app.papachoz.com/api/moneda', VIGENCIA = 6 * 36e5, MAXIMO = 7 * 864e5;
  const leer = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  // Texto en el idioma de la página; sin traducción se queda en español
  const t = (s, v = {}) => (Object.hasOwn(TX, s) ? TX[s] : s).replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));

  let datos = null;
  try { const x = JSON.parse(leer('papachoz-tasas') || 'null'); if (x && x.tasas && Date.now() - x.guardado < MAXIMO) datos = x; } catch (e) {}
  const sirve = m => m === 'COP' || !!(datos && datos.tasas[m] > 0);
  // Manda lo que la persona escogió; si no, la moneda del país donde está; si está en Colombia, la del idioma
  const moneda = () => [leer('papachoz-moneda'), datos && datos.pais && datos.pais !== 'CO' ? datos.moneda : null, POR_IDIOMA[idioma]].find(m => m && sirve(m)) || 'COP';
  const pesos = n => '$' + n.toLocaleString('es-CO');
  const cop = n => (idioma === 'es' ? pesos(n) + (moneda() === 'COP' ? '' : ' COP') : 'COP ' + n.toLocaleString(LOC));
  const cambio = n => { const m = moneda(), s = new Intl.NumberFormat(LOC, { style: 'currency', currency: m }).format(n * datos.tasas[m]); return '≈ ' + (m === 'USD' && idioma === 'en' ? 'US' : '') + s; };
  const money = n => (moneda() === 'COP' ? cop(n) : `${cambio(n)} (${cop(n)})`);
  // En las tarjetas: la moneda de la persona en grande y los pesos debajo
  const precio = (nodo, n) => {
    if (moneda() === 'COP') { nodo.textContent = cop(n); return nodo; }
    const s = document.createElement('small'); s.className = 'cop'; s.textContent = cop(n);
    nodo.replaceChildren(cambio(n), s); return nodo;
  };
  window.PAPACHOZ = { idioma, LOC, t, pesos, money, precio, moneda };

  const elegir = document.getElementById('moneda'), etiqueta = document.getElementById('idiomaMoneda'), nota = document.getElementById('monedaNota');
  function pintar() {
    document.querySelectorAll('[data-cop]').forEach(n => (n.dataset.linea ? n.textContent = money(+n.dataset.cop) : precio(n, +n.dataset.cop)));
    const m = moneda();
    if (etiqueta) etiqueta.textContent = m;
    if (nota) nota.hidden = m === 'COP';
    if (elegir) {
      const nombres = new Intl.DisplayNames([LOC], { type: 'currency' });
      const lista = [...new Set([m, 'COP', 'USD', 'EUR', 'BRL', 'GBP', 'CAD', 'MXN', 'ARS', 'CLP', 'PEN', 'CHF'])].filter(sirve);
      elegir.replaceChildren(...lista.map(x => new Option(`${x} · ${nombres.of(x)}`, x, x === m, x === m)));
    }
    dispatchEvent(new Event('papachoz-moneda'));
  }
  if (elegir) elegir.addEventListener('change', () => { guardar('papachoz-moneda', elegir.value); pintar(); });
  document.querySelectorAll('[data-idioma]').forEach(a => a.addEventListener('click', () => guardar('papachoz-idioma', a.dataset.idioma)));
  const caja = document.getElementById('idiomas');
  if (caja) {
    document.addEventListener('click', e => { if (caja.open && !caja.contains(e.target)) caja.open = false; });
    caja.addEventListener('keydown', e => { if (e.key === 'Escape' && caja.open) { caja.open = false; caja.querySelector('summary').focus(); } });
  }
  pintar();
  if (!datos || Date.now() - datos.guardado > VIGENCIA) fetch(API).then(r => (r.ok ? r.json() : null)).then(j => {
    if (!j || !j.tasas) return;
    datos = { pais: j.pais, moneda: j.moneda, tasas: j.tasas, guardado: Date.now() };
    guardar('papachoz-tasas', JSON.stringify(datos)); pintar();
  }).catch(() => {});
})();
