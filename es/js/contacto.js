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

// ── Envío del formulario a Supabase
// La llave es la pública (anon) del proyecto: está hecha para ir en la página
const SUPABASE_URL = 'https://dzcgvazlxfqccvlnzlci.supabase.co/rest/v1/Leads';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR6Y2d2YXpseGZxY2N2bG56bGNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUxMDcyNTUsImV4cCI6MjEwMDY4MzI1NX0.IKvJn5EJV-QUKxY723_UKP6I5PQiZRsTyiJ0MbAnpHY';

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
    fecha: new Date().toISOString()
  };

  submitBtn.disabled = true;
  submitBtn.textContent = tr('Enviando…');

  try {
    const res = await fetch(SUPABASE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': 'Bearer ' + SUPABASE_ANON_KEY,
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(payload)
    });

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
