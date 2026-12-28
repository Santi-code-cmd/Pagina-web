// Arma las páginas de papachoz.com en español, inglés, francés, portugués y alemán. Uso, desde la raíz del repositorio: node _fuente/generar.mjs
// Se edita aquí (plantilla.html, secciones/, sitio.js) y en es/css y es/js/{contacto,voz}.js; los index.html se generan.
// Se escribe en español; las traducciones están en _fuente/textos.json. Si falta alguna, se avisa y no se genera nada.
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

// ── Idiomas
const IDIOMAS = [
  { id: "es", nombre: "Español", local: "es_CO", moneda: "COP" },
  { id: "en", nombre: "English", local: "en_US", moneda: "USD" },
  { id: "fr", nombre: "Français", local: "fr_FR", moneda: "EUR" },
  { id: "pt", nombre: "Português", local: "pt_BR", moneda: "BRL" },
  { id: "de", nombre: "Deutsch", local: "de_DE", moneda: "EUR" },
];
const TEXTOS = JSON.parse(leer("textos.json"));
const faltan = new Set();
// Nombres, marcas, cifras y signos quedan igual en todos los idiomas
const IGUAL = /^([^\p{L}]*|Papa|choz|PAPACHOZ|Papachoz|WhatsApp|Instagram|Facebook|TikTok|@[\w.]+|[A-Z][A-Z0-9]|x6|Leonardo Gómez|Santiago Gómez|Leonardo (&amp;|&) Santiago Gómez|Tunja|Ruta 55|Ing\. Mobiltek|Lina Santana|Laura Pinilla|Karen Marcela Téllez|Mariana Pacheco|Adrian Gómez Parra|Alex Garzón Téllez|Tulia Téllez|Choripán|Pancho|Choritaco|Tunja · Boyacá|(Coca-Cola (Original|Zero)|Quatro|Agua San Luis) \d+ ml|(\{\{\w+\}\}\s*)+)$/u;
const tr = (txt, l) => {
  if (l.id === "es" || IGUAL.test(txt)) return txt;
  const x = TEXTOS[txt]?.[l.id];
  if (!x) { faltan.add(txt); return txt; }
  return x;
};
// Textos del menú que llegan de la caja: si agregan un producto nuevo, sale en español hasta traducirlo en textos.json
const DEL_MENU = Object.keys(TEXTOS).filter((k) => TEXTOS[k].menu);
const pesos = (n, l) => (l.id === "es" ? "$" + n.toLocaleString("es-CO") : "COP " + n.toLocaleString(l.local.replace("_", "-")));

