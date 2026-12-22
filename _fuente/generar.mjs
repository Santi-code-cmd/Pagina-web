// Arma las páginas de papachoz.com. Uso, desde la raíz del repositorio: node _fuente/generar.mjs
// Se edita aquí (plantilla.html, secciones/, sitio.js) y en es/css y es/js/{contacto,voz}.js; los index.html de es/ se generan.
import fs from "node:fs";
import { createHash } from "node:crypto";

const F = new URL("./", import.meta.url);
const ES = new URL("../es/", F);
const leer = (f, base = F) => fs.readFileSync(new URL(f, base), "utf8").replace(/\r\n/g, "\n");
const escribir = (f, s, base = ES) => { const u = new URL(f, base); fs.mkdirSync(new URL("./", u), { recursive: true }); fs.writeFileSync(u, s); };

// ruta, nombre en el menú de arriba, título para Google, descripción y secciones
const PAGINAS = [
  { ruta: "", nav: "Inicio", titulo: "Papachoz — Chorizos Artesanales · Tunja, Boyacá", descripcion: "Chorizos artesanales hechos a mano en Tunja, Boyacá. Recetas propias, ingredientes frescos y sabores únicos. Pide en la web o por WhatsApp.", secciones: ["inicio", "accesos", "final"] },
  { ruta: "pedir/", nav: "Menú", titulo: "Menú y pedidos — Papachoz, Tunja", descripcion: "Pide choripán, pancho, choritaco, combos y bebidas de Papachoz. Recoge en el punto o pide a domicilio en Tunja.", secciones: ["pedir"] },
  { ruta: "al-vacio/", nav: "Al vacío", titulo: "Chorizo al vacío x6 — Papachoz", descripcion: "Paquetes de 6 chorizos artesanales empacados al vacío, en cinco sabores: Tradicional, Picante, Rústico, Agridulce y Argentino.", secciones: ["al-vacio"] },
  { ruta: "como-pedir/", nav: "Cómo pedir", titulo: "Cómo pedir — Papachoz", descripcion: "Pide en tres pasos en la web o por WhatsApp. Precios, preparación, mezclas de sabores y preguntas frecuentes.", secciones: ["como-pedir", "preguntas"] },
  { ruta: "nosotros/", nav: "Nosotros", titulo: "Nuestra historia — Papachoz, Tunja", descripcion: "La historia de Leonardo y Santiago Gómez y su chorizo artesanal hecho a mano en Tunja, Boyacá.", secciones: ["historia", "beneficios", "galeria"] },
  { ruta: "opiniones/", nav: "Opiniones", titulo: "Opiniones de clientes — Papachoz", descripcion: "Lo que dicen quienes ya probaron los chorizos artesanales de Papachoz en Tunja, Boyacá.", secciones: ["opiniones"] },
  { ruta: "mayoristas/", nav: "Mayoristas", titulo: "Chorizo artesanal al por mayor — Papachoz", descripcion: "Chorizo artesanal para restaurantes y negocios de Tunja y Boyacá, con precios especiales al por mayor.", secciones: ["mayoristas"] },
  { ruta: "contacto/", nav: "Contacto", titulo: "Contacto y cotizaciones — Papachoz", descripcion: "Cotiza tu pedido de chorizo artesanal Papachoz. Un asesor te contacta por WhatsApp, llamada o correo.", secciones: ["contacto"], scripts: ["contacto.js"] },
];

// Direcciones viejas (papachoz.com/es/#sabores) que ya están compartidas: llevan a la página nueva
const ANTES = { carta: "pedir/", sabores: "al-vacio/", productos: "al-vacio/", "como-pedir": "como-pedir/", preguntas: "como-pedir/#preguntas", historia: "nosotros/", sobre: "nosotros/", beneficios: "nosotros/#beneficios", galeria: "nosotros/#galeria", opiniones: "opiniones/", testimonios: "opiniones/", mayoristas: "mayoristas/" };

const paquetes = [...leer("secciones/al-vacio.html").matchAll(/data-id="([^"]+)" data-name="([^"]+)" data-price="(\d+)"/g)].map(([, id, nombre, precio]) => ({ id, nombre, precio: Number(precio) }));
if (!paquetes.length) throw new Error("No encontré los paquetes en secciones/al-vacio.html");
const sitio = leer("sitio.js").replace("__PAQUETES__", () => JSON.stringify(paquetes));
escribir("js/sitio.js", sitio);

// La versión cambia con el contenido, para que nadie se quede con un archivo viejo guardado
const v = createHash("sha256").update(sitio + ["css/sitio.css", "js/contacto.js", "js/voz.js"].map((f) => leer(f, ES)).join("")).digest("hex").slice(0, 10);
const plantilla = leer("plantilla.html");

for (const p of PAGINAS) {
  const inicio = p.ruta === "";
  let contenido = p.secciones.map((s) => leer(`secciones/${s}.html`).trim()).join("\n\n");
  // Cada página tiene un título principal: el de su primera sección
  if (!inicio) contenido = contenido.replace(/<h2( class="h2[\s\S]*?)<\/h2>/, "<h1$1</h1>");
  const datos = {
    titulo: p.titulo, descripcion: p.descripcion, url: "https://papachoz.com/es/" + p.ruta, clase: inicio ? "inicio" : "pagina", v, contenido,
    nav: PAGINAS.map((x) => `        <li><a href="/es/${x.ruta}"${x === p ? ' aria-current="page"' : ""}>${x.nav}</a></li>`).join("\n"),
    extraCabeza: inicio ? `<link rel="preload" as="image" href="/es/img/hero.webp" type="image/webp">\n<script>{const r=${JSON.stringify(ANTES)}[location.hash.slice(1)];if(r)location.replace("/es/"+r);}</script>\n${leer("datos-google.html").trim()}` : "",
    extraPie: inicio ? leer("voz.html").trim() : "",
    scripts: [...(inicio ? ["voz.js"] : []), ...(p.scripts || [])].map((s) => `<script src="/es/js/${s}?v=${v}"></script>`).join("\n"),
  };
  const html = plantilla.replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in datos)) throw new Error("Falta " + k); return datos[k]; });
  escribir(p.ruta + "index.html", html);
}
escribir("../sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...PAGINAS.map((p) => p.ruta), "menu/"].map((r) => `  <url><loc>https://papachoz.com/es/${r}</loc><changefreq>${r ? "monthly" : "weekly"}</changefreq><priority>${r ? "0.8" : "1.0"}</priority></url>`).join("\n")}
</urlset>
`);
console.log(`Listas ${PAGINAS.length} páginas · versión ${v}`);
