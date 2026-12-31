// Formulario de contacto: guarda la solicitud para el equipo de ventas
const tr = window.PAPACHOZ.t;
// ── Mostrar "Empresa" solo si el tipo de cliente no es "Cliente particular"
const tipoSelect = document.getElementById('f-tipo');
const empresaField = document.getElementById('empresa-field');
const empresaInput = document.getElementById('f-empresa');
function toggleEmpresaField() {
  const esParticular = tipoSelect.value === 'Cliente particular';
  empresaField.hidden = esParticular;
  if (esParticular) empresaInput.value = '';
}
tipoSelect.addEventListener('change', toggleEmpresaField);
toggleEmpresaField();

// ── "Todos" desmarca/marca los demás productos
const prodTodos = document.getElementById('f-prod-todos');
const prodChecks = document.querySelectorAll('input[name="productos"]:not(#f-prod-todos)');
if (prodTodos) {
  prodTodos.addEventListener('change', () => {
    if (prodTodos.checked) prodChecks.forEach(c => c.checked = false);
  });
  prodChecks.forEach(c => c.addEventListener('change', () => {
    if (c.checked) prodTodos.checked = false;
  }));
}

// ── Envío del formulario: lo recibe la app (Solicitudes de la web) y le avisa a gerencia
const API_CONTACTO = 'https://app.papachoz.com/api/contacto';
// Lo que puede contestar la app, en el idioma de la página
const AVISOS = {
  'Escribe tu nombre.': tr('Escribe tu nombre.'),
  'Revisa tu número de WhatsApp.': tr('Revisa tu número de WhatsApp.'),
  'Revisa tu correo.': tr('Revisa tu correo.'),
  'Recibimos muchos intentos seguidos. Espera unos minutos o escríbenos por WhatsApp.': tr('Recibimos muchos intentos seguidos. Espera unos minutos o escríbenos por WhatsApp.')
};

const leadForm = document.getElementById('leadForm');
const submitBtn = document.getElementById('f-submit');
const statusBox = document.getElementById('f-status');

function showStatus(msg, ok) {
  statusBox.textContent = msg;
  statusBox.className = 'cf-estado ' + (ok ? 'ok' : 'err');
}

leadForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  statusBox.textContent = '';

  const productos = Array.from(document.querySelectorAll('input[name="productos"]:checked')).map(c => c.value);
  const volumen = leadForm.querySelector('input[name="volumen"]:checked');

  if (!leadForm.checkValidity() || productos.length === 0 || !volumen) {
    leadForm.reportValidity();
    if (productos.length === 0) showStatus(tr('Selecciona al menos un producto de interés.'), false);
    return;
  }

  const payload = {
    nombre: leadForm.nombre.value.trim(),
    empresa: leadForm.empresa.value.trim() || null,
    whatsapp: leadForm.whatsapp.value.trim(),
    email: leadForm.email.value.trim(),
    ciudad: leadForm.ciudad.value.trim(),
    tipo_cliente: leadForm.tipo_cliente.value,
    productos_interes: productos.join(', '),
    volumen_estimado: volumen.value,
    mensaje: leadForm.mensaje.value.trim() || null,
    origen: 'Sitio web - /contacto' + (window.PAPACHOZ.idioma === 'es' ? '' : ` (${window.PAPACHOZ.idioma})`),
    web: leadForm.web.value
  };

  submitBtn.disabled = true;
  submitBtn.textContent = tr('Enviando…');

  try {
    const res = await fetch(API_CONTACTO, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (res.status === 400 || res.status === 429) {
      // Un dato mal escrito o demasiados intentos: se le dice cuál
      const r = await res.json().catch(() => ({}));
      showStatus(AVISOS[r.error] || tr('No pudimos enviar tu solicitud. Escríbenos directo por WhatsApp mientras lo solucionamos.'), false);
      return;
    }
    if (!res.ok) throw new Error('HTTP ' + res.status);

    leadForm.reset();
    showStatus(tr('¡Gracias! Tu solicitud fue enviada. Un asesor de Papachoz te contactará en menos de 24 horas.'), true);
  } catch (err) {
    console.error(err);
    showStatus(tr('No pudimos enviar tu solicitud. Escríbenos directo por WhatsApp mientras lo solucionamos.'), false);
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = tr('Enviar Solicitud');
  }
});
