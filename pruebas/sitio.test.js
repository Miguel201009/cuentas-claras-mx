// Pruebas de todo el sitio: portada, buscador, enlaces internos, sitemap y robots. Correr: node pruebas/sitio.test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const B = require("../assets/buscador.js");

const raiz = path.join(__dirname, "..");
const BASE = "https://miguel201009.github.io/cuentas-claras-mx/";
const SECCIONES = ["trabajo", "impuestos", "dinero", "retiro", "vivienda", "tramites", "auto", "casa", "familia", "negocio"];
const leer = rel => fs.readFileSync(path.join(raiz, rel), "utf8");

// Todas las páginas: cada carpeta con index.html, sin assets ni pruebas.
function paginas(dir = "") {
  const lista = fs.existsSync(path.join(raiz, dir, "index.html")) ? [dir ? dir + "/" : ""] : [];
  for (const d of fs.readdirSync(path.join(raiz, dir), { withFileTypes: true })) {
    if (!d.isDirectory() || d.name.startsWith(".") || ["assets", "pruebas", "node_modules"].includes(d.name)) continue;
    lista.push(...paginas(dir ? dir + "/" + d.name : d.name));
  }
  return lista;
}
const todas = paginas().sort();
const herramientas = todas.filter(p => p.split("/").length >= 3); // seccion/herramienta/ y seccion/tema/estado/
assert.ok(todas.includes("") && todas.includes("aviso-legal/"), "portada y aviso legal");
for (const s of SECCIONES) assert.ok(todas.includes(s + "/"), `falta el índice de ${s}`);
for (const p of ["trabajo/sueldo-neto/", "trabajo/prima-de-antiguedad/", "trabajo/aguinaldo-pensionados/",
  "trabajo/aguinaldo-gobierno/", "trabajo/cuando-pagan-el-aguinaldo/", "trabajo/salario-minimo-2027/", "trabajo/dias-festivos-2027/",
  "dinero/buen-fin/", "familia/pension-bienestar-adultos-mayores/", "familia/pension-mujeres-bienestar/",
  "familia/beca-benito-juarez/", "familia/beca-rita-cetina/", "impuestos/aguinaldo-isr/", "trabajo/uma-2027/",
  "impuestos/calculadora-iva/", "dinero/interes-compuesto/", "dinero/credito-automotriz/",
  "vivienda/credito-hipotecario-bancos/", "vivienda/puntos-infonavit/", "vivienda/fovissste/",
  "retiro/aportaciones-voluntarias/", "retiro/pension-viudez-imss/", "retiro/modalidad-40/", "trabajo/incapacidad-imss/",
  "trabajo/liquidacion-despido-injustificado/", "trabajo/nomina-semanal-quincenal/", "impuestos/honorarios/",
  "impuestos/plataformas-digitales/", "impuestos/deducciones-personales/", "negocio/cuotas-imss-patron/",
  "negocio/facturar-por-primera-vez/", "casa/tarifa-agua/", "familia/acta-de-nacimiento/", "tramites/cartilla-militar/",
  "tramites/carta-de-no-antecedentes/", "tramites/e-firma-sat/", "dinero/tarjeta-de-credito-pago-minimo/",
  "dinero/remesas/", "trabajo/salario-minimo-frontera/", "auto/tenencia/", "auto/tenencia/estado-de-mexico/",
  "auto/tenencia/ciudad-de-mexico/", "auto/tenencia/jalisco/", "auto/tenencia/veracruz/", "auto/tenencia/puebla/",
  "auto/tenencia/guanajuato/", "auto/tenencia/nuevo-leon/", "auto/tenencia/chiapas/", "auto/tenencia/michoacan/",
  "auto/tenencia/oaxaca/", "auto/tenencia/chihuahua/", "auto/tenencia/guerrero/",
  "auto/tenencia/baja-california/", "auto/tenencia/tamaulipas/", "auto/tenencia/coahuila/",
  "auto/tenencia/hidalgo/", "auto/tenencia/sinaloa/", "auto/tenencia/sonora/",
  "auto/tenencia/san-luis-potosi/", "auto/tenencia/tabasco/", "auto/tenencia/yucatan/",
  "auto/tenencia/queretaro/", "auto/tenencia/morelos/", "auto/tenencia/quintana-roo/",
  "auto/tenencia/durango/", "auto/tenencia/zacatecas/", "auto/tenencia/aguascalientes/",
  "auto/tenencia/nayarit/", "auto/tenencia/tlaxcala/", "auto/tenencia/campeche/",
  "auto/tenencia/baja-california-sur/", "auto/tenencia/colima/", "tramites/licencia/", "tramites/licencia/estado-de-mexico/",
  "tramites/licencia/ciudad-de-mexico/", "tramites/licencia/jalisco/", "tramites/licencia/veracruz/",
  "tramites/licencia/puebla/", "tramites/licencia/guanajuato/", "tramites/licencia/nuevo-leon/",
  "tramites/licencia/chiapas/", "tramites/licencia/michoacan/", "tramites/licencia/oaxaca/",
  "tramites/licencia/chihuahua/", "tramites/licencia/guerrero/", "tramites/licencia/baja-california/",
  "tramites/licencia/tamaulipas/", "tramites/licencia/coahuila/", "tramites/licencia/hidalgo/",
  "tramites/licencia/sinaloa/", "tramites/licencia/sonora/", "tramites/licencia/san-luis-potosi/",
  "tramites/licencia/tabasco/", "tramites/licencia/yucatan/", "tramites/licencia/queretaro/"]) assert.ok(todas.includes(p), `falta ${p}`);
assert.strictEqual(herramientas.length, 128, "128 calculadoras y guías");

