(() => {
  const WA = '573212464514';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s);
  const { idioma, LOC, t: tr, pesos, money, precio, moneda } = window.PAPACHOZ;

  // ── Navegación: fondo al hacer scroll + barra de progreso
  const nav = $('#nav'), progress = $('.progress');
  const onScroll = () => {
    nav.classList.toggle('scrolled', scrollY > 30);
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.setProperty('--p', max > 0 ? (scrollY / max).toFixed(4) : 0);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  // ── Menú móvil
  const burger = $('#burger'), links = $('#navlinks');
  const setMenu = open => {
    links.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? tr('Cerrar menú') : tr('Abrir menú'));
    document.body.classList.toggle('menu-open', open);
  };
  burger.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  links.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); burger.focus(); } });

  // ── Aparición al hacer scroll
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // ── Marquesina y opiniones: se duplican para el desplazamiento infinito (copias ocultas a lectores de pantalla)
  if (!reduce) {
    const mt = $('#marqueeTrack'); if (mt) mt.appendChild(mt.firstElementChild.cloneNode(true));
    document.querySelectorAll('.r-row').forEach(row => [...row.children].forEach(c => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); row.appendChild(k); }));
  }

  // ── Foto del hero con leve inclinación 3D al mover el mouse
  const hv = $('#heroVisual'), hp = $('#heroPhoto');
  if (hv && !reduce && matchMedia('(pointer:fine)').matches) {
    hv.addEventListener('pointermove', e => {
      const r = hv.getBoundingClientRect();
      hp.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 8 + 'deg');
      hp.style.setProperty('--rx', ((e.clientY - r.top) / r.height - .5) * -8 + 'deg');
    });
    hv.addEventListener('pointerleave', () => { hp.style.setProperty('--ry', '0deg'); hp.style.setProperty('--rx', '0deg'); });
  }

  // ═══ ARMA TU PEDIDO ═══
  // Paquetes al vacío: los pone generar.mjs a partir de las tarjetas de la página Al vacío, para tenerlos en todas las páginas
  const PAQUETES = [{"id":"tradicional","nombre":"Tradicional","precio":30000},{"id":"picante","nombre":"Picante","precio":30000},{"id":"rustico","nombre":"Rústico","precio":30000},{"id":"agridulce","nombre":"Agridulce","precio":30000},{"id":"argentino","nombre":"Argentino","precio":30000}];
  const cards = [...document.querySelectorAll('.flavor')];
  let cart = {};
  // Productos del menú: { id, nombre, det, precio, cantidad, partes: [{pos_id, sabores, salsas}], nota }
  let comida = [];
  // El pedido vive en el navegador: es el mismo en todas las páginas y pestañas
  const leerPedido = () => {
    cart = {}; comida = [];
    try { const x = JSON.parse(localStorage.getItem('papachoz-pedido') || '{}') || {}; PAQUETES.forEach(p => { if (x[p.id] > 0) cart[p.id] = x[p.id]; }); } catch (e) {}
    try { const x = JSON.parse(localStorage.getItem('papachoz-comida') || '[]'); if (Array.isArray(x)) comida = x.filter(l => l && l.id && l.cantidad > 0 && l.precio > 0 && Array.isArray(l.partes)); } catch (e) {}
  };
  leerPedido();
  const save = () => { try { localStorage.setItem('papachoz-pedido', JSON.stringify(cart)); localStorage.setItem('papachoz-comida', JSON.stringify(comida)); } catch (e) {} };
  const vaciar = () => { cart = {}; comida = []; save(); render(); };
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  // Precio de cada chorizo al vacío según cuántos lleva. La app cobra con la misma tabla (precioMayor): si cambia allá, cambiarla aquí
  const cadaChorizo = n => (n >= 100 ? 4000 : n >= 50 ? 4250 : n >= 12 ? 4500 : 5000);
  // Todo el pedido: paquetes al vacío y productos del menú
  const totales = () => {
    let packs = 0, total = 0; const lines = [];
    PAQUETES.forEach(p => { const q = cart[p.id] || 0; if (q > 0) { packs += q; lines.push({ q, nombre: p.nombre, precio: p.precio }); } });
    const chorizos = packs * 6, cada = cadaChorizo(chorizos);
    lines.forEach(l => { total += l.q * Math.min(l.precio, cada * 6); });
    const platos = comida.reduce((n, l) => n + l.cantidad, 0);
    comida.forEach(l => { total += l.cantidad * l.precio; });
    return { packs, platos, unidades: packs + platos, total, lines,
      mayor: chorizos >= 12 ? tr('Precio al por mayor: {n} chorizos a {v} c/u', { n: chorizos, v: money(cada) }) : '',
      cuenta: platos ? plural(packs + platos, tr('producto'), tr('productos')) : plural(packs, tr('paquete'), tr('paquetes')) };
  };

  const bar = $('#orderbar'), obTotal = $('#obTotal'), obSummary = $('#obSummary'), obSend = $('#obSend'), obClear = $('#obClear');
  const navCta = $('#navCta'), navCount = $('#navCount'), toast = $('#toast');
  let toastT;
  const say = msg => { toast.textContent = msg; toast.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('show'), 1600); };

  function render() {
    cards.forEach(c => {
      const q = cart[c.dataset.id] || 0;
      c.classList.toggle('in-cart', q > 0);
      c.querySelector('output').textContent = q;
    });
    document.querySelectorAll('.plato').forEach(p => p.classList.toggle('in-cart', comida.some(l => l.id === p.dataset.id)));
    const t = totales(), { packs, total } = t, lines = t.lines.map(l => `${l.q} x ${l.nombre}`);
    const show = t.unidades > 0;
    if (show) { bar.hidden = false; requestAnimationFrame(() => bar.classList.add('show')); }
    else { bar.classList.remove('show'); setTimeout(() => { if (!bar.classList.contains('show')) bar.hidden = true; }, 450); }
    document.body.classList.toggle('has-order', show);
    document.documentElement.style.setProperty('--bar-h', show ? '96px' : '0px');
    navCta.classList.toggle('has-items', show);
    navCount.textContent = t.unidades;
    navCount.setAttribute('aria-label', tr('{n} en tu pedido', { n: t.cuenta }));
    precio(obTotal, total);
    obSummary.textContent = `${t.mayor ? t.mayor + ' · ' : ''}${t.cuenta} · ${[...comida.map(l => `${l.cantidad} x ${tr(l.nombre)}`), ...t.lines.map(l => `${l.q} x ${tr(l.nombre)}`)].join(', ')}`;
    // El mensaje va siempre en español y en pesos: lo leen el bot y el equipo.
    // Solo paquetes: el bot de WhatsApp reconoce este texto y arma el pedido. Con comida del menú va escrito distinto a propósito,
    // porque el bot leería mal esas líneas.
    const msg = comida.length ? `¡Hola Papachoz! Quiero pedir:\n\n${[...comida.map(l => `${l.cantidad} ${l.nombre}${l.det ? ` (${l.det})` : ''}${l.nota ? ` - ${l.nota}` : ''}`), ...t.lines.map(l => `${plural(l.q, 'paquete', 'paquetes')} al vacío x6 ${l.nombre}`)].join('\n')}\n\nTotal: ${pesos(total)}\n\n¿Me confirman disponibilidad y entrega?` : `¡Hola Papachoz! Quiero hacer este pedido:\n\n${lines.map(l => '• ' + l).join('\n')}\n\nTotal: ${packs} ${packs === 1 ? 'paquete' : 'paquetes'} (${packs * 6} chorizos) = ${pesos(total)}\n\n¿Me confirman disponibilidad y entrega?`;
    obSend.href = `https://wa.me/${WA}?text=${encodeURIComponent(msg)}`;
  }

  const change = (id, d, name) => {
    cart[id] = Math.max(0, Math.min(50, (cart[id] || 0) + d));
    if (!cart[id]) delete cart[id];
    save(); render();
    if (d > 0) say(tr('{p} agregado al pedido', { p: tr(name) }));
  };
  cards.forEach(c => {
    const { id, name } = c.dataset;
    c.querySelector('.add').addEventListener('click', () => { change(id, 1, name); c.querySelector('.plus').focus(); });
    c.querySelector('.plus').addEventListener('click', () => change(id, 1, name));
    c.querySelector('.minus').addEventListener('click', () => { change(id, -1, name); if (!cart[id]) c.querySelector('.add').focus(); });
  });
  obClear.addEventListener('click', () => { vaciar(); say(tr('Pedido vaciado')); });

  // ═══ PEDIDO DIRECTO: datos, entrega y pago (lo recibe app.papachoz.com) ═══
  const API = 'https://app.papachoz.com/api/pedido-web';
  const co = $('#co'), coForm = $('#coForm'), coResumen = $('#coResumen'), coAviso = $('#coAviso'), coEnviar = $('#coEnviar');
  const coNombre = $('#coNombre'), coCel = $('#coCel'), coDir = $('#coDir'), coCon = $('#coCon');
  const coDirBox = $('#coDirBox'), coEfecBox = $('#coEfecBox'), coTransBox = $('#coTransBox'), coDatos = $('#coDatos');
  const coDomRadio = $('#coDomRadio'), coDomTxt = $('#coDomTxt'), coFormBox = $('#coFormBox'), coOk = $('#coOk');
  let estadoPunto = null, ultimoFoco = null;
  const datosGuardados = (() => { try { return JSON.parse(localStorage.getItem('papachoz-datos') || '{}') || {}; } catch (e) { return {}; } })();
  coNombre.value = datosGuardados.nombre || ''; coCel.value = datosGuardados.celular || '';

  const entregaElegida = () => coForm.elements.entrega.value;
  const metodoElegido = () => coForm.elements.metodo.value;
  const domicilioCosto = () => (entregaElegida() === 'domicilio' && estadoPunto && estadoPunto.domicilio ? estadoPunto.costoDomicilio : 0);

  // Una línea del pedido con − y +, para corregir sin salir del formulario
  function filaResumen(titulo, detalle, cambiar) {
    const boton = (txt, d, que) => el('button', { type: 'button', textContent: txt, ariaLabel: tr(que, { p: titulo.replace(/^\d+ × /, '') }), onclick: () => { cambiar(d); save(); render(); if (totales().unidades) pintarEstado(); else cerrarPedido(); } });
    return el('div', { className: 'linea' }, el('span', {}, el('b', { textContent: titulo }), detalle && el('small', { textContent: detalle })), boton('−', -1, 'Quitar uno de {p}'), boton('+', 1, 'Agregar uno de {p}'));
  }

  // QR del banco: para escanear desde otro aparato o guardarlo y subirlo en la app del banco
  function pintarQr(caja, url) {
    const vale = /^https:\/\/[\w-]+\.supabase\.co\/storage\//.test(url || '');
    caja.hidden = !vale;
    caja.replaceChildren(...(vale ? [el('img', { src: url, alt: tr('Código QR para transferir a Papachoz') }),
      el('a', { href: url + '?download=qr-papachoz', textContent: tr('Guardar QR') }),
      el('small', { textContent: tr('Guárdalo y súbelo en la app de tu banco, o escanéalo desde otro celular.') })] : []));
  }

  function pintarEstado() {
    const t = totales(), dom = domicilioCosto(), metodo = metodoElegido();
    coDirBox.hidden = entregaElegida() !== 'domicilio';
    coEfecBox.hidden = metodo !== 'efectivo'; coTransBox.hidden = metodo !== 'transferencia'; $('#coLineaBox').hidden = metodo !== 'enlinea';
    coEnviar.textContent = metodo === 'enlinea' ? tr('Ir a pagar') : tr('Confirmar pedido');
    coResumen.replaceChildren(
      ...comida.map(l => filaResumen(`${l.cantidad} × ${tr(l.nombre)}`, [l.ver || l.det, l.nota].filter(Boolean).join(' · '), d => { l.cantidad = Math.min(50, l.cantidad + d); comida = comida.filter(x => x.cantidad > 0); })),
      ...PAQUETES.filter(p => cart[p.id] > 0).map(p => filaResumen(`${cart[p.id]} × ${tr(p.nombre)}`, tr('Paquete x6 al vacío'), d => { const id = p.id; cart[id] = Math.min(50, cart[id] + d); if (!(cart[id] > 0)) delete cart[id]; })),
      ...(t.mayor ? [el('p', { className: 'nota', textContent: t.mayor })] : []),
      el('b', { textContent: dom ? `${tr('Productos')} ${money(t.total)}\n${tr('Domicilio')} ${money(dom)}\n${tr('Total')} ${money(t.total + dom)}` : `${tr('Total')} ${money(t.total)}` }),
      ...(moneda() === 'COP' ? [] : [el('p', { className: 'nota', textContent: tr('Valor aproximado con la tasa del día. Los pedidos se pagan en pesos colombianos (COP).') })]));
  }
  coForm.addEventListener('change', pintarEstado);

  const bloquear = msg => { coAviso.textContent = msg; coEnviar.disabled = true; };
  async function abrirPedido() {
    if (!totales().unidades) return;
    ultimoFoco = document.activeElement;
    co.hidden = false; document.body.style.overflow = 'hidden';
    coFormBox.hidden = false; coOk.hidden = true;
    coEnviar.textContent = tr('Confirmar pedido'); coEnviar.disabled = true; coAviso.textContent = tr('Revisando el punto…');
    pintarEstado();
    try {
      const r = await fetch(API, { cache: 'no-store' });
      estadoPunto = await r.json();
      if (!r.ok) throw new Error(estadoPunto.error || 'estado');
    } catch (e) {
      bloquear(tr('No pudimos conectar con el punto ahora. Intenta de nuevo o escríbenos por WhatsApp.'));
      return;
    }
    if (!estadoPunto.abierto) { bloquear((idioma === 'es' && estadoPunto.cerrado) || tr('El punto está cerrado en este momento.')); return; }
    coDomRadio.disabled = !estadoPunto.domicilio;
    coDomTxt.textContent = estadoPunto.domicilio ? `${tr('Domicilio en Tunja')} · ${money(estadoPunto.costoDomicilio)}` : tr('Domicilio (no disponible ahora)');
    if (!estadoPunto.domicilio && entregaElegida() === 'domicilio') coForm.elements.entrega[0].checked = true;
    // Sin datos para transferir guardados, solo efectivo (igual que el bot)
    $('#coTransRadio').disabled = !estadoPunto.transferencia;
    if (!estadoPunto.transferencia) coForm.elements.metodo[0].checked = true;
    coDatos.textContent = estadoPunto.transferencia || '';
    pintarQr($('#coQr'), estadoPunto.qr);
    $('#coOptLinea').hidden = !estadoPunto.enLinea;
    if (!estadoPunto.enLinea && metodoElegido() === 'enlinea') coForm.elements.metodo[0].checked = true;
    coAviso.textContent = ''; coEnviar.disabled = false;
    pintarEstado();
    (coNombre.value ? coCel : coNombre).focus();
  }
  function cerrarPedido() {
    co.hidden = true; document.body.style.overflow = '';
    if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
  }
  $('#obWeb').addEventListener('click', abrirPedido);
  $('#coCerrar').addEventListener('click', cerrarPedido);
  $('#coListo').addEventListener('click', cerrarPedido);
  // El recibo no se cierra por tocar afuera: solo con Listo o la ×
  co.addEventListener('click', e => { if (e.target === co && coOk.hidden) cerrarPedido(); });

  // ═══ MI PEDIDO: el último recibo queda en este celular (7 días) para volver a verlo o reclamar ═══
  const miPedido = $('#miPedido'), SEMANA = 7 * 864e5;
  const leerRecibo = () => { try { const r = JSON.parse(localStorage.getItem('papachoz-recibo') || 'null'); return r && /^[0-9A-F]{4}$/.test(r.numero) && Array.isArray(r.lineas) && Date.now() - r.fecha < SEMANA ? r : null; } catch (e) { return null; } };
  const lineasRecibo = () => [...comida.map(l => `${l.cantidad} × ${tr(l.nombre)}${l.det ? ` (${l.ver || l.det})` : ''}`), ...PAQUETES.filter(p => cart[p.id] > 0).map(p => `${cart[p.id]} × ${tr(p.nombre)}, ${tr('paquete x6 al vacío')}`)];
  function guardarRecibo(r) { try { localStorage.setItem('papachoz-recibo', JSON.stringify(r)); } catch (e) {} pintarMiPedido(); }
  function pintarMiPedido() { const r = leerRecibo(); miPedido.hidden = !r; if (r) miPedido.textContent = tr('Mi pedido #{n}', { n: r.numero }); }
  function mostrarRecibo(r, titulo) {
    co.hidden = false; document.body.style.overflow = 'hidden'; coFormBox.hidden = true; coOk.hidden = false;
    $('#coOkTit').textContent = titulo; $('#coNum').textContent = '#' + r.numero;
    const caja = $('#coRecibo'); caja.hidden = false;
    caja.replaceChildren(el('small', { textContent: new Date(r.fecha).toLocaleString(LOC, { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) }),
      ...r.lineas.map(t => el('div', { textContent: String(t) })), el('b', { textContent: `${tr('Total')} ${money(r.total)}` }));
    const txt = $('#coOkTxt'); txt.style.whiteSpace = 'pre-line'; txt.textContent = r.texto || '';
    pintarQr($('#coOkQr'), r.qr);
    $('#coOkWa').hidden = false;
    const wa = t => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
    $('#coConfirma').href = wa(`Hola Papachoz, quiero el recibo de mi pedido #${r.numero}`);
    $('#coReclamo').href = wa(`Hola Papachoz, tengo un reclamo con mi pedido #${r.numero}`);
    $('#coListo').focus();
  }
  miPedido.addEventListener('click', () => { const r = leerRecibo(); if (!r) return pintarMiPedido(); ultimoFoco = miPedido; mostrarRecibo(r, tr('Tu último pedido')); });
  pintarMiPedido();
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !co.hidden) cerrarPedido(); });

  // Lo que responde el punto llega en español: se busca su frase en el idioma de la página
  const FRASES = ['Escribe tu nombre para el pedido.', 'Escribe tu celular de 10 números.', 'Escribe la dirección para el domicilio.', 'Revisa con cuánto vas a pagar.', 'Para pedidos tan grandes escríbenos por WhatsApp.', 'Un producto de tu pedido ya no está disponible. Quítalo e intenta de nuevo.', 'Por ahora solo recogen en el punto.'];
  function errorPunto(msg) {
    const general = tr('No pudimos tomar tu pedido. Escríbenos por WhatsApp.');
    if (!msg || idioma === 'es') return msg || general;
    if (FRASES.includes(msg)) return tr(msg);
    if (/^Con ese valor no alcanza/.test(msg)) return tr('Con ese valor no alcanza para pagar el total.');
    if (/^(Se agotó|No tenemos disponible)/.test(msg)) return tr('Se agotó un sabor de tu pedido. Escoge otro.');
    return general;
  }

  coForm.addEventListener('submit', async e => {
    e.preventDefault();
    const lineas = [...comida.map(l => ({ pos_id: l.id, cantidad: l.cantidad, partes: l.partes, nota: l.nota })),
      ...PAQUETES.filter(p => cart[p.id] > 0).map(p => ({ sabor: p.nombre, cantidad: cart[p.id] }))];
    if (!lineas.length) { coAviso.textContent = tr('Tu pedido está vacío.'); return; }
    const datos = { nombre: coNombre.value, celular: coCel.value, entrega: entregaElegida(), direccion: coDir.value,
      metodo: metodoElegido(), pagasCon: coCon.value, web: coForm.elements.web.value, lineas };
    coEnviar.disabled = true; coEnviar.textContent = tr('Enviando…'); coAviso.textContent = '';
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(datos) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        coAviso.textContent = errorPunto(j.error);
        coEnviar.disabled = !!j.cerrado; coEnviar.textContent = tr('Confirmar pedido');
        return;
      }
      try { localStorage.setItem('papachoz-datos', JSON.stringify({ nombre: datos.nombre, celular: datos.celular })); } catch (er) {}
      // En línea: a la página de Bold. El carrito se conserva hasta saber que el pago quedó
      if (j.url) {
        try { localStorage.setItem('papachoz-pago', j.referencia); localStorage.setItem('papachoz-pago-lineas', JSON.stringify(lineasRecibo())); } catch (er) {}
        location.href = j.url; return;
      }
      const recibo = { numero: j.numero, fecha: Date.now(), total: j.total, lineas: lineasRecibo(), qr: j.qr || '', texto: j.metodo === 'transferencia'
        ? `${tr('Transfiere a:')}\n${j.transferencia}\n\n${tr('Tu pedido entra a la cocina cuando confirmemos el pago.')}`
        : tr('Pagas en efectivo cuando lo recibes.') };
      vaciar(); guardarRecibo(recibo);
      mostrarRecibo(recibo, tr('Pedido recibido'));
      if (j.confirmado) $('#coOkTxt').textContent += '\n\n' + tr('Te enviamos el recibo a tu WhatsApp.');
    } catch (err) {
      coAviso.textContent = tr('No pudimos enviar tu pedido. Revisa tu conexión o escríbenos por WhatsApp.');
      coEnviar.disabled = false; coEnviar.textContent = tr('Confirmar pedido');
    }
  });
  // Al volver de Bold (?pago=1): preguntar a la app si el pago quedó
  async function volverDePagar() {
    const volvio = new URLSearchParams(location.search).has('pago');
    let ref = null; try { ref = localStorage.getItem('papachoz-pago'); } catch (e) {}
    if (!volvio || !ref) return;
    co.hidden = false; document.body.style.overflow = 'hidden';
    coFormBox.hidden = true; coOk.hidden = false;
    const ver = (titulo, num, texto) => { $('#coRecibo').hidden = true; $('#coOkQr').hidden = true; $('#coOkWa').hidden = true; $('#coOkTit').textContent = titulo; $('#coNum').textContent = num; const p = $('#coOkTxt'); p.style.whiteSpace = 'pre-line'; p.textContent = texto; };
    let lineas = []; try { lineas = JSON.parse(localStorage.getItem('papachoz-pago-lineas') || '[]'); } catch (e) {}
    const terminar = () => { try { localStorage.removeItem('papachoz-pago'); localStorage.removeItem('papachoz-pago-lineas'); } catch (e) {} history.replaceState(null, '', location.pathname); };
    ver(tr('Revisando tu pago…'), '', tr('No cierres esta ventana.'));
    const noPago = () => { terminar(); ver(tr('El pago no se aprobó'), '', tr('Tu carrito sigue guardado. Puedes intentar otra vez o elegir otra forma de pago.')); };
    let j = null;
    for (let i = 0; i < 8; i++) {
      j = null;
      try { const r = await fetch(`${API}/pago?ref=${encodeURIComponent(ref)}`, { cache: 'no-store' }); if (r.ok) j = await r.json(); } catch (e) {}
      if (j && (j.estado === 'recibido' || j.estado === 'en_espera')) {
        vaciar(); terminar();
        if (j.estado === 'recibido') { const r = { numero: j.numero, fecha: Date.now(), total: j.total, lineas: Array.isArray(lineas) ? lineas : [], texto: tr('Pagado en línea. Ya entró a la cocina.') }; guardarRecibo(r); mostrarRecibo(r, tr('Pago aprobado, pedido recibido')); }
        else ver(tr('Pago recibido'), '', tr('Pagaste {v}. El equipo te confirma el pedido por WhatsApp. No vuelvas a pagar.', { v: money(j.total) }));
        return;
      }
      if (j && j.estado === 'rechazado') { noPago(); return; }
      await new Promise(ok => setTimeout(ok, 3000));
    }
    // Tras 24 segundos nadie ha pagado ese link: volvió sin pagar
    if (j && j.estado === 'sin_pago') { noPago(); return; }
    ver(tr('Estamos confirmando tu pago'), '', tr('Si ya te descontaron el dinero, no pagues de nuevo: escríbenos por WhatsApp al 321 246 4514.'));
  }

  // ═══ MENÚ DEL PUNTO: productos, precios, sabores y salsas salen de la caja ═══
  function el(tag, props, ...hijos) { const n = Object.assign(document.createElement(tag), props); n.append(...hijos.filter(Boolean)); return n; }
  const cartaLista = $('#cartaLista'), pr = $('#pr'), prForm = $('#prForm'), prPartes = $('#prPartes'), prAviso = $('#prAviso');
  let abiertoPunto = false, carta = [], saboresPunto = [], armando = null, focoCarta = null;
  const GRUPOS = [['Para comer', ['comida', 'promo']], ['Combos', ['combo']], ['Bebidas y adicionales', ['bebida', 'adicional', 'otro']]];
  const fotoDe = p => (/^https:\/\//.test(p.imagen) ? p.imagen : /^\/menu\/[\w-]+\.webp$/.test(p.imagen) ? '/es/img/carta/' + p.imagen.slice(6) : '');
  const opcionDe = (p, i, id) => p.lugares[i] && p.lugares[i].opciones.find(o => o.id === id);
  const sinElecciones = p => p.lugares.every(l => l.opciones.length === 1 && !l.opciones[0].sabores && !l.opciones[0].salsas.length);
  const hayPara = p => p.lugares.every(l => l.opciones.some(o => !o.sabores || saboresPunto.some(s => !s.agotado)));
  const precioDe = (p, partes) => p.precio + partes.reduce((n, e, i) => n + ((opcionDe(p, i, e.pos_id) || {}).recargo || 0), 0);
  const nombreSabor = id => (saboresPunto.find(s => s.id === id) || {}).nombre || '';
  // "Choripán Picante + Coca-Cola 250 ml"; en un producto suelto, solo "Picante, con chimichurri"
  const detalleDe = (p, partes, d = s => s) => partes.map((e, i) => {
    const o = opcionDe(p, i, e.pos_id), salsas = o.salsas.filter(s => e.salsas.includes(s.id)).map(s => d(s.nombre).toLowerCase()).join(` ${d('y')} `);
    const lleva = [e.sabores.map(id => d(nombreSabor(id))).join(', '), salsas && `${d('con')} ${salsas}`].filter(Boolean).join(', ');
    return o.id === p.id ? lleva : [d(o.nombre), lleva].filter(Boolean).join(' ');
  }).filter(Boolean).join(' + ');
  const tituloParte = (p, i) => {
    const l = p.lugares[i], de = p.lugares.filter(x => x.nombre === l.nombre).length, n = p.lugares.slice(0, i + 1).filter(x => x.nombre === l.nombre).length;
    return de > 1 ? tr('{p} {n} de {de}', { p: tr(l.nombre), n, de }) : tr(l.nombre);
  };
  // Lo que falta por elegir, o '' si está completo y disponible
  const faltaEn = (p, partes) => {
    if (partes.length !== p.lugares.length) return tr('Completa lo que lleva {p}.', { p: tr(p.nombre) });
    for (let i = 0; i < partes.length; i++) {
      const o = opcionDe(p, i, partes[i].pos_id), donde = p.lugares.length > 1 ? ` (${tituloParte(p, i)})` : '';
      if (!o) return tr('Falta elegir: {p}.', { p: tituloParte(p, i) });
      const ss = partes[i].sabores.filter(id => saboresPunto.some(s => s.id === id && !s.agotado));
      if (ss.length !== o.sabores) return tr('Elige el sabor de {p}.', { p: tr(o.nombre) + donde });
      if (o.salsas.length && !o.salsas.some(s => partes[i].salsas.includes(s.id))) return tr('Elige qué lleva {p}: {s}.', { p: tr(o.nombre) + donde, s: o.salsas.map(s => tr(s.nombre).toLowerCase()).join(` ${tr('o')} `) });
    }
    return '';
  };
  const limpias = partes => partes.map(e => ({ pos_id: e.pos_id, sabores: e.sabores.filter(Boolean), salsas: e.salsas }));

  function agregarComida(p, partes, cantidad, nota) {
    const clave = JSON.stringify([partes, nota]);
    const ya = comida.find(l => l.id === p.id && JSON.stringify([l.partes, l.nota]) === clave);
    if (ya) ya.cantidad = Math.min(50, ya.cantidad + cantidad);
    else comida.push({ id: p.id, nombre: p.nombre, det: detalleDe(p, partes), ver: detalleDe(p, partes, tr), precio: precioDe(p, partes), cantidad, partes, nota });
    save(); render(); say(tr('{p} agregado al pedido', { p: tr(p.nombre) }));
  }

  const nuevaParte = l => { const o = l.opciones.length === 1 ? l.opciones[0] : null; return { pos_id: o ? o.id : '', sabores: [], salsas: [] }; };
  function pintarProducto() {
    const { p, partes, cantidad } = armando;
    $('#prCant').textContent = cantidad;
    $('#prAgregar').textContent = `${tr('Agregar')} · ${money(precioDe(p, partes) * cantidad)}`;
  }
  const opcion = (tipo, name, marcado, texto, apagado, alCambiar) => el('label', { className: 'opt' },
    el('input', { type: tipo, name, checked: marcado, disabled: apagado, onchange: alCambiar }), el('span', { textContent: texto }));
  const grupo = (titulo, opts) => el('fieldset', {}, el('legend', { textContent: titulo }), el('div', { className: 'opts' }, ...opts));
  // Pinta una parte del producto; al cambiar la opción (p. ej. de choripán a choritaco) se vuelve a pintar solo esa
  function pintarParte(i) {
    const { p, partes } = armando, l = p.lugares[i], e = partes[i], o = opcionDe(p, i, e.pos_id);
    const caja = el('div', { className: p.lugares.length > 1 ? 'parte' : '' });
    if (p.lugares.length > 1) caja.append(el('h4', { textContent: tituloParte(p, i) }));
    if (l.opciones.length > 1) caja.append(grupo(tr('Elige uno'), l.opciones.map(x => opcion('radio', `op${i}`, x.id === e.pos_id, tr(x.nombre) + (x.recargo ? ` (+${money(x.recargo)})` : ''), false, () => {
      partes[i] = { pos_id: x.id, sabores: [], salsas: [] }; prAviso.textContent = ''; pintarParte(i); pintarProducto();
      const f = prPartes.children[i].querySelector('input:checked'); if (f) f.focus();
    }))));
    if (o) {
      for (let k = 0; k < o.sabores; k++) caja.append(grupo(o.sabores > 1 ? tr('Sabor {n} de {de}', { n: k + 1, de: o.sabores }) : tr('Sabor del chorizo'),
        saboresPunto.map(s => opcion('radio', `sa${i}-${k}`, e.sabores[k] === s.id, tr(s.nombre) + (s.agotado ? ` (${tr('agotado')})` : ''), s.agotado, () => { e.sabores[k] = s.id; prAviso.textContent = ''; }))));
      if (o.salsas.length) caja.append(grupo(tr('¿Qué le ponemos? Puedes elegir varias'), o.salsas.map(s => opcion('checkbox', `sl${i}`, e.salsas.includes(s.id), tr(s.nombre), false, ev => {
        e.salsas = ev.target.checked ? [...e.salsas, s.id] : e.salsas.filter(x => x !== s.id); prAviso.textContent = '';
      }))));
    }
    if (prPartes.children[i]) prPartes.children[i].replaceWith(caja); else prPartes.append(caja);
  }
  function abrirProducto(p) {
    focoCarta = document.activeElement;
    armando = { p, partes: p.lugares.map(nuevaParte), cantidad: 1 };
    $('#prTitulo').textContent = tr(p.nombre); $('#prNota').value = ''; prAviso.textContent = '';
    prPartes.replaceChildren(); p.lugares.forEach((_, i) => pintarParte(i)); pintarProducto();
    pr.hidden = false; document.body.style.overflow = 'hidden'; pr.firstElementChild.scrollTop = 0;
    $('#prCerrar').focus();
  }
  function cerrarProducto() { pr.hidden = true; document.body.style.overflow = ''; if (focoCarta) focoCarta.focus({ preventScroll: true }); }
  $('#prCerrar').addEventListener('click', cerrarProducto);
  pr.addEventListener('click', e => { if (e.target === pr) cerrarProducto(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pr.hidden) cerrarProducto(); });
  $('#prMenos').addEventListener('click', () => { armando.cantidad = Math.max(1, armando.cantidad - 1); pintarProducto(); });
  $('#prMas').addEventListener('click', () => { armando.cantidad = Math.min(50, armando.cantidad + 1); pintarProducto(); });
  prForm.addEventListener('submit', e => {
    e.preventDefault();
    const partes = limpias(armando.partes), falta = faltaEn(armando.p, partes);
    if (falta) { prAviso.textContent = falta; return; }
    agregarComida(armando.p, partes, armando.cantidad, $('#prNota').value.trim().replace(/\s+/g, ' '));
    cerrarProducto();
  });

  function pintarCarta(abierto) {
    if (!cartaLista) return;
    const nodos = [];
    if (!abierto) nodos.push(el('p', { className: 'carta-aviso', textContent: tr('El punto está cerrado en este momento. Mira el menú y pide cuando abramos.') }));
    for (const [titulo, cats] of GRUPOS) {
      const ps = carta.filter(p => cats.includes(p.categoria));
      if (!ps.length) continue;
      nodos.push(el('h3', { className: 'grupo', textContent: tr(titulo) }), el('div', { className: 'platos' }, ...ps.map(p => {
        const hay = hayPara(p), foto = fotoDe(p);
        const plato = el('article', { className: 'plato' },
          foto && el('div', { className: 'foto' + (p.categoria === 'bebida' ? ' bebida' : '') }, el('img', { src: foto, alt: '', loading: 'lazy', decoding: 'async', onerror: ev => ev.target.parentElement.remove() })),
          el('div', { className: 'cuerpo' }, el('h4', { textContent: tr(p.nombre) }), p.descripcion && el('p', { textContent: tr(p.descripcion) }),
            precio(el('div', { className: 'precio' }), p.precio),
            el('button', { className: 'add', type: 'button', disabled: !hay, textContent: hay ? tr('Agregar') : tr('Agotado'), ariaLabel: `${hay ? tr('Agregar') : tr('Agotado')}: ${tr(p.nombre)}`,
              onclick: () => (sinElecciones(p) ? agregarComida(p, p.lugares.map(nuevaParte), 1, '') : abrirProducto(p)) })));
        plato.dataset.id = p.id;
        return plato;
      })));
    }
    cartaLista.replaceChildren(...nodos);
  }
  async function cargarCarta() {
    // En las demás páginas solo hace falta para revisar precios de lo que ya está en el pedido
    if (!cartaLista && !comida.length) return;
    try {
      const r = await fetch(API, { cache: 'no-store' }), j = await r.json();
      if (!r.ok || !Array.isArray(j.carta) || !j.carta.length) throw new Error('carta');
      carta = j.carta; saboresPunto = (j.sabores || []).map(x => ({ ...x, nombre: x.nombre.charAt(0).toUpperCase() + x.nombre.slice(1) }));
      abiertoPunto = j.abierto; pintarCarta(abiertoPunto);
      // Lo que quedó guardado de otra visita: con el precio de hoy, y sin lo que ya no se vende
      const antes = comida.length;
      comida = comida.filter(l => { const p = carta.find(x => x.id === l.id); if (!p || faltaEn(p, l.partes)) return false; l.nombre = p.nombre; l.precio = precioDe(p, l.partes); l.det = detalleDe(p, l.partes); l.ver = detalleDe(p, l.partes, tr); return true; });
      if (comida.length < antes) say(tr('Quitamos de tu pedido algo que ya no está disponible'));
      save(); render();
    } catch (e) {
      if (cartaLista) cartaLista.replaceChildren(el('p', { className: 'carta-aviso' }, tr('No pudimos cargar el menú para pedir aquí.') + ' ', el('a', { href: `/${idioma}/menu/`, textContent: tr('Mira la carta') }), ` ${tr('y pídenos por')} `, el('a', { href: `https://wa.me/${WA}?text=${encodeURIComponent('Hola Papachoz! Quiero hacer un pedido')}`, textContent: 'WhatsApp' }), '.'));
    }
  }
  render();
  cargarCarta();
  // Si cambió en otra pestaña o se volvió con Atrás, se muestra lo último (sin tocar un formulario abierto)
  const alDia = () => { leerPedido(); render(); pintarMiPedido(); if (!co.hidden && coOk.hidden) { if (totales().unidades) pintarEstado(); else cerrarPedido(); } };
  addEventListener('storage', e => { if (!e.key || e.key === 'papachoz-pedido' || e.key === 'papachoz-comida') alDia(); });
  addEventListener('pageshow', e => { if (e.persisted) alDia(); });
  // Llegó la tasa del día o cambiaron de moneda: se vuelven a escribir los precios
  addEventListener('papachoz-moneda', () => { render(); if (carta.length) pintarCarta(abiertoPunto); if (armando && !pr.hidden) armando.p.lugares.forEach((_, i) => pintarParte(i)), pintarProducto(); if (!co.hidden && coOk.hidden && totales().unidades) pintarEstado(); });
  volverDePagar();

  $('#year').textContent = new Date().getFullYear();
})();