// Traduce lo que se lee (textos y atributos) sin tocar etiquetas, programas ni datos
function traducir(html, l) {
  return html.split(/(<!--[\s\S]*?-->|<(script|style)\b[\s\S]*?<\/\2>|<[^>]+>)/).reduce((r, p, i) => {
    if (i % 3 === 2) return r;
    if (i % 3 === 1) return r + (/^<(!--|script|style)/.test(p) ? p : p.replace(/ (alt|aria-label|placeholder|title)="([^"]+)"/g, (m, a, v) => ' ' + a + '="' + tr(v, l).replace(/"/g, "&quot;") + '"')
      .replace(/ href="\/es\/(?!css|js|img|audio|favicon|og|menu\/img)/, ' href="/' + l.id + "/"));
    const t = p.trim().replace(/\s+/g, " ");
    if (!t) return r + p;
    // Los precios quedan marcados para mostrarlos en la moneda de cada persona
    const solo = /^\$\d{1,3}(\.\d{3})+$/.test(t);
    const texto = tr(t, l).replace(/\$(\d{1,3}(?:\.\d{3})+)/g, (m, n) => { const v = Number(n.replace(/\./g, "")); return '<span data-cop="' + v + '"' + (solo ? "" : ' data-linea="1"') + ">" + pesos(v, l) + "</span>"; });
    return r + p.match(/^\s*/)[0] + texto + p.match(/\s*$/)[0];
  }, "");
}

const JS = { "sitio.js": sitio, "contacto.js": leer("js/contacto.js", ES), "voz.js": leer("js/voz.js", ES), "moneda.js": leer("js/moneda.js", ES) };
// Frases que usan los programas: tr('...'), más las que pasan por una lista
const clavesJs = [...new Set([...(sitio + JS["contacto.js"]).matchAll(/(?<![\w.])(?:tr|d)\('([^']+)'/g)].map((m) => m[1]).concat(
  ["Quitar uno de {p}", "Agregar uno de {p}", "Para comer", "Combos", "Bebidas y adicionales"], [...sitio.match(/const FRASES = \[(.*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]), paquetes.map((p) => p.nombre), DEL_MENU))];
const archivosTextos = Object.fromEntries(IDIOMAS.slice(1).map((l) => [l.id, "window.TEXTOS=" + JSON.stringify(Object.fromEntries(clavesJs.map((k) => [k, tr(k, l)]))) + ";\n"]));

// La versión cambia con el contenido, para que nadie se quede con un archivo viejo guardado
const v = createHash("sha256").update(Object.values(JS).join("") + Object.values(archivosTextos).join("") + ["css/sitio.css", "css/idiomas.css"].map((f) => leer(f, ES)).join("")).digest("hex").slice(0, 10);
const plantilla = leer("plantilla.html"), menu = leer("menu.html"), cambiador = leer("idiomas.html").trimEnd();
const llenar = (html, datos) => html.replace(/\{\{(\w+)\}\}/g, (m, k) => { if (!(k in datos)) throw new Error("Falta " + k); return datos[k]; });
const alternos = (ruta) => [...IDIOMAS.map((x) => [x.id, x.id]), ["x-default", "es"]].map(([h, id]) => '<link rel="alternate" hreflang="' + h + '" href="https://papachoz.com/' + id + "/" + ruta + '">').join("\n");
const comunes = (ruta, l) => ({
  idioma: l.id, local: l.local, v, url: "https://papachoz.com/" + l.id + "/" + ruta, alternos: alternos(ruta),
  textos: l.id === "es" ? "" : '<script src="/es/js/textos-' + l.id + ".js?v=" + v + '"></script>\n',
  cambiador: llenar(traducir(cambiador, l), { IDIOMA: l.id.toUpperCase(), MONEDA: l.moneda, enlaces: IDIOMAS.map((x) => '    <a href="/' + x.id + "/" + ruta + '" lang="' + x.id + '" hreflang="' + x.id + '" data-idioma="' + x.id + '"' + (x === l ? ' aria-current="true"' : "") + ">" + x.nombre + "</a>").join("\n") }),
});

const salida = [];
for (const l of IDIOMAS) {
  for (const p of PAGINAS) {
    const inicio = p.ruta === "";
    let contenido = p.secciones.map((s) => leer("secciones/" + s + ".html").trim()).join("\n\n");
    // Cada página tiene un título principal: el de su primera sección
    if (!inicio) contenido = contenido.replace(/<h2( class="h2[\s\S]*?)<\/h2>/, "<h1$1</h1>");
    const google = leer("datos-google.html").trim().replace(/("description": ")([^"]+)/, (m, a, t) => a + tr(t, l)).replace("https://papachoz.com/es/\"", "https://papachoz.com/" + l.id + '/"');
    salida.push([l.id + "/" + p.ruta + "index.html", llenar(traducir(plantilla, l), {
      ...comunes(p.ruta, l), titulo: tr(p.titulo, l), descripcion: tr(p.descripcion, l), clase: inicio ? "inicio" : "pagina", contenido: traducir(contenido, l),
      nav: PAGINAS.map((x) => '        <li><a href="/' + l.id + "/" + x.ruta + '"' + (x === p ? ' aria-current="page"' : "") + ">" + tr(x.nav, l) + "</a></li>").join("\n"),
      extraCabeza: inicio ? '<link rel="preload" as="image" href="/es/img/hero.webp" type="image/webp">\n<script>{const r=' + JSON.stringify(ANTES) + '[location.hash.slice(1)];if(r)location.replace("/' + l.id + '/"+r);}</script>\n' + google : "",
      // La voz está grabada solo en español
      extraPie: inicio && l.id === "es" ? leer("voz.html").trim() : "",
      scripts: [...(inicio && l.id === "es" ? ["voz.js"] : []), ...(p.scripts || [])].map((s) => '<script src="/es/js/' + s + "?v=" + v + '"></script>').join("\n"),
    })]);
  }
  salida.push([l.id + "/menu/index.html", llenar(traducir(menu, l), { ...comunes("menu/", l), titulo: tr("Carta Papachoz", l) })]);
}
if (faltan.size) {
  console.error("Faltan " + faltan.size + " textos por traducir en _fuente/textos.json:\n" + [...faltan].map((x, i) => i + 1 + "\t" + x).join("\n"));
  if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify([...faltan]));
  process.exit(1);
}
const RAIZ = new URL("../", F);
for (const [f, s] of salida) escribir(f, s, RAIZ);
escribir("js/sitio.js", sitio);
for (const [id, s] of Object.entries(archivosTextos)) escribir("js/textos-" + id + ".js", s);
escribir("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${[...PAGINAS.map((p) => p.ruta), "menu/"].flatMap((r) => IDIOMAS.map((l) => "  <url><loc>https://papachoz.com/" + l.id + "/" + r + "</loc>" + IDIOMAS.map((x) => '<xhtml:link rel="alternate" hreflang="' + x.id + '" href="https://papachoz.com/' + x.id + "/" + r + '"/>').join("") + "<changefreq>" + (r ? "monthly" : "weekly") + "</changefreq><priority>" + (r ? "0.8" : "1.0") + "</priority></url>")).join("\n")}
</urlset>
`, RAIZ);
console.log("Listas " + salida.length + " páginas en " + IDIOMAS.length + " idiomas · versión " + v);