// ---------- Reglas para cada página ----------
const titulos = new Map();
for (const p of todas) {
  const rel = p + "index.html";
  const html = leer(rel);
  assert.ok(html.startsWith("<!doctype html>") && html.includes('<html lang="es-MX">'), `${rel}: doctype y lang`);
  assert.ok(html.includes('name="viewport"'), `${rel}: viewport`);
  const titulo = (html.match(/<title>([^<]+)<\/title>/) || [])[1];
  assert.ok(titulo, `${rel}: título`);
  assert.ok(!titulos.has(titulo), `${rel}: título repetido con ${titulos.get(titulo)}`);
  titulos.set(titulo, rel);
  if (p !== "aviso-legal/") {
    assert.ok(/<meta name="description" content="[^"]{50,}">/.test(html), `${rel}: descripción`);
    assert.ok(/sitio independiente/i.test(html), `${rel}: aviso de sitio independiente`);
    assert.ok(/No guardamos tus datos/.test(html), `${rel}: no guardamos tus datos`);
    assert.ok(html.includes("aviso-legal/"), `${rel}: enlace al aviso legal`);
  }
  assert.ok(!html.includes("—"), `${rel}: sin guiones largos`);
  assert.ok(!/<input[^>]+(curp|rfc|password|contrase)/i.test(html), `${rel}: no pide datos personales`);
  assert.ok(!/<form[^>]+action=/i.test(html), `${rel}: ningún formulario envía datos`);
  assert.ok(!/(fetch\(|XMLHttpRequest|sendBeacon|localStorage|document\.cookie)/.test(html), `${rel}: nada sale del navegador`);
  assert.ok(!/netlify\.app/.test(html), `${rel}: dominio viejo`);
  // Scripts sin dependencias externas
  for (const [, src] of html.matchAll(/<script[^>]+src="([^"]+)"/g)) {
    assert.ok(!/^(https?:)?\/\//.test(src), `${rel}: script externo ${src}`);
  }
  // Enlaces y recursos internos: relativos y que existan
  for (const [, url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|data:|#|mailto:|tel:)/.test(url) || /['+$]/.test(url)) continue;
    assert.ok(!url.startsWith("/"), `${rel}: ruta absoluta ${url}`);
    const destino = path.join(raiz, p, url.split("#")[0].split("?")[0]);
    const existe = url.endsWith("/") || url === "./" ? fs.existsSync(path.join(destino, "index.html")) : fs.existsSync(destino);
    assert.ok(existe, `${rel}: no existe ${url}`);
  }
}

// ---------- Portada ----------
const portada = leer("index.html");
assert.ok(!/pr[oó]ximamente/i.test(portada), "portada: ya no dice Próximamente");
const enlacesPortada = new Set([...portada.matchAll(/href="([^"]+)"/g)].map(m => m[1]));
for (const s of SECCIONES) assert.ok(enlacesPortada.has(s + "/"), `portada: falta el índice ${s}/`);
for (const h of herramientas) assert.ok(enlacesPortada.has(h), `portada: falta ${h}`);
assert.strictEqual((portada.match(/data-seccion="/g) || []).length, 10, "portada: 10 secciones");
assert.strictEqual((portada.match(/<li data-k="/g) || []).length, herramientas.length, "portada: una entrada por herramienta");
assert.ok(portada.includes('src="assets/buscador.js"'), "portada: carga el buscador");
assert.ok(/<form class="buscar" id="buscador" role="search" hidden>/.test(portada), "portada: sin JavaScript el buscador no aparece");

// ---------- Buscador ----------
assert.strictEqual(B.normalizar("¿Cuánto me TOCA de Aguinaldo?"), "cuanto me toca de aguinaldo");
assert.strictEqual(B.normalizar("e.firma"), "e firma");
assert.deepStrictEqual(B.palabras("¿Cuánto me toca de aguinaldo 2026?"), ["toca", "aguinaldo"]);
assert.deepStrictEqual(B.formas("pensiones"), ["pensiones", "pension", "pensione"]);
const mini = ["Dinero y ahorro CETES vs. banco", "Trámites Credencial para votar del INE", "Familia Pensión alimenticia"];
assert.deepStrictEqual(B.buscar(mini, "ine").indices, [1], "ine no encuentra dinero");
assert.deepStrictEqual(B.buscar(mini, "pensiones").indices, [2], "plural");
assert.deepStrictEqual(B.buscar(mini, "cet").indices, [0], "inicio de palabra");
assert.strictEqual(B.buscar(mini, "").modo, "vacia");
assert.strictEqual(B.buscar(mini, "  ¿de la?  ").modo, "vacia", "solo palabras vacías");
assert.deepStrictEqual(B.buscar(mini, "credencial banco"), { modo: "alguna", indices: [0, 1], palabras: ["credencial", "banco"] });
assert.strictEqual(B.buscar(mini, "zzzz").modo, "ninguna");

// El buscador con las entradas reales de la portada: texto de la sección + texto visible + palabras extra.
const entradas = [];
for (const [, nombre, cuerpo] of portada.matchAll(/data-seccion="([^"]+)">([\s\S]*?)<\/ul>/g)) {
  for (const [, k, li] of cuerpo.matchAll(/<li data-k="([^"]*)">([\s\S]*?)<\/li>/g)) {
    entradas.push({ href: li.match(/href="([^"]+)"/)[1], texto: nombre + " " + li.replace(/<[^>]+>/g, " ") + " " + k });
  }
}
assert.strictEqual(entradas.length, herramientas.length);
const textos = entradas.map(e => e.texto);
const hrefs = q => B.buscar(textos, q).indices.map(i => entradas[i].href);
const casos = {
  "aguinaldo": "trabajo/aguinaldo/",
  "cuánto me toca de aguinaldo": "trabajo/aguinaldo/",
  "liquidación": "trabajo/finiquito/",
  "RFC": "impuestos/rfc/",
  "saldo a favor": "impuestos/declaracion-anual/",
  "resico": "impuestos/resico/",
  "cetes": "dinero/cetes-vs-bancos/",
  "afore": "retiro/afore/",
  "infonavit": "vivienda/credito-infonavit/",
  "INE": "tramites/ine/",
  "pasaporte": "tramites/pasaporte/",
  "hoy no circula": "auto/verificacion/",
  "recibo de luz": "casa/recibo-de-luz/",
  "gas": "casa/gas-lp/",
  "becas": "familia/becas/",
  "pensión alimenticia": "familia/pension-alimenticia/",
  "punto de equilibrio": "negocio/punto-de-equilibrio/",
  "aguinaldo pensionados": "trabajo/aguinaldo-pensionados/",
  "aguinaldo jubilados ISSSTE": "trabajo/aguinaldo-pensionados/",
  "aguinaldo pensión IMSS": "trabajo/aguinaldo-pensionados/",
  "aguinaldo maestros": "trabajo/aguinaldo-gobierno/",
  "aguinaldo burócratas": "trabajo/aguinaldo-gobierno/",
  "aguinaldo gobierno": "trabajo/aguinaldo-gobierno/",
  "cuándo pagan el aguinaldo": "trabajo/cuando-pagan-el-aguinaldo/",
  "no me pagaron el aguinaldo": "trabajo/cuando-pagan-el-aguinaldo/",
  "fecha límite aguinaldo": "trabajo/cuando-pagan-el-aguinaldo/",
  "profedet": "trabajo/cuando-pagan-el-aguinaldo/",
  "buen fin": "dinero/buen-fin/",
  "ofertas": "dinero/buen-fin/",
  "descuentos noviembre": "dinero/buen-fin/",
  "salario mínimo": "trabajo/salario-minimo-2027/",
  "salario mínimo 2027": "trabajo/salario-minimo-2027/",
  "aumento salario mínimo": "trabajo/salario-minimo-2027/",
  "conasami": "trabajo/salario-minimo-2027/",
  "días festivos": "trabajo/dias-festivos-2027/",
  "días festivos 2027": "trabajo/dias-festivos-2027/",
  "días de descanso obligatorio": "trabajo/dias-festivos-2027/",
  "pago triple": "trabajo/dias-festivos-2027/",
  "feriados": "trabajo/dias-festivos-2027/",
  "pensión adultos mayores": "familia/pension-bienestar-adultos-mayores/",
  "pensión bienestar 65 años": "familia/pension-bienestar-adultos-mayores/",
  "calendario pago pensión bienestar": "familia/pension-bienestar-adultos-mayores/",
  "pensión abuelos": "familia/pension-bienestar-adultos-mayores/",
  "mujeres bienestar": "familia/pension-mujeres-bienestar/",
  "pensión mujeres 60 a 64": "familia/pension-mujeres-bienestar/",
  "beca benito juárez": "familia/beca-benito-juarez/",
  "beca prepa": "familia/beca-benito-juarez/",
  "beca bachillerato": "familia/beca-benito-juarez/",
  "buscador de estatus": "familia/beca-benito-juarez/",
  "rita cetina": "familia/beca-rita-cetina/",
  "beca secundaria": "familia/beca-rita-cetina/",
  "beca primaria": "familia/beca-rita-cetina/",
  "registro beca rita cetina": "familia/beca-rita-cetina/",
  "isr aguinaldo": "impuestos/aguinaldo-isr/",
  "cuánto me quitan de ISR del aguinaldo": "impuestos/aguinaldo-isr/",
  "impuesto aguinaldo": "impuestos/aguinaldo-isr/",
  "artículo 174": "impuestos/aguinaldo-isr/",
  "uma": "trabajo/uma-2027/",
  "uma 2027": "trabajo/uma-2027/",
  "valor de la uma": "trabajo/uma-2027/",
  "unidad de medida y actualización": "trabajo/uma-2027/",
  "uma a pesos": "trabajo/uma-2027/",
  "iva": "impuestos/calculadora-iva/",
  "calculadora de iva": "impuestos/calculadora-iva/",
  "quitar iva": "impuestos/calculadora-iva/",
  "iva 8% frontera": "impuestos/calculadora-iva/",
  "desglosar iva": "impuestos/calculadora-iva/",
  "interés compuesto": "dinero/interes-compuesto/",
  "cuánto crece mi ahorro": "dinero/interes-compuesto/",
  "regla del 72": "dinero/interes-compuesto/",
  "crédito automotriz": "dinero/credito-automotriz/",
  "crédito para auto": "dinero/credito-automotriz/",
  "financiamiento carro": "dinero/credito-automotriz/",
  "mensualidad coche": "dinero/credito-automotriz/",
  "crédito hipotecario": "vivienda/credito-hipotecario-bancos/",
  "hipoteca": "vivienda/credito-hipotecario-bancos/",
  "hipoteca banco": "vivienda/credito-hipotecario-bancos/",
  "gastos notariales": "vivienda/credito-hipotecario-bancos/",
  "escrituras": "vivienda/credito-hipotecario-bancos/",
  "puntos infonavit": "vivienda/puntos-infonavit/",
  "cuántos puntos necesito infonavit": "vivienda/puntos-infonavit/",
  "1080 puntos": "vivienda/puntos-infonavit/",
  "t100": "vivienda/puntos-infonavit/",
  "fovissste": "vivienda/fovissste/",
  "crédito fovissste": "vivienda/fovissste/",
  "crédito issste casa": "vivienda/fovissste/",
  "crédito vivienda trabajadores del estado": "vivienda/fovissste/",
  "aportaciones voluntarias": "retiro/aportaciones-voluntarias/",
  "ahorro voluntario afore": "retiro/aportaciones-voluntarias/",
  "deducir afore": "retiro/aportaciones-voluntarias/",
  "ahorro solidario": "retiro/aportaciones-voluntarias/",
  "pensión de viudez": "retiro/pension-viudez-imss/",
  "viudez imss": "retiro/pension-viudez-imss/",
  "pensión viuda": "retiro/pension-viudez-imss/",
  "pensión por fallecimiento esposo": "retiro/pension-viudez-imss/",
  "modalidad 40": "retiro/modalidad-40/",
  "continuación voluntaria imss": "retiro/modalidad-40/",
  "cuánto cuesta la modalidad 40": "retiro/modalidad-40/",
  "incapacidad imss": "trabajo/incapacidad-imss/",
  "incapacidad por enfermedad": "trabajo/incapacidad-imss/",
  "riesgo de trabajo": "trabajo/incapacidad-imss/",
  "subsidio incapacidad": "trabajo/incapacidad-imss/",
  "accidente de trabajo": "trabajo/incapacidad-imss/",
  "liquidación por despido": "trabajo/liquidacion-despido-injustificado/",
  "despido injustificado": "trabajo/liquidacion-despido-injustificado/",
  "me corrieron": "trabajo/liquidacion-despido-injustificado/",
  "20 días por año": "trabajo/liquidacion-despido-injustificado/",
  "indemnización 3 meses": "trabajo/liquidacion-despido-injustificado/",
  "nómina semanal": "trabajo/nomina-semanal-quincenal/",
  "sueldo neto quincenal": "trabajo/nomina-semanal-quincenal/",
  "cuánto me llega por semana": "trabajo/nomina-semanal-quincenal/",
  "isr quincenal": "trabajo/nomina-semanal-quincenal/",
  "honorarios": "impuestos/honorarios/",
  "retención de honorarios": "impuestos/honorarios/",
  "freelance impuestos": "impuestos/honorarios/",
  "servicios profesionales isr iva": "impuestos/honorarios/",
  "uber": "impuestos/plataformas-digitales/",
  "impuestos mercado libre": "impuestos/plataformas-digitales/",
  "retención airbnb": "impuestos/plataformas-digitales/",
  "cuánto me retiene didi": "impuestos/plataformas-digitales/",
  "deducciones personales": "impuestos/deducciones-personales/",
  "qué puedo deducir": "impuestos/deducciones-personales/",
  "deducir lentes": "impuestos/deducciones-personales/",
  "tope de deducciones": "impuestos/deducciones-personales/",
  "cuotas imss patrón": "negocio/cuotas-imss-patron/",
  "cuánto cuesta un trabajador": "negocio/cuotas-imss-patron/",
  "contratar empleado imss": "negocio/cuotas-imss-patron/",
  "cuotas obrero patronales": "negocio/cuotas-imss-patron/",
  "facturar por primera vez": "negocio/facturar-por-primera-vez/",
  "cómo hacer una factura": "negocio/facturar-por-primera-vez/",
  "cancelar factura": "negocio/facturar-por-primera-vez/",
  "factura global": "negocio/facturar-por-primera-vez/",
  "pue ppd": "negocio/facturar-por-primera-vez/",
  "recibo de agua": "casa/tarifa-agua/",
  "tarifa agua": "casa/tarifa-agua/",
  "boleta del agua": "casa/tarifa-agua/",
  "fuga de agua": "casa/tarifa-agua/",
  "metros cúbicos": "casa/tarifa-agua/",
  "acta de nacimiento": "familia/acta-de-nacimiento/",
  "acta de nacimiento en línea": "familia/acta-de-nacimiento/",
  "costo acta": "familia/acta-de-nacimiento/",
  "registro civil": "familia/acta-de-nacimiento/",
  "cartilla militar": "tramites/cartilla-militar/",
  "servicio militar": "tramites/cartilla-militar/",
  "remiso": "tramites/cartilla-militar/",
  "cartilla clase 2009": "tramites/cartilla-militar/",
  "carta de no antecedentes penales": "tramites/carta-de-no-antecedentes/",
  "antecedentes no penales": "tramites/carta-de-no-antecedentes/",
  "constancia de antecedentes federal": "tramites/carta-de-no-antecedentes/",
  "e.firma": "tramites/e-firma-sat/",
  "efirma": "tramites/e-firma-sat/",
  "fiel sat": "tramites/e-firma-sat/",
  "renovar firma electrónica": "tramites/e-firma-sat/",
  "pago mínimo": "dinero/tarjeta-de-credito-pago-minimo/",
  "pago mínimo tarjeta de crédito": "dinero/tarjeta-de-credito-pago-minimo/",
  "intereses tarjeta de crédito": "dinero/tarjeta-de-credito-pago-minimo/",
  "cuánto tardo en pagar mi tarjeta": "dinero/tarjeta-de-credito-pago-minimo/",
  "remesas": "dinero/remesas/",
  "envío de dinero estados unidos": "dinero/remesas/",
  "cuánto llega si me mandan dólares": "dinero/remesas/",
  "remesadora tipo de cambio": "dinero/remesas/",
  "impuesto 1% remesas": "dinero/remesas/",
  "salario mínimo frontera": "trabajo/salario-minimo-frontera/",
  "zona libre de la frontera norte": "trabajo/salario-minimo-frontera/",
  "salario mínimo tijuana": "trabajo/salario-minimo-frontera/",
  "municipios frontera norte": "trabajo/salario-minimo-frontera/",
  "salario mínimo ciudad juárez": "trabajo/salario-minimo-frontera/",
  "tenencia por estado": "auto/tenencia/",
  "tenencia edomex": "auto/tenencia/estado-de-mexico/",
  "tenencia estado de méxico 2026": "auto/tenencia/estado-de-mexico/",
  "refrendo edomex": "auto/tenencia/estado-de-mexico/",
  "tenencia cdmx": "auto/tenencia/ciudad-de-mexico/",
  "refrendo ciudad de méxico": "auto/tenencia/ciudad-de-mexico/",
  "refrendo jalisco": "auto/tenencia/jalisco/",
  "placas guadalajara": "auto/tenencia/jalisco/",
  "tenencia jalisco": "auto/tenencia/jalisco/",
  "tenencia veracruz": "auto/tenencia/veracruz/",
  "control vehicular veracruz": "auto/tenencia/veracruz/",
  "tenencia puebla": "auto/tenencia/puebla/",
  "control vehicular puebla": "auto/tenencia/puebla/",
  "refrendo guanajuato": "auto/tenencia/guanajuato/",
  "placas leon": "auto/tenencia/guanajuato/",
  "refrendo nuevo león": "auto/tenencia/nuevo-leon/",
  "refrendo monterrey": "auto/tenencia/nuevo-leon/",
  "icv nl": "auto/tenencia/nuevo-leon/",
  "refrendo chiapas": "auto/tenencia/chiapas/",
  "placas tuxtla": "auto/tenencia/chiapas/",
  "refrendo michoacán": "auto/tenencia/michoacan/",
  "placas morelia": "auto/tenencia/michoacan/",
  "tenencia oaxaca": "auto/tenencia/oaxaca/",
  "placas oaxaca": "auto/tenencia/oaxaca/",
  "revalidación chihuahua": "auto/tenencia/chihuahua/",
  "revalidacion vehicular juarez": "auto/tenencia/chihuahua/",
  "tenencia guerrero": "auto/tenencia/guerrero/",
  "tenencia acapulco": "auto/tenencia/guerrero/",
  "refrendo baja california": "auto/tenencia/baja-california/",
  "refrendo tijuana": "auto/tenencia/baja-california/",
  "placas mexicali": "auto/tenencia/baja-california/",
  "control vehicular tamaulipas": "auto/tenencia/tamaulipas/",
  "placas reynosa": "auto/tenencia/tamaulipas/",
  "control vehicular coahuila": "auto/tenencia/coahuila/",
  "placas saltillo": "auto/tenencia/coahuila/",
  "refrendo torreón": "auto/tenencia/coahuila/",
  "tenencia hidalgo": "auto/tenencia/hidalgo/",
  "refrendo pachuca": "auto/tenencia/hidalgo/",
  "circula seguro": "auto/tenencia/hidalgo/",
  "calcomanía sinaloa": "auto/tenencia/sinaloa/",
  "calcas culiacán": "auto/tenencia/sinaloa/",
  "placas mazatlán": "auto/tenencia/sinaloa/",
  "revalidación sonora": "auto/tenencia/sonora/",
  "placas hermosillo": "auto/tenencia/sonora/",
  "revalidacion ciudad obregon": "auto/tenencia/sonora/",
  "control vehicular san luis potosí": "auto/tenencia/san-luis-potosi/",
  "control vehicular slp": "auto/tenencia/san-luis-potosi/",
  "placas soledad de graciano sánchez": "auto/tenencia/san-luis-potosi/",
  "canje de placas tabasco": "auto/tenencia/tabasco/",
  "placas villahermosa": "auto/tenencia/tabasco/",
  "llave tabasco": "auto/tenencia/tabasco/",
  "reemplacamiento yucatán": "auto/tenencia/yucatan/",
  "placas mérida": "auto/tenencia/yucatan/",
  "tenencia yucatan": "auto/tenencia/yucatan/",
  "tenencia querétaro": "auto/tenencia/queretaro/",
  "apoyo tenencia queretaro": "auto/tenencia/queretaro/",
  "refrendo san juan del río": "auto/tenencia/queretaro/",
  "refrendo morelos": "auto/tenencia/morelos/",
  "placas cuernavaca": "auto/tenencia/morelos/",
  "tenencia morelos": "auto/tenencia/morelos/",
  "canje de placas quintana roo": "auto/tenencia/quintana-roo/",
  "placas cancún": "auto/tenencia/quintana-roo/",
  "tenencia chetumal": "auto/tenencia/quintana-roo/",
  "refrendo durango": "auto/tenencia/durango/",
  "placas gómez palacio": "auto/tenencia/durango/",
  "tenencia durango": "auto/tenencia/durango/",
  "control vehicular zacatecas": "auto/tenencia/zacatecas/",
  "placas fresnillo": "auto/tenencia/zacatecas/",
  "tenencia zacatecas": "auto/tenencia/zacatecas/",
  "control vehicular aguascalientes": "auto/tenencia/aguascalientes/",
  "refrendo ags": "auto/tenencia/aguascalientes/",
  "tenencia aguascalientes": "auto/tenencia/aguascalientes/",
  "reemplacamiento nayarit": "auto/tenencia/nayarit/",
  "placas tepic": "auto/tenencia/nayarit/",
  "tenencia nayarit": "auto/tenencia/nayarit/",
  "refrendo tlaxcala": "auto/tenencia/tlaxcala/",
  "placas apizaco": "auto/tenencia/tlaxcala/",
  "tenencia tlaxcala": "auto/tenencia/tlaxcala/",
  "canje de placas campeche": "auto/tenencia/campeche/",
  "placas ciudad del carmen": "auto/tenencia/campeche/",
  "tenencia campeche": "auto/tenencia/campeche/",
  "revista vehicular bcs": "auto/tenencia/baja-california-sur/",
  "revalidación baja california sur": "auto/tenencia/baja-california-sur/",
  "placas la paz": "auto/tenencia/baja-california-sur/",
  "tenencia colima": "auto/tenencia/colima/",
  "calcomanía colima": "auto/tenencia/colima/",
  "placas manzanillo": "auto/tenencia/colima/",
  "licencia de conducir edomex": "tramites/licencia/estado-de-mexico/",
  "licencia estado de méxico": "tramites/licencia/estado-de-mexico/",
  "licencia chofer edomex": "tramites/licencia/estado-de-mexico/",
  "licencia de conducir cdmx": "tramites/licencia/ciudad-de-mexico/",
  "licencia permanente cdmx": "tramites/licencia/ciudad-de-mexico/",
  "licencia ciudad de méxico": "tramites/licencia/ciudad-de-mexico/",
  "licencia moto cdmx": "tramites/licencia/ciudad-de-mexico/",
  "licencia de conducir jalisco": "tramites/licencia/jalisco/",
  "licencia guadalajara": "tramites/licencia/jalisco/",
  "renovar licencia jalisco": "tramites/licencia/jalisco/",
  "licencia de conducir veracruz": "tramites/licencia/veracruz/",
  "licencia xalapa": "tramites/licencia/veracruz/",
  "canje licencia veracruz": "tramites/licencia/veracruz/",
  "licencia de conducir puebla": "tramites/licencia/puebla/",
  "licencia de manejo puebla": "tramites/licencia/puebla/",
  "permiso para conducir puebla": "tramites/licencia/puebla/",
  "licencia de conducir guanajuato": "tramites/licencia/guanajuato/",
  "licencia leon": "tramites/licencia/guanajuato/",
  "licencia celaya": "tramites/licencia/guanajuato/",
  "licencia de conducir nuevo leon": "tramites/licencia/nuevo-leon/",
  "licencia monterrey": "tramites/licencia/nuevo-leon/",
  "renovar licencia nuevo león": "tramites/licencia/nuevo-leon/",
  "licencia de conducir chiapas": "tramites/licencia/chiapas/",
  "licencia tuxtla": "tramites/licencia/chiapas/",
  "canje licencia chiapas": "tramites/licencia/chiapas/",
  "licencia de conducir michoacán": "tramites/licencia/michoacan/",
  "licencia morelia": "tramites/licencia/michoacan/",
  "licencia permanente michoacan": "tramites/licencia/michoacan/",
  "licencia de conducir oaxaca": "tramites/licencia/oaxaca/",
  "licencia permanente oaxaca": "tramites/licencia/oaxaca/",
  "licencia de manejo oaxaca": "tramites/licencia/oaxaca/",
  "licencia de conducir chihuahua": "tramites/licencia/chihuahua/",
  "licencia juarez": "tramites/licencia/chihuahua/",
  "licencia digital chihuahua": "tramites/licencia/chihuahua/",
  "licencia de conducir guerrero": "tramites/licencia/guerrero/",
  "licencia acapulco": "tramites/licencia/guerrero/",
  "licencia tarjeta dorada": "tramites/licencia/guerrero/",
  "licencia de conducir baja california": "tramites/licencia/baja-california/",
  "licencia tijuana": "tramites/licencia/baja-california/",
  "revalidacion licencia mexicali": "tramites/licencia/baja-california/",
  "licencia de conducir tamaulipas": "tramites/licencia/tamaulipas/",
  "licencia reynosa": "tramites/licencia/tamaulipas/",
  "licencia permanente tamaulipas": "tramites/licencia/tamaulipas/",
  "licencia de conducir coahuila": "tramites/licencia/coahuila/",
  "licencia saltillo": "tramites/licencia/coahuila/",
  "licencia mera mera": "tramites/licencia/coahuila/",
  "licencia de conducir hidalgo": "tramites/licencia/hidalgo/",
  "licencia pachuca": "tramites/licencia/hidalgo/",
  "licencia circula seguro": "tramites/licencia/hidalgo/",
  "licencia de conducir sinaloa": "tramites/licencia/sinaloa/",
  "licencia culiacan": "tramites/licencia/sinaloa/",
  "licencia mazatlan": "tramites/licencia/sinaloa/",
  "licencia de conducir sonora": "tramites/licencia/sonora/",
  "licencia hermosillo": "tramites/licencia/sonora/",
  "renovar licencia sonora": "tramites/licencia/sonora/",
  "licencia de conducir san luis potosi": "tramites/licencia/san-luis-potosi/",
  "licencia gratis slp": "tramites/licencia/san-luis-potosi/",
  "licencia permanente potosi": "tramites/licencia/san-luis-potosi/",
  "licencia de conducir tabasco": "tramites/licencia/tabasco/",
  "licencia villahermosa": "tramites/licencia/tabasco/",
  "constancia de educacion vial": "tramites/licencia/tabasco/",
  "licencia de conducir yucatan": "tramites/licencia/yucatan/",
  "licencia merida": "tramites/licencia/yucatan/",
  "licencia de conducir queretaro": "tramites/licencia/queretaro/",
  "licencia inapam queretaro": "tramites/licencia/queretaro/",
  "costo licencia por estado": "tramites/licencia/",
  "licencia de manejo": "tramites/licencia-de-manejo/"
};
for (const [q, esperado] of Object.entries(casos)) assert.ok(hrefs(q).includes(esperado), `buscar "${q}" debe dar ${esperado}: ${hrefs(q)}`);
assert.ok(!hrefs("ine").some(h => h.startsWith("dinero/")), "ine no muestra la sección dinero");
assert.deepStrictEqual(hrefs("trabajo").filter(h => h.startsWith("trabajo/")).length, 17, "el nombre de la sección encuentra todas sus herramientas");
// En temporada de aguinaldo, cada búsqueda lleva primero a su página
assert.strictEqual(hrefs("aguinaldo pensionados")[0], "trabajo/aguinaldo-pensionados/");
assert.strictEqual(hrefs("aguinaldo maestros")[0], "trabajo/aguinaldo-gobierno/");
assert.strictEqual(hrefs("no me pagaron el aguinaldo")[0], "trabajo/cuando-pagan-el-aguinaldo/");
// Temporada de fin de año: Buen Fin, salario mínimo y días festivos
assert.strictEqual(hrefs("buen fin")[0], "dinero/buen-fin/");
assert.strictEqual(hrefs("salario mínimo 2027")[0], "trabajo/salario-minimo-2027/");
assert.strictEqual(hrefs("días festivos")[0], "trabajo/dias-festivos-2027/");
// Temporada de pensiones y becas del Bienestar
assert.strictEqual(hrefs("mujeres bienestar")[0], "familia/pension-mujeres-bienestar/");
assert.strictEqual(hrefs("rita cetina")[0], "familia/beca-rita-cetina/");
assert.ok(hrefs("pensión adultos mayores").indexOf("familia/pension-bienestar-adultos-mayores/") < 2, "adultos mayores entre los primeros");
// Temporada de aguinaldo: ISR del aguinaldo; todo el año: UMA e IVA
assert.strictEqual(hrefs("isr aguinaldo")[0], "impuestos/aguinaldo-isr/");
assert.strictEqual(hrefs("uma 2027")[0], "trabajo/uma-2027/");
assert.strictEqual(hrefs("calculadora de iva")[0], "impuestos/calculadora-iva/");
// Todo el año: interés compuesto, crédito automotriz y crédito hipotecario de bancos
assert.strictEqual(hrefs("interés compuesto")[0], "dinero/interes-compuesto/");
assert.strictEqual(hrefs("crédito automotriz")[0], "dinero/credito-automotriz/");
assert.strictEqual(hrefs("crédito hipotecario")[0], "vivienda/credito-hipotecario-bancos/");
assert.strictEqual(hrefs("hipoteca banco")[0], "vivienda/credito-hipotecario-bancos/");
// Todo el año: puntos Infonavit, FOVISSSTE y aportaciones voluntarias
assert.strictEqual(hrefs("puntos infonavit")[0], "vivienda/puntos-infonavit/");
assert.strictEqual(hrefs("fovissste")[0], "vivienda/fovissste/");
assert.strictEqual(hrefs("aportaciones voluntarias")[0], "retiro/aportaciones-voluntarias/");
// Todo el año: pensión de viudez, Modalidad 40 e incapacidad del IMSS
assert.strictEqual(hrefs("pensión de viudez")[0], "retiro/pension-viudez-imss/");
assert.strictEqual(hrefs("modalidad 40")[0], "retiro/modalidad-40/");
assert.strictEqual(hrefs("incapacidad imss")[0], "trabajo/incapacidad-imss/");
// Todo el año: liquidación por despido, nómina semanal y quincenal y honorarios
assert.strictEqual(hrefs("despido injustificado")[0], "trabajo/liquidacion-despido-injustificado/");
assert.strictEqual(hrefs("nómina semanal")[0], "trabajo/nomina-semanal-quincenal/");
assert.strictEqual(hrefs("honorarios")[0], "impuestos/honorarios/");
// Todo el año: plataformas digitales, deducciones personales y cuotas IMSS del patrón
assert.strictEqual(hrefs("uber didi")[0], "impuestos/plataformas-digitales/");
assert.strictEqual(hrefs("deducciones personales")[0], "impuestos/deducciones-personales/");
assert.strictEqual(hrefs("cuotas imss patrón")[0], "negocio/cuotas-imss-patron/");
// Todo el año: primera factura, recibo de agua y acta de nacimiento
assert.strictEqual(hrefs("primera factura")[0], "negocio/facturar-por-primera-vez/");
assert.strictEqual(hrefs("cancelar factura")[0], "negocio/facturar-por-primera-vez/");
assert.strictEqual(hrefs("recibo de agua")[0], "casa/tarifa-agua/");
assert.strictEqual(hrefs("acta de nacimiento")[0], "familia/acta-de-nacimiento/");
// Todo el año: cartilla militar, carta de no antecedentes y e.firma
assert.strictEqual(hrefs("cartilla militar")[0], "tramites/cartilla-militar/");
assert.strictEqual(hrefs("carta de no antecedentes penales")[0], "tramites/carta-de-no-antecedentes/");
assert.strictEqual(hrefs("e.firma")[0], "tramites/e-firma-sat/");
assert.strictEqual(hrefs("efirma")[0], "tramites/e-firma-sat/");
// Todo el año: pago mínimo de la tarjeta, remesas y salario mínimo de la frontera
assert.strictEqual(hrefs("pago mínimo tarjeta de crédito")[0], "dinero/tarjeta-de-credito-pago-minimo/");
assert.strictEqual(hrefs("remesas")[0], "dinero/remesas/");
assert.strictEqual(hrefs("salario mínimo frontera")[0], "trabajo/salario-minimo-frontera/");
assert.strictEqual(hrefs("zona libre de la frontera norte")[0], "trabajo/salario-minimo-frontera/");
// Por estado: tenencia y refrendo
assert.strictEqual(hrefs("tenencia edomex")[0], "auto/tenencia/estado-de-mexico/");
assert.strictEqual(hrefs("tenencia cdmx")[0], "auto/tenencia/ciudad-de-mexico/");
assert.strictEqual(hrefs("refrendo jalisco")[0], "auto/tenencia/jalisco/");
assert.strictEqual(hrefs("tenencia veracruz")[0], "auto/tenencia/veracruz/");
assert.strictEqual(hrefs("control vehicular puebla")[0], "auto/tenencia/puebla/");
assert.strictEqual(hrefs("refrendo guanajuato")[0], "auto/tenencia/guanajuato/");
assert.strictEqual(hrefs("refrendo nuevo león")[0], "auto/tenencia/nuevo-leon/");
assert.strictEqual(hrefs("refrendo chiapas")[0], "auto/tenencia/chiapas/");
assert.strictEqual(hrefs("refrendo michoacán")[0], "auto/tenencia/michoacan/");
assert.strictEqual(hrefs("tenencia oaxaca")[0], "auto/tenencia/oaxaca/");
assert.strictEqual(hrefs("revalidación chihuahua")[0], "auto/tenencia/chihuahua/");
assert.strictEqual(hrefs("tenencia guerrero")[0], "auto/tenencia/guerrero/");
assert.strictEqual(hrefs("refrendo baja california")[0], "auto/tenencia/baja-california/");
assert.strictEqual(hrefs("control vehicular tamaulipas")[0], "auto/tenencia/tamaulipas/");
assert.strictEqual(hrefs("control vehicular coahuila")[0], "auto/tenencia/coahuila/");
assert.strictEqual(hrefs("tenencia hidalgo")[0], "auto/tenencia/hidalgo/");
assert.strictEqual(hrefs("calcomanía sinaloa")[0], "auto/tenencia/sinaloa/");
assert.strictEqual(hrefs("revalidación sonora")[0], "auto/tenencia/sonora/");
assert.strictEqual(hrefs("control vehicular san luis potosí")[0], "auto/tenencia/san-luis-potosi/");
assert.strictEqual(hrefs("canje de placas tabasco")[0], "auto/tenencia/tabasco/");
assert.strictEqual(hrefs("reemplacamiento yucatán")[0], "auto/tenencia/yucatan/");
assert.strictEqual(hrefs("tenencia querétaro")[0], "auto/tenencia/queretaro/");
assert.strictEqual(hrefs("refrendo morelos")[0], "auto/tenencia/morelos/");
assert.strictEqual(hrefs("canje de placas quintana roo")[0], "auto/tenencia/quintana-roo/");
assert.strictEqual(hrefs("refrendo durango")[0], "auto/tenencia/durango/");
assert.strictEqual(hrefs("control vehicular zacatecas")[0], "auto/tenencia/zacatecas/");
assert.strictEqual(hrefs("control vehicular aguascalientes")[0], "auto/tenencia/aguascalientes/");
assert.strictEqual(hrefs("reemplacamiento nayarit")[0], "auto/tenencia/nayarit/");
assert.strictEqual(hrefs("refrendo tlaxcala")[0], "auto/tenencia/tlaxcala/");
assert.strictEqual(hrefs("canje de placas campeche")[0], "auto/tenencia/campeche/");
assert.strictEqual(hrefs("canje de placas tabasco")[0], "auto/tenencia/tabasco/", "Tabasco sigue primero con su canje");
assert.strictEqual(hrefs("revista vehicular baja california sur")[0], "auto/tenencia/baja-california-sur/");
assert.strictEqual(hrefs("tenencia colima")[0], "auto/tenencia/colima/");
assert.strictEqual(hrefs("refrendo baja california")[0], "auto/tenencia/baja-california/", "Baja California sigue primero con su refrendo");
// Por estado: licencia de manejo
assert.strictEqual(hrefs("licencia de conducir edomex")[0], "tramites/licencia/estado-de-mexico/");
assert.strictEqual(hrefs("licencia edomex")[0], "tramites/licencia/estado-de-mexico/");
assert.strictEqual(hrefs("licencia de conducir cdmx")[0], "tramites/licencia/ciudad-de-mexico/");
assert.strictEqual(hrefs("licencia permanente cdmx")[0], "tramites/licencia/ciudad-de-mexico/");
assert.strictEqual(hrefs("licencia de conducir jalisco")[0], "tramites/licencia/jalisco/");
assert.strictEqual(hrefs("licencia de conducir veracruz")[0], "tramites/licencia/veracruz/");
assert.strictEqual(hrefs("licencia de conducir puebla")[0], "tramites/licencia/puebla/");
assert.strictEqual(hrefs("licencia de conducir guanajuato")[0], "tramites/licencia/guanajuato/");
assert.strictEqual(hrefs("licencia de conducir nuevo leon")[0], "tramites/licencia/nuevo-leon/");
assert.strictEqual(hrefs("licencia de conducir chiapas")[0], "tramites/licencia/chiapas/");
assert.strictEqual(hrefs("licencia de conducir michoacán")[0], "tramites/licencia/michoacan/");
assert.strictEqual(hrefs("licencia de conducir oaxaca")[0], "tramites/licencia/oaxaca/");
assert.strictEqual(hrefs("licencia de conducir chihuahua")[0], "tramites/licencia/chihuahua/");
assert.strictEqual(hrefs("licencia de conducir guerrero")[0], "tramites/licencia/guerrero/");
assert.strictEqual(hrefs("licencia de conducir baja california")[0], "tramites/licencia/baja-california/");
assert.strictEqual(hrefs("licencia de conducir tamaulipas")[0], "tramites/licencia/tamaulipas/");
assert.strictEqual(hrefs("licencia de conducir coahuila")[0], "tramites/licencia/coahuila/");
assert.strictEqual(hrefs("licencia de conducir hidalgo")[0], "tramites/licencia/hidalgo/");
assert.strictEqual(hrefs("licencia de conducir sinaloa")[0], "tramites/licencia/sinaloa/");
assert.strictEqual(hrefs("licencia de conducir sonora")[0], "tramites/licencia/sonora/");
assert.strictEqual(hrefs("licencia de conducir san luis potosi")[0], "tramites/licencia/san-luis-potosi/");
assert.strictEqual(hrefs("licencia de conducir tabasco")[0], "tramites/licencia/tabasco/");
assert.strictEqual(hrefs("licencia de conducir yucatan")[0], "tramites/licencia/yucatan/");
assert.strictEqual(hrefs("licencia de conducir queretaro")[0], "tramites/licencia/queretaro/");
assert.ok(hrefs("tenencia tabasco").includes("auto/tenencia/tabasco/"), "la tenencia de Tabasco sigue apareciendo");
assert.ok(hrefs("tenencia yucatan").includes("auto/tenencia/yucatan/"), "la tenencia de Yucatán sigue apareciendo");
assert.ok(hrefs("tenencia queretaro").includes("auto/tenencia/queretaro/"), "la tenencia de Querétaro sigue apareciendo");
assert.ok(hrefs("tenencia sinaloa").includes("auto/tenencia/sinaloa/"), "la tenencia de Sinaloa sigue apareciendo");
assert.ok(hrefs("tenencia sonora").includes("auto/tenencia/sonora/"), "la tenencia de Sonora sigue apareciendo");
assert.ok(hrefs("tenencia san luis potosi").includes("auto/tenencia/san-luis-potosi/"), "la tenencia de San Luis Potosí sigue apareciendo");
assert.ok(hrefs("tenencia tamaulipas").includes("auto/tenencia/tamaulipas/"), "la tenencia de Tamaulipas sigue apareciendo");
assert.ok(hrefs("tenencia coahuila").includes("auto/tenencia/coahuila/"), "la tenencia de Coahuila sigue apareciendo");
assert.ok(hrefs("tenencia hidalgo").includes("auto/tenencia/hidalgo/"), "la tenencia de Hidalgo sigue apareciendo");
assert.ok(hrefs("tenencia chihuahua").includes("auto/tenencia/chihuahua/"), "la tenencia de Chihuahua sigue apareciendo");
assert.ok(hrefs("refrendo guerrero").includes("auto/tenencia/guerrero/"), "el refrendo de Guerrero sigue apareciendo");
assert.ok(hrefs("tenencia baja california").includes("auto/tenencia/baja-california/"), "la tenencia de Baja California sigue apareciendo");
assert.ok(hrefs("refrendo chiapas").includes("auto/tenencia/chiapas/"), "el refrendo de Chiapas sigue apareciendo");
assert.ok(hrefs("tenencia puebla").includes("auto/tenencia/puebla/"), "la tenencia de Puebla sigue apareciendo");
assert.ok(hrefs("refrendo nuevo leon").includes("auto/tenencia/nuevo-leon/"), "el refrendo de Nuevo León sigue apareciendo");
assert.ok(hrefs("tenencia jalisco").includes("auto/tenencia/jalisco/"), "la tenencia de Jalisco sigue apareciendo");
assert.ok(hrefs("tenencia veracruz").includes("auto/tenencia/veracruz/"), "la tenencia de Veracruz sigue apareciendo");
assert.ok(hrefs("licencia de manejo").includes("tramites/licencia-de-manejo/"), "la guía general sigue apareciendo");
assert.ok(hrefs("placas sonora").includes("auto/tenencia/sonora/"), "Sonora sigue encontrando su página");
assert.ok(hrefs("placas leon").includes("auto/tenencia/guanajuato/"), "León sigue llevando a Guanajuato");
assert.ok(hrefs("tenencia").includes("auto/tenencia-y-refrendo/"), "tenencia sigue encontrando la guía general");
assert.ok(hrefs("meses sin intereses").includes("dinero/meses-sin-intereses/"), "meses sin intereses sigue encontrando su calculadora");
assert.ok(hrefs("alta sat").includes("negocio/alta-en-el-sat/"), "alta en el SAT sigue encontrando su guía");
assert.ok(hrefs("recibo de luz")[0] === "casa/recibo-de-luz/", "recibo de luz sigue llevando primero a su guía");
assert.ok(hrefs("declaración anual").includes("impuestos/declaracion-anual/"), "declaración anual sigue encontrando su calculadora");
assert.ok(hrefs("liquidación").includes("trabajo/finiquito/"), "liquidación sigue encontrando el finiquito");
assert.ok(hrefs("sueldo neto").includes("trabajo/sueldo-neto/"), "sueldo neto sigue encontrando su calculadora");
assert.ok(hrefs("resico").includes("impuestos/resico/"), "resico sigue encontrando su calculadora");
assert.ok(hrefs("modalidad 40").includes("retiro/ley-73-vs-ley-97/"), "modalidad 40 también muestra Ley 73 vs. Ley 97");
assert.ok(hrefs("incapacidad maternidad").includes("familia/maternidad-y-paternidad/"), "incapacidad por maternidad sigue en su página");
assert.ok(hrefs("crédito infonavit").includes("vivienda/credito-infonavit/"), "crédito infonavit sigue encontrando su guía");
assert.ok(hrefs("aguinaldo").includes("trabajo/aguinaldo/") && hrefs("aguinaldo")[0] === "trabajo/aguinaldo/", "aguinaldo sigue llevando primero a la calculadora");
assert.strictEqual(B.buscar(textos, "qwertyuiop").modo, "ninguna");

// ---------- Sitemap y robots ----------
const sitemap = leer("sitemap.xml");
assert.ok(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>'), "sitemap: encabezado XML");
assert.ok(sitemap.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'), "sitemap: urlset");
const locs = [...sitemap.matchAll(/<url><loc>([^<]+)<\/loc><lastmod>\d{4}-\d{2}-\d{2}<\/lastmod><\/url>/g)].map(m => m[1]);
assert.strictEqual(locs.length, (sitemap.match(/<url>/g) || []).length, "sitemap: cada url con lastmod");
assert.deepStrictEqual([...locs].sort(), todas.map(p => BASE + p).sort(), "sitemap: todas las páginas y solo ellas");
assert.strictEqual(new Set(locs).size, locs.length, "sitemap: sin repetidos");
const robots = leer("robots.txt");
assert.ok(robots.includes("Sitemap: " + BASE + "sitemap.xml"), "robots: sitemap");
assert.ok(!/Disallow: \/\s*$/m.test(robots), "robots: no bloquea el sitio");

// ---------- Datos para Google y vista previa en redes ----------
for (const p of todas) {
  const h = leer(p + "index.html");
  assert.strictEqual((h.match(/<!-- seo -->/g) || []).length, 1, `${p}: un solo bloque seo`);
  const canon = (h.match(/<link rel="canonical" href="([^"]+)">/) || [])[1];
  assert.strictEqual(canon, BASE + p, `${p}: canonical`);
  const img = (h.match(/<meta property="og:image" content="([^"]+)">/) || [])[1] || "";
  assert.ok(img.startsWith(BASE + "assets/compartir/"), `${p}: og:image en la base`);
  assert.ok(fs.existsSync(path.join(raiz, img.slice(BASE.length))), `${p}: existe la imagen ${img}`);
  const ld = (h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/) || [])[1];
  assert.ok(ld && JSON.parse(ld)["@graph"].length >= 1, `${p}: datos estructurados válidos`);
}

// ---------- Botones para compartir ----------
const C = require("../assets/compartir.js");
assert.strictEqual(C.nombre("Calculadora de aguinaldo 2026: cuánto te toca | Cuentas Claras MX"), "Calculadora de aguinaldo 2026: cuánto te toca");
assert.strictEqual(C.nombre(""), "Cuentas Claras MX");
const ejemplo = C.enlaces("Calculadora de aguinaldo 2026 | Cuentas Claras MX", BASE + "trabajo/aguinaldo/");
assert.ok(ejemplo.whatsapp.startsWith("https://wa.me/?text="), "whatsapp: wa.me");
assert.ok(decodeURIComponent(ejemplo.whatsapp).endsWith(BASE + "trabajo/aguinaldo/"), "whatsapp: termina con el link");
assert.strictEqual(ejemplo.facebook, "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(BASE + "trabajo/aguinaldo/"));
for (const p of todas) {
  const h = leer(p + "index.html");
  const src = "../".repeat(p.split("/").filter(Boolean).length) + "assets/compartir.js";
  assert.ok(h.includes(`<script src="${src}" defer></script>`), `${p}: carga compartir.js`);
}
assert.ok(leer("llms.txt").startsWith("# Cuentas Claras MX"), "llms.txt");

console.log(`sitio.test.js: todas las pruebas pasaron (${todas.length} páginas revisadas)`);
