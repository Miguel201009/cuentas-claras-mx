// Pruebas de la licencia de manejo por estado (assets/licencia.js y tramites/licencia/): node pruebas/licencia.test.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const L = require("../assets/licencia.js");
const T = require("../assets/tramites.js");

let pruebas = 0;
function prueba(nombre, fn) {
  try { fn(); pruebas++; } catch (e) { console.error("Falló: " + nombre); throw e; }
}
const raiz = path.join(__dirname, "..");
const leer = rel => fs.readFileSync(path.join(raiz, rel), "utf8");
// Ningún número del resultado es NaN ni infinito.
function finito(r, etiqueta) {
  const revisar = (v, ruta) => {
    if (typeof v === "number") assert.ok(Number.isFinite(v), `${etiqueta}: ${ruta} = ${v}`);
    else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => revisar(x, ruta + "." + k));
  };
  revisar(r, "r");
}

prueba("los nombres salen de Tramites.ESTADOS", () => {
  const lista = L.estadosLicencia();
  assert.strictEqual(lista.length, 32);
  assert.deepStrictEqual(lista.map(e => e.clave), T.estadosOrdenados().map(e => e.clave), "mismo orden que el selector de licencias");
  assert.deepStrictEqual(lista.map(e => e.nombre), T.estadosOrdenados().map(e => e.nombre));
  assert.strictEqual(new Set(lista.map(e => e.slug)).size, 32, "direcciones únicas");
  assert.strictEqual(L.slugEstado("Estado de México"), "estado-de-mexico");
  assert.strictEqual(L.slugEstado("Michoacán"), "michoacan");
  for (const c of Object.keys(L.LICENCIAS)) assert.ok(T.ESTADOS.some(e => e.clave === c), c + " es una clave de Tramites.ESTADOS");
  assert.deepStrictEqual(lista.filter(e => e.lista).map(e => e.clave).sort(), Object.keys(L.LICENCIAS).sort());
  assert.strictEqual(L.paginaLicencia("mor"), null, "Morelos todavía no tiene página");
  for (const x of ["xx", "", undefined, null, 5, "__proto__", "constructor", "hasOwnProperty"]) assert.strictEqual(L.paginaLicencia(x), null, String(x));
  assert.strictEqual(L.costoLicencia("mor", { tipo: "A", vigencia: 3 }), null);
});

prueba("cifras 2026 del Estado de México", () => {
  const p = L.paginaLicencia("mex");
  assert.strictEqual(p.nombre, "Estado de México");
  assert.strictEqual(p.slug, "estado-de-mexico");
  assert.ok(new URL(p.url).hostname.endsWith(".gob.mx") && new URL(p.citas).hostname.endsWith(".gob.mx"));
  assert.deepStrictEqual(p.tipos.A.costos, { 1: 777, 2: 1040, 3: 1390, 4: 1848 });
  assert.deepStrictEqual(p.tipos.C.costos, p.tipos.A.costos, "motociclista cuesta lo mismo que automovilista");
  assert.deepStrictEqual(p.tipos.E.costos, { 1: 1017, 2: 1357, 3: 1809, 4: 2410 });
  assert.deepStrictEqual(p.tipos.permisoMenor.costos, { 1: 777, 2: 1040 }); assert.strictEqual(p.tipos.permisoMenor.estimado, true);
  assert.deepStrictEqual(p.tipos.permiso15.costos, { 1: 3694 });
  assert.strictEqual(p.permanente, false); assert.strictEqual(p.duplicado, 525); assert.strictEqual(p.constancia, 118);
  // De 2025 a 2026 subió cerca de 8% en cada vigencia.
  for (const t of ["A", "E"]) for (const v of [1, 2, 3, 4]) {
    const sube = p.tipos[t].costos[v] / p.costos2025[t][v] - 1;
    assert.ok(sube > 0.07 && sube < 0.09, `${t} ${v}: ${sube}`);
  }
  // Más años, más caro, pero más barato por año.
  for (const t of ["A", "E"]) {
    const c = p.tipos[t].costos;
    for (const v of [2, 3, 4]) { assert.ok(c[v] > c[v - 1]); assert.ok(c[v] / v < c[v - 1] / (v - 1)); }
  }
});

prueba("calculadora del costo", () => {
  let r = L.costoLicencia("mex", { tipo: "A", vigencia: 4 });
  assert.strictEqual(r.costo, 1848); assert.strictEqual(r.total, 1848); assert.strictEqual(r.porAnio, 462);
  assert.strictEqual(r.ahorro, 777 * 4 - 1848); assert.strictEqual(r.ahorro, 1260);
  assert.strictEqual(r.costo2025, 1712); assert.strictEqual(r.aumento, 136); assert.strictEqual(r.ajustada, false);
  r = L.costoLicencia("mex", { tipo: "E", vigencia: "3", duplicado: true });
  assert.strictEqual(r.costo, 1809); assert.strictEqual(r.duplicado, 525); assert.strictEqual(r.total, 2334); assert.strictEqual(r.ajustada, false);
  r = L.costoLicencia("mex", { tipo: "C", vigencia: 1 });
  assert.strictEqual(r.total, 777); assert.strictEqual(r.ahorro, 0); assert.strictEqual(r.nombreTipo, "Tipo C: motociclista");
  // Vigencia que el tipo no da: la más larga que no pase de lo pedido.
  r = L.costoLicencia("mex", { tipo: "permiso15", vigencia: 3 });
  assert.strictEqual(r.vigencia, 1); assert.strictEqual(r.total, 3694); assert.strictEqual(r.ajustada, true);
  r = L.costoLicencia("mex", { tipo: "permisoMenor", vigencia: 4 });
  assert.strictEqual(r.vigencia, 2); assert.strictEqual(r.total, 1040); assert.strictEqual(r.estimado, true); assert.strictEqual(r.costo2025, null);
  assert.strictEqual(L.costoLicencia("mex", { tipo: "A", vigencia: 10 }).vigencia, 4);
  assert.strictEqual(L.costoLicencia("mex", { tipo: "A", vigencia: "permanente" }).vigencia, 4, "el Edomex no da permanente");
  // Sin datos o con datos raros: el primer tipo y la vigencia más larga, sin NaN.
  r = L.costoLicencia("mex");
  assert.strictEqual(r.tipo, "A"); assert.strictEqual(r.vigencia, 4);
  for (const e of [{ tipo: "zzz", vigencia: "abc" }, { tipo: "__proto__", vigencia: -3 }, { tipo: "constructor", vigencia: 1e30 }, { tipo: "hasOwnProperty", vigencia: NaN }, { vigencia: 0.5 }, { tipo: null, vigencia: null, duplicado: "si" }]) {
    const x = L.costoLicencia("mex", e);
    finito(x, JSON.stringify(e));
    assert.ok(x.total > 0, JSON.stringify(e));
  }
  const tabla = L.tablaLicencia("mex");
  assert.deepStrictEqual(tabla.vigencias, [1, 2, 3, 4]);
  assert.deepStrictEqual(tabla.filas.find(f => f.tipo === "permiso15").costos, [3694, null, null, null]);
  assert.strictEqual(L.tablaLicencia("mor"), null);
});

prueba("páginas", () => {
  const hub = leer("tramites/licencia/index.html");
  for (const e of L.estadosLicencia()) {
    if (e.lista) assert.ok(hub.includes('<li><a href="' + e.slug + '/">' + e.nombre + "</a></li>"), "enlace a " + e.slug);
    else assert.ok(hub.includes("<li>" + e.nombre + ' <span class="nota">(próximamente)</span></li>'), e.nombre + " próximamente");
  }
  assert.strictEqual((hub.match(/\(próximamente\)/g) || []).length, 32 - Object.keys(L.LICENCIAS).length);
  // Cada página por estado usa su clave, enlaza al portal oficial y muestra todas sus cifras.
  for (const [clave, p] of Object.entries(L.LICENCIAS)) {
    const html = leer("tramites/licencia/" + p.slug + "/index.html");
    assert.ok(html.includes('const CLAVE = "' + clave + '"'), p.slug);
    assert.ok(html.includes('src="../../../assets/tramites.js"') && html.includes('src="../../../assets/licencia.js"'), p.slug + ": scripts");
    assert.ok(html.indexOf("assets/tramites.js") < html.indexOf("assets/licencia.js"), p.slug + ": tramites.js antes que licencia.js");
    assert.ok(html.includes('href="' + p.url + '"') && html.includes('href="' + p.citas + '"'), p.slug + ": portal y citas");
    for (const t of Object.values(p.tipos)) for (const c of Object.values(t.costos)) assert.ok(html.includes("$" + c.toLocaleString("en-US")), `${p.slug}: ${t.nombre} $${c}`);
    if (p.duplicado) assert.ok(html.includes("$" + p.duplicado.toLocaleString("en-US")), p.slug + ": duplicado");
  }
  const mex = leer("tramites/licencia/estado-de-mexico/index.html");
  for (const m of ["permanente", "$1,500", "EC1631", "RNOA", "citas por internet", "unidades móviles", "Correos de México", "estimado", "una sola fuente", "$719", "$942"]) assert.ok(mex.includes(m), "Edomex: " + m);
  // El índice de trámites y la guía general enlazan a la lista.
  assert.ok(leer("tramites/index.html").includes('href="licencia/"'), "índice de trámites");
  assert.ok(leer("tramites/licencia-de-manejo/index.html").includes('href="../licencia/"'), "guía general");
});

prueba("vigencias especiales y etiquetas", () => {
  assert.deepStrictEqual(L.vigencias({ costos: { permanente: 1, 3: 1, unica: 1, canje: 1, nueva: 1, "6m": 1, 1: 1, rara: 1 } }), ["6m", 1, 3, "nueva", "canje", "unica", "permanente"], "orden y sin claves desconocidas");
  assert.strictEqual(L.etiquetaVigencia(1), "1 año"); assert.strictEqual(L.etiquetaVigencia("3"), "3 años");
  assert.strictEqual(L.etiquetaVigencia("6m"), "6 meses"); assert.strictEqual(L.etiquetaVigencia("canje"), "Renovación (canje)");
  assert.strictEqual(L.etiquetaVigencia("canje", "jal"), "Refrendo (renovación)", "etiqueta propia del estado");
  assert.strictEqual(L.etiquetaVigencia("permanente", "ver"), "Permanente (50 años o más)");
  assert.strictEqual(L.etiquetaVigencia("canje", "__proto__"), "Renovación (canje)");
  // Los estados con página: todas sus cifras son números positivos (o $0 donde la licencia es gratis para residentes) y sus vigencias son conocidas.
  for (const [c, p] of Object.entries(L.LICENCIAS)) for (const [k, t] of Object.entries(p.tipos)) {
    assert.strictEqual(L.vigencias(t).length, Object.keys(t.costos).length, `${c} ${k}: vigencias conocidas`);
    for (const v of Object.values(t.costos)) assert.ok(Number.isInteger(Math.round(v * 100)) && Math.abs(v * 100 - Math.round(v * 100)) < 1e-6 && (v > 0 || (v === 0 && p.gratisResidentes === true)), `${c} ${k}: ${v} (pesos con centavos como mucho)`);
  }
});

prueba("cifras 2026 de la Ciudad de México", () => {
  const p = L.paginaLicencia("cdmx");
  assert.strictEqual(p.nombre, "Ciudad de México"); assert.strictEqual(p.slug, "ciudad-de-mexico");
  for (const u of [p.url, p.citas, p.enLinea, p.permanenteUrl]) assert.ok(new URL(u).hostname.endsWith(".cdmx.gob.mx"), u);
  assert.deepStrictEqual(p.tipos.A.costos, { 3: 1142, permanente: 1500 });
  assert.deepStrictEqual(p.tipos.A1.costos, { 3: 572 }); assert.deepStrictEqual(p.tipos.A2.costos, { 3: 1142 });
  assert.deepStrictEqual(p.tipos.permisoMenor.costos, { unica: 587 });
  assert.strictEqual(p.permanente, true); assert.strictEqual(p.permanenteHasta, "2026-12-31"); assert.strictEqual(p.duplicado, 1142);
  let r = L.costoLicencia("cdmx", { tipo: "A", vigencia: "permanente" });
  assert.strictEqual(r.costo, 1500); assert.strictEqual(r.porAnio, null); assert.strictEqual(r.ahorro, 0); assert.strictEqual(r.etiqueta, "Permanente");
  r = L.costoLicencia("cdmx", { tipo: "A", vigencia: "3", duplicado: true });
  assert.strictEqual(r.costo, 1142); assert.strictEqual(r.porAnio, 381); assert.strictEqual(r.total, 2284); assert.strictEqual(r.ajustada, false);
  r = L.costoLicencia("cdmx", { tipo: "A1", vigencia: "permanente" });
  assert.strictEqual(r.vigencia, 3); assert.strictEqual(r.ajustada, true, "la moto no tiene permanente");
  r = L.costoLicencia("cdmx", { tipo: "permisoMenor", vigencia: 3 });
  assert.strictEqual(r.vigencia, "unica"); assert.strictEqual(r.total, 587); assert.strictEqual(r.etiqueta, "Hasta cumplir 18 años");
  assert.strictEqual(L.costoLicencia("cdmx").tipo, "A");
  assert.deepStrictEqual(L.tablaLicencia("cdmx").vigencias, [3, "unica", "permanente"]);
});

prueba("cifras 2026 de Jalisco", () => {
  const p = L.paginaLicencia("jal");
  assert.ok(new URL(p.url).hostname.endsWith(".jalisco.gob.mx") && new URL(p.citas).hostname.endsWith(".jalisco.gob.mx"));
  assert.deepStrictEqual(p.tipos.auto.costos, { nueva: 913, canje: 766 });
  assert.deepStrictEqual(p.tipos.moto.costos, { nueva: 600, canje: 500 });
  assert.deepStrictEqual(p.tipos.chofer.costos, { nueva: 1030, canje: 913 });
  assert.deepStrictEqual(p.tipos.publico.costos, { nueva: 1251 });
  assert.deepStrictEqual(p.tipos.permisoMenor.costos, { "6m": 557, 1: 1143 });
  assert.strictEqual(p.permanente, false); assert.strictEqual(p.duplicado, null);
  assert.strictEqual(p.vigenciaAnios, 4); assert.strictEqual(p.vigenciaEstimada, true, "4 años es de una sola fuente");
  let r = L.costoLicencia("jal", { tipo: "auto", vigencia: "canje", duplicado: true });
  assert.strictEqual(r.total, 766, "sin monto de reposición"); assert.strictEqual(r.etiqueta, "Refrendo (renovación)");
  r = L.costoLicencia("jal", { tipo: "auto" });
  assert.strictEqual(r.vigencia, "nueva", "sin años: la primera vez"); assert.strictEqual(r.total, 913);
  r = L.costoLicencia("jal", { tipo: "permisoMenor", vigencia: "6m" });
  assert.strictEqual(r.total, 557); assert.strictEqual(r.porAnio, null);
  r = L.costoLicencia("jal", { tipo: "permisoMenor" });
  assert.strictEqual(r.vigencia, 1); assert.strictEqual(r.total, 1143);
  r = L.costoLicencia("jal", { tipo: "publico", vigencia: "canje" });
  assert.strictEqual(r.vigencia, "nueva"); assert.strictEqual(r.ajustada, true);
});

prueba("cifras 2026 de Veracruz", () => {
  const p = L.paginaLicencia("ver");
  assert.ok(new URL(p.url).hostname.endsWith("veracruz.gob.mx"));
  assert.deepStrictEqual(p.tipos.C.costos, { nueva: 1942, canje: 976, permanente: 1655 });
  assert.deepStrictEqual(p.tipos.D.costos, { nueva: 1390, canje: 838, permanente: 1380 });
  assert.deepStrictEqual(p.tipos.B.costos, { nueva: 2289, canje: 1144, permanente: 2003 });
  assert.deepStrictEqual(p.tipos.A.costos, { nueva: 2432, canje: 1287, permanente: 2146 });
  assert.deepStrictEqual(p.tipos.permisoMenor.costos, { unica: 1144 });
  assert.strictEqual(p.curso, 286); assert.strictEqual(p.permanente, true);
  // El canje cuesta cerca de la mitad de la nueva y la permanente, menos que la nueva.
  for (const t of ["A", "B", "C", "D"]) { const c = p.tipos[t].costos; assert.ok(c.canje / c.nueva > 0.45 && c.canje / c.nueva < 0.65, t); }
  for (const t of ["A", "B", "C", "D"]) assert.ok(p.tipos[t].costos.permanente < p.tipos[t].costos.nueva, t);
  let r = L.costoLicencia("ver", { tipo: "C", vigencia: "canje", duplicado: true });
  assert.strictEqual(r.costo, 976); assert.strictEqual(r.duplicado, 552); assert.strictEqual(r.total, 1528);
  assert.strictEqual(r.costo2025, 966); assert.strictEqual(r.aumento, 10); assert.strictEqual(r.estimado, false);
  r = L.costoLicencia("ver", { tipo: "D", vigencia: "canje" });
  assert.strictEqual(r.estimado, true, "canje de moto de una sola fuente");
  assert.strictEqual(L.costoLicencia("ver", { tipo: "D", vigencia: "nueva" }).estimado, false);
  r = L.costoLicencia("ver", { tipo: "A", vigencia: "permanente", duplicado: true });
  assert.strictEqual(r.total, 2146 + 572); assert.strictEqual(r.costo2025, null);
  r = L.costoLicencia("ver", { tipo: "permisoMenor", duplicado: true });
  assert.strictEqual(r.total, 1144, "el permiso no tiene duplicado"); assert.strictEqual(r.etiqueta, "Vigencia limitada");
  const tabla = L.tablaLicencia("ver");
  assert.deepStrictEqual(tabla.vigencias, ["nueva", "canje", "unica", "permanente"]);
  assert.deepStrictEqual(tabla.filas.find(f => f.tipo === "D").estimadas, ["canje"]);
  // Datos raros en los tres estados nuevos: sin NaN y con un total positivo.
  for (const c of ["cdmx", "jal", "ver"]) for (const e of [{}, { tipo: "zzz", vigencia: "abc" }, { tipo: "__proto__", vigencia: -3 }, { tipo: "constructor", vigencia: 1e30 }, { vigencia: "toString" }, { vigencia: 0.5 }, { tipo: null, vigencia: null, duplicado: "si" }, { vigencia: "x".repeat(500) }]) {
    const x = L.costoLicencia(c, e);
    finito(x, c + " " + JSON.stringify(e));
    assert.ok(x.total > 0 && Number.isFinite(x.total), c + " " + JSON.stringify(e));
  }
});

prueba("páginas de los estados nuevos", () => {
  const cdmx = leer("tramites/licencia/ciudad-de-mexico/index.html");
  for (const m of ["31 de diciembre de 2026", "30 de abril de 2027", "licenciapermanente.cdmx.gob.mx", "licencias.cdmx.gob.mx", "Llave CDMX", "$1,049", "$508", "etiquetaVigencia"]) assert.ok(cdmx.includes(m), "CDMX: " + m);
  const jal = leer("tramites/licencia/jalisco/index.html");
  for (const m of ["4 años", "estimado", "$456.50", "$383", "50%", "75 años", "$766", "una sola fuente"]) assert.ok(jal.includes(m), "Jalisco: " + m);
  const ver = leer("tramites/licencia/veracruz/index.html");
  for (const m of ["50 años", "$286", "$552", "$572", "$2,003", "N+", "estimado", "RNOA", "$1,931"]) assert.ok(ver.includes(m), "Veracruz: " + m);
  for (const s of ["ciudad-de-mexico", "jalisco", "veracruz"]) {
    assert.ok(leer("tramites/index.html").includes('href="licencia/' + s + '/"'), "índice de trámites: " + s);
    assert.ok(leer("index.html").includes('href="tramites/licencia/' + s + '/"'), "portada: " + s);
  }
});

prueba("cifras 2026 de Puebla", () => {
  const p = L.paginaLicencia("pue");
  assert.strictEqual(p.nombre, "Puebla"); assert.strictEqual(p.slug, "puebla");
  for (const u of [p.url, p.citas]) assert.ok(new URL(u).hostname.endsWith(".puebla.gob.mx"), u);
  assert.deepStrictEqual(p.tipos.particular.costos, { 3: 895, 5: 1385 });
  assert.deepStrictEqual(p.tipos.mercantil.costos, { 3: 1695 });
  assert.deepStrictEqual(p.tipos.publico.costos, { 3: 2210 }); assert.strictEqual(p.tipos.publico.estimado, true, "$2,210 o $1,210");
  assert.deepStrictEqual(p.tipos.permiso.costos, { "6m": 560 });
  assert.strictEqual(p.duplicado, 555); assert.strictEqual(p.duplicadoPermanente, 1555); assert.strictEqual(p.examen, 165); assert.strictEqual(p.permanente, false);
  let r = L.costoLicencia("pue", { tipo: "particular", vigencia: 5, duplicado: true });
  assert.strictEqual(r.costo, 1385); assert.strictEqual(r.porAnio, 277); assert.strictEqual(r.duplicado, 555); assert.strictEqual(r.total, 1940);
  assert.ok(r.porAnio < L.costoLicencia("pue", { tipo: "particular", vigencia: 3 }).porAnio, "5 años sale más barato por año");
  r = L.costoLicencia("pue", { tipo: "mercantil", vigencia: 5, duplicado: true });
  assert.strictEqual(r.vigencia, 3); assert.strictEqual(r.ajustada, true); assert.strictEqual(r.duplicado, 735); assert.strictEqual(r.total, 2430);
  r = L.costoLicencia("pue", { tipo: "permiso", duplicado: true });
  assert.strictEqual(r.vigencia, "6m"); assert.strictEqual(r.total, 560, "el permiso no tiene duplicado"); assert.strictEqual(r.etiqueta, "6 meses");
  assert.strictEqual(L.costoLicencia("pue", { tipo: "publico" }).estimado, true);
  assert.deepStrictEqual(L.tablaLicencia("pue").vigencias, ["6m", 3, 5]);
});

prueba("cifras 2026 de Guanajuato", () => {
  const p = L.paginaLicencia("gto");
  assert.strictEqual(p.slug, "guanajuato");
  for (const u of [p.url, p.citas]) assert.ok(new URL(u).hostname.endsWith(".guanajuato.gob.mx"), u);
  assert.deepStrictEqual(p.tipos.A.costos, { 2: 936, 3: 1189, 5: 1420 });
  assert.deepStrictEqual(p.tipos.D.costos, { 2: 481, 3: 661, 5: 954 });
  assert.deepStrictEqual(p.tipos.C.costos, { 2: 1001, 3: 1200, 5: 1550 });
  assert.deepStrictEqual(p.tipos.B.costos, p.tipos.A.costos); assert.strictEqual(p.tipos.B.estimado, true);
  assert.deepStrictEqual(p.tipos.permisoA.costos, { unica: 936 }); assert.deepStrictEqual(p.tipos.permisoD.costos, { unica: 481 });
  assert.strictEqual(p.duplicado, 298); assert.strictEqual(p.permanente, false);
  // Más años, más caro, pero más barato por año.
  for (const t of ["A", "C", "D"]) { const c = p.tipos[t].costos; assert.ok(c[2] < c[3] && c[3] < c[5], t); assert.ok(c[5] / 5 < c[3] / 3 && c[3] / 3 < c[2] / 2, t); }
  let r = L.costoLicencia("gto", { tipo: "A", vigencia: 5, duplicado: true });
  assert.strictEqual(r.porAnio, 284); assert.strictEqual(r.total, 1420 + 298);
  r = L.costoLicencia("gto", { tipo: "C", vigencia: 2 });
  assert.strictEqual(r.estimado, true, "$1,001 o $1,000"); assert.strictEqual(L.costoLicencia("gto", { tipo: "C", vigencia: 3 }).estimado, false);
  r = L.costoLicencia("gto", { tipo: "A", vigencia: 4 });
  assert.strictEqual(r.vigencia, 3); assert.strictEqual(r.ajustada, true);
  r = L.costoLicencia("gto", { tipo: "permisoD", duplicado: true });
  assert.strictEqual(r.total, 481); assert.strictEqual(r.etiqueta, "Permiso de menor");
  assert.deepStrictEqual(L.tablaLicencia("gto").filas.find(f => f.tipo === "C").estimadas, [2]);
});

prueba("cifras 2026 de Nuevo León", () => {
  const p = L.paginaLicencia("nl");
  assert.strictEqual(p.slug, "nuevo-leon"); assert.ok(new URL(p.url).hostname.endsWith("icvnl.gob.mx"));
  for (const t of ["auto", "chofer", "moto"]) assert.deepStrictEqual(p.tipos[t].costos, { 3: 938, 5: 1408 }, t);
  assert.ok(!p.tipos.auto.estimado); assert.strictEqual(p.tipos.chofer.estimado, true); assert.strictEqual(p.tipos.moto.estimado, true);
  // 8 y 12 cuotas de la UMA de 2026.
  const C = require("../assets/calc.js");
  const uma = C.DATOS.uma;
  assert.strictEqual(Math.round(8 * uma), 938); assert.strictEqual(Math.round(12 * uma), 1408);
  assert.deepStrictEqual(p.cuotas, { 3: 8, 5: 12 });
  assert.strictEqual(p.duplicado, null); assert.strictEqual(p.permanente, false);
  const r = L.costoLicencia("nl", { tipo: "auto", vigencia: 3, duplicado: true });
  assert.strictEqual(r.total, 938, "sin reposición confirmada"); assert.strictEqual(r.porAnio, 313);
  assert.strictEqual(L.costoLicencia("nl").vigencia, 5);
  // Datos raros en los tres estados nuevos: sin NaN y con un total positivo.
  for (const c of ["pue", "gto", "nl"]) for (const e of [{}, { tipo: "zzz", vigencia: "abc" }, { tipo: "__proto__", vigencia: -3 }, { tipo: "constructor", vigencia: 1e30 }, { vigencia: "toString" }, { vigencia: 0.5 }, { tipo: null, vigencia: null, duplicado: "si" }, { vigencia: "x".repeat(500) }]) {
    const x = L.costoLicencia(c, e);
    finito(x, c + " " + JSON.stringify(e));
    assert.ok(x.total > 0 && Number.isFinite(x.total), c + " " + JSON.stringify(e));
  }
});

prueba("páginas de Puebla, Guanajuato y Nuevo León", () => {
  const pue = leer("tramites/licencia/puebla/index.html");
  for (const m of ["$1,210", "$1,555", "$165", "$277", "citasenlinea.puebla.gob.mx", "licencia digital", "estimado", "una sola fuente"]) assert.ok(pue.includes(m), "Puebla: " + m);
  const gto = leer("tramites/licencia/guanajuato/index.html");
  for (const m of ["$1,000", "$284", "$780", "estimado", "una sola fuente", "licenciadeconducir.guanajuato.gob.mx", "app de licencia digital"]) assert.ok(gto.includes(m), "Guanajuato: " + m);
  const nl = leer("tramites/licencia/nuevo-leon/index.html");
  for (const m of ["cuotas", "$117.31", "70%", "Renovación Web", "renovación exprés", "estimado", "mantenimiento", "una sola fuente"]) assert.ok(nl.includes(m), "Nuevo León: " + m);
  for (const s of ["puebla", "guanajuato", "nuevo-leon"]) {
    assert.ok(leer("tramites/index.html").includes('href="licencia/' + s + '/"'), "índice de trámites: " + s);
    assert.ok(leer("index.html").includes('href="tramites/licencia/' + s + '/"'), "portada: " + s);
    assert.ok(leer("tramites/licencia/index.html").includes('<a class="tema" href="' + s + '/">'), "tarjeta en la lista: " + s);
  }
});

prueba("cifras 2026 de Chiapas", () => {
  const p = L.paginaLicencia("chis");
  assert.strictEqual(p.nombre, "Chiapas"); assert.strictEqual(p.slug, "chiapas");
  for (const u of [p.url, p.citas, p.requisitos]) assert.ok(new URL(u).hostname.endsWith(".finanzaschiapas.gob.mx"), u);
  assert.deepStrictEqual(p.tipos.auto.costos, { 1: 864, 2: 1272, 3: 1330, 4: 1738, 5: 2088 });
  assert.deepStrictEqual(p.tipos.autoCanje.costos, { 2: 922, 3: 1214, 4: 1330, 5: 1738 });
  assert.deepStrictEqual(p.tipos.moto.costos, { 1: 631, 2: 747, 3: 864, 4: 922, 5: 1214 });
  assert.deepStrictEqual(p.tipos.motoCanje.costos, { 2: 572, 3: 689, 4: 864, 5: 922 });
  assert.deepStrictEqual(p.tipos.chofer.costos, { 1: 981, 2: 1505, 3: 1855, 4: 2438, 5: 3021 });
  assert.deepStrictEqual(p.tipos.choferCanje.costos, { 2: 1214, 3: 1330, 4: 1622, 5: 1972 });
  assert.deepStrictEqual(p.tipos.permisoMenor.costos, { 1: 864 });
  assert.strictEqual(p.duplicado, 456); assert.strictEqual(p.examen, 159); assert.strictEqual(p.permanente, false);
  // Cada tarifa de 2026 es la de 2025 más $106 (la de chofer de 1 año, $107, por redondeo).
  for (const [t, c] of Object.entries(p.costos2025)) for (const [v, antes] of Object.entries(c)) assert.strictEqual(p.tipos[t].costos[v] - antes, t === "chofer" && v === "1" ? 107 : 106, `${t} ${v}`);
  // El canje cuesta menos que la licencia nueva.
  for (const t of ["auto", "moto", "chofer"]) for (const v of [2, 3, 4, 5]) assert.ok(p.tipos[t + "Canje"].costos[v] < p.tipos[t].costos[v], t + " " + v);
  let r = L.costoLicencia("chis", { tipo: "autoCanje", vigencia: 5, duplicado: true });
  assert.strictEqual(r.costo, 1738); assert.strictEqual(r.porAnio, 348); assert.strictEqual(r.total, 1738 + 456);
  assert.strictEqual(r.costo2025, 1632); assert.strictEqual(r.aumento, 106); assert.strictEqual(r.estimado, false);
  r = L.costoLicencia("chis", { tipo: "auto" });
  assert.strictEqual(r.vigencia, 5); assert.strictEqual(r.total, 2088); assert.strictEqual(r.porAnio, 418);
  assert.strictEqual(L.costoLicencia("chis", { tipo: "auto", vigencia: 1 }).costo2025, null, "el de 1 año de 2025 está en disputa");
  assert.strictEqual(L.costoLicencia("chis", { tipo: "chofer", vigencia: 4 }).estimado, true);
  assert.strictEqual(L.costoLicencia("chis", { tipo: "chofer", vigencia: 5 }).estimado, false);
  assert.strictEqual(L.costoLicencia("chis", { tipo: "choferCanje", vigencia: 2 }).estimado, true);
  assert.strictEqual(L.costoLicencia("chis", { tipo: "motoCanje", vigencia: 4 }).estimado, true);
  r = L.costoLicencia("chis", { tipo: "autoCanje", vigencia: 1 });
  assert.strictEqual(r.vigencia, 2); assert.strictEqual(r.ajustada, true, "el canje no es de 1 año");
  r = L.costoLicencia("chis", { tipo: "permisoMenor", vigencia: 5, duplicado: true });
  assert.strictEqual(r.vigencia, 1); assert.strictEqual(r.total, 864, "sin reposición de menores");
  assert.deepStrictEqual(L.tablaLicencia("chis").vigencias, [1, 2, 3, 4, 5]);
  assert.deepStrictEqual(L.tablaLicencia("chis").filas.find(f => f.tipo === "chofer").estimadas, [1, 4]);
});

prueba("cifras 2026 de Michoacán", () => {
  const p = L.paginaLicencia("mich");
  assert.strictEqual(p.nombre, "Michoacán"); assert.strictEqual(p.slug, "michoacan");
  for (const u of [p.url, p.citas]) assert.ok(new URL(u).hostname.endsWith("michoacan.gob.mx"), u);
  assert.deepStrictEqual(p.tipos.auto.costos, { 2: 1216, 4: 1780, 5: 2059, permanente: 2887 });
  assert.deepStrictEqual(p.tipos.moto.costos, { 2: 735, 4: 966, 5: 1291, permanente: 2138 });
  assert.deepStrictEqual(p.tipos.chofer.costos, { 2: 1628, 4: 2486, 5: 2833 });
  assert.deepStrictEqual(p.tipos.publico.costos, { 3: 2070, 5: 2540 }); assert.strictEqual(p.tipos.publico.estimado, true);
  assert.deepStrictEqual(p.tipos.permisoAuto.costos, { 1: 604 }); assert.deepStrictEqual(p.tipos.permisoMoto.costos, { 1: 469 });
  assert.strictEqual(p.duplicado, 515); assert.strictEqual(p.permanente, true);
  assert.deepStrictEqual(p.examenes, { conocimientos: 129, medico: 143 }); assert.deepStrictEqual(p.examenesOtros, { conocimientos: 134, medico: 148 });
  // Más años, más caro, pero más barato por año.
  for (const t of ["auto", "moto", "chofer"]) { const c = p.tipos[t].costos; assert.ok(c[2] < c[4] && c[4] < c[5], t); assert.ok(c[4] / 4 < c[2] / 2, t); }
  for (const t of ["auto", "chofer"]) { const c = p.tipos[t].costos; assert.ok(c[5] / 5 < c[4] / 4, t); }
  // En moto, la de 5 años sale más cara por año que la de 4 ($258 contra $242).
  assert.ok(p.tipos.moto.costos[5] / 5 > p.tipos.moto.costos[4] / 4);
  let r = L.costoLicencia("mich", { tipo: "auto", vigencia: "permanente", duplicado: true });
  assert.strictEqual(r.costo, 2887); assert.strictEqual(r.porAnio, null); assert.strictEqual(r.total, 2887 + 515);
  r = L.costoLicencia("mich", { tipo: "auto", vigencia: 5 });
  assert.strictEqual(r.porAnio, 412); assert.strictEqual(r.ajustada, false);
  r = L.costoLicencia("mich", { tipo: "auto", vigencia: 3 });
  assert.strictEqual(r.vigencia, 2); assert.strictEqual(r.ajustada, true, "no hay de 3 años");
  r = L.costoLicencia("mich", { tipo: "chofer", vigencia: "permanente" });
  assert.strictEqual(r.vigencia, 5); assert.strictEqual(r.ajustada, true, "el chofer no tiene permanente");
  r = L.costoLicencia("mich", { tipo: "permisoMoto", duplicado: true });
  assert.strictEqual(r.total, 469);
  assert.deepStrictEqual(L.tablaLicencia("mich").vigencias, [1, 2, 3, 4, 5, "permanente"]);
});

prueba("cifras 2026 de Oaxaca", () => {
  const p = L.paginaLicencia("oax");
  assert.strictEqual(p.nombre, "Oaxaca"); assert.strictEqual(p.slug, "oaxaca");
  assert.ok(new URL(p.url).hostname.endsWith("oaxaca.gob.mx"));
  for (const u of [p.citas, p.examenUrl]) assert.ok(new URL(u).hostname.endsWith(".semovioaxaca.gob.mx"), u);
  assert.deepStrictEqual(p.tipos.B.costos, { 2: 788, 3: 1051, 5: 1445, permanente: 3285 });
  assert.deepStrictEqual(p.tipos.A.costos, { 2: 657, 3: 920, 5: 1051, permanente: 3285 });
  for (const t of ["C", "D", "E"]) assert.strictEqual(p.tipos[t].estimado, true, t);
  assert.deepStrictEqual(p.tipos.FG.costos, { 2: 699, 3: 855, 5: 1088 }); assert.deepStrictEqual(p.tipos.FG.estimado, ["3"]);
  assert.strictEqual(p.duplicado, 525); assert.strictEqual(p.duplicadoPermanente, 1971); assert.strictEqual(p.permanente, true);
  // Las cuotas son UMA de 2026 (redondeadas a pesos) más 12%.
  const uma = require("../assets/calc.js").DATOS.uma;
  for (const [t, cs] of Object.entries(p.cuotas)) for (const [v, n] of Object.entries(cs)) assert.strictEqual(Math.round(Math.round(n * uma) * 1.12), p.tipos[t].costos[v], `${t} ${v}: ${n} UMA`);
  assert.strictEqual(Math.round(Math.round(15 * uma) * 1.12), 1971, "reposición de la permanente: 15 UMA");
  let r = L.costoLicencia("oax", { tipo: "B", vigencia: 5, duplicado: true });
  assert.strictEqual(r.porAnio, 289); assert.strictEqual(r.total, 1445 + 525);
  r = L.costoLicencia("oax", { tipo: "A", vigencia: "permanente" });
  assert.strictEqual(r.costo, 3285); assert.strictEqual(r.etiqueta, "Permanente");
  r = L.costoLicencia("oax", { tipo: "C", vigencia: "permanente" });
  assert.strictEqual(r.vigencia, 5); assert.strictEqual(r.ajustada, true, "el tipo C no tiene permanente"); assert.strictEqual(r.estimado, true);
  assert.strictEqual(L.costoLicencia("oax", { tipo: "FG", vigencia: 3 }).estimado, true);
  assert.strictEqual(L.costoLicencia("oax", { tipo: "FG", vigencia: 2 }).estimado, false);
  assert.strictEqual(L.costoLicencia("oax", { tipo: "B", vigencia: 4 }).vigencia, 3);
  assert.deepStrictEqual(L.tablaLicencia("oax").vigencias, [2, 3, 5, "permanente"]);
  // Datos raros en los tres estados nuevos: sin NaN y con un total positivo.
  for (const c of ["chis", "mich", "oax"]) for (const e of [{}, { tipo: "zzz", vigencia: "abc" }, { tipo: "__proto__", vigencia: -3 }, { tipo: "constructor", vigencia: 1e30 }, { vigencia: "toString" }, { vigencia: 0.5 }, { tipo: null, vigencia: null, duplicado: "si" }, { vigencia: "x".repeat(500) }]) {
    const x = L.costoLicencia(c, e);
    finito(x, c + " " + JSON.stringify(e));
    assert.ok(x.total > 0 && Number.isFinite(x.total), c + " " + JSON.stringify(e));
  }
});

prueba("páginas de Chiapas, Michoacán y Oaxaca", () => {
  const chis = leer("tramites/licencia/chiapas/index.html");
  for (const m of ["$159", "$150", "$106", "$980", "solo extranjeros", "licencia-req.asp", "55", "estimado", "línea de captura", "$1,166"]) assert.ok(chis.includes(m), "Chiapas: " + m);
  const mich = leer("tramites/licencia/michoacan/index.html");
  for (const m of ["$129", "$134", "$143", "$148", "disputa", "$242", "App Michoacán", "rnoa.dif.gob.mx", "5 UMA", "$1,628", "$2,299", "estimad"]) assert.ok(mich.includes(m), "Michoacán: " + m);
  const oax = leer("tramites/licencia/oaxaca/index.html");
  for (const m of ["$117.31", "12%", "$1,971", "$526", "$854", "estimado", "examen.dle.semovioaxaca.gob.mx", "app", "línea de captura"]) assert.ok(oax.includes(m), "Oaxaca: " + m);
  for (const s of ["chiapas", "michoacan", "oaxaca"]) {
    assert.ok(leer("tramites/index.html").includes('href="licencia/' + s + '/"'), "índice de trámites: " + s);
    assert.ok(leer("index.html").includes('href="tramites/licencia/' + s + '/"'), "portada: " + s);
    assert.ok(leer("tramites/licencia/index.html").includes('<a class="tema" href="' + s + '/">'), "tarjeta en la lista: " + s);
    assert.ok(leer("README.md").includes("licencia/" + s), "README: " + s);
  }
});

prueba("cifras 2026 de Chihuahua", () => {
  const p = L.paginaLicencia("chih");
  assert.strictEqual(p.nombre, "Chihuahua"); assert.strictEqual(p.slug, "chihuahua");
  for (const u of [p.url, p.citas, p.pagos]) assert.ok(new URL(u).hostname.endsWith(".chihuahua.gob.mx"), u);
  assert.deepStrictEqual(p.tipos.auto.costos, { 1: 559, 3: 1402, 6: 1878 });
  assert.deepStrictEqual(p.tipos.chofer.costos, { 1: 571, 3: 1454, 6: 1952 });
  assert.deepStrictEqual(p.tipos.moto.costos, { 1: 404, 3: 751, 6: 947 });
  for (const t of ["carga", "pasajeros", "menor"]) assert.strictEqual(p.tipos[t].estimado, true, t);
  for (const t of ["auto", "chofer", "moto"]) assert.ok(!p.tipos[t].estimado, t);
  assert.strictEqual(p.examen, 277); assert.deepStrictEqual(p.examenOtros, [257, 268]);
  assert.strictEqual(p.permanente, false); assert.strictEqual(p.duplicado, null);
  // Todo Sobre Autos: la primera vez ($836, $1,679 y $2,155) es la licencia más el examen.
  assert.deepStrictEqual([1, 3, 6].map(v => p.tipos.auto.costos[v] + p.examen), [836, 1679, 2155]);
  // Más años, más barato por año; el chofer cuesta más que el automovilista y éste más que la moto.
  for (const t of ["auto", "chofer", "moto"]) { const c = p.tipos[t].costos; assert.ok(c[6] / 6 < c[3] / 3 && c[3] / 3 < c[1], t); }
  for (const v of [1, 3, 6]) assert.ok(p.tipos.moto.costos[v] < p.tipos.auto.costos[v] && p.tipos.auto.costos[v] < p.tipos.chofer.costos[v], String(v));
  let r = L.costoLicencia("chih", { tipo: "auto", vigencia: 6, duplicado: true });
  assert.strictEqual(r.porAnio, 313); assert.strictEqual(r.ahorro, 559 * 6 - 1878); assert.strictEqual(r.total, 1878, "sin precio de reposición");
  r = L.costoLicencia("chih", { tipo: "auto", vigencia: 5 });
  assert.strictEqual(r.vigencia, 3); assert.strictEqual(r.ajustada, true, "no hay de 5 años");
  r = L.costoLicencia("chih", { tipo: "carga", vigencia: 1 });
  assert.strictEqual(r.vigencia, 6); assert.strictEqual(r.estimado, true);
  assert.strictEqual(L.costoLicencia("chih", { tipo: "auto", vigencia: "permanente" }).vigencia, 6, "sin permanente");
  assert.deepStrictEqual(L.tablaLicencia("chih").vigencias, [1, 3, 6]);
});

prueba("cifras 2026 de Guerrero", () => {
  const p = L.paginaLicencia("gro");
  assert.strictEqual(p.nombre, "Guerrero"); assert.strictEqual(p.slug, "guerrero");
  for (const u of [p.url, p.citas, p.acuerdo]) assert.ok(new URL(u).hostname.endsWith("guerrero.gob.mx"), u);
  assert.ok(new URL(p.leyAtoyac).hostname.endsWith("congresogro.gob.mx"));
  assert.deepStrictEqual(p.tipos.auto.costos, { 3: 416.45, 5: 598.28 });
  assert.deepStrictEqual(p.tipos.moto.costos, { 3: 249.87, 5: 328.47 });
  assert.deepStrictEqual(p.tipos.chofer.costos, { 3: 560.74, 5: 771.9 });
  assert.deepStrictEqual(p.tipos.menor.costos, { "6m": 811.79 }); assert.deepStrictEqual(p.tipos.provisional.costos, { unica: 207.84 });
  // Ninguna cifra coincide en dos fuentes: todo es estimado.
  for (const [k, t] of Object.entries(p.tipos)) assert.strictEqual(t.estimado, true, k);
  assert.strictEqual(p.permanente, false); assert.strictEqual(p.duplicado, 287.41);
  assert.deepStrictEqual(p.duplicadoPorVigencia, { 3: 287.41, 5: 389.47 }); assert.strictEqual(p.descuentoTarjetaDorada, 0.5);
  // adn40 da $240 y $345 con Tarjeta Dorada: sin descuento, $480 y $690.
  assert.deepStrictEqual(p.fuentesAuto.adn40, [240 / p.descuentoTarjetaDorada, 345 / p.descuentoTarjetaDorada]);
  // El rango de la portada y la página: de $410 a $551 por 3 años y de $505 a $690 por 5 (sin la ley municipal).
  const guias = Object.entries(p.fuentesAuto).filter(([f]) => !/Atoyac/.test(f)).map(([, x]) => x);
  assert.deepStrictEqual([Math.min(...guias.map(x => x[0])), Math.round(Math.max(...guias.map(x => x[0])))], [410, 551]);
  assert.deepStrictEqual([Math.round(Math.min(...guias.map(x => x[1]))), Math.max(...guias.map(x => x[1]))], [505, 690]);
  let r = L.costoLicencia("gro", { tipo: "auto", vigencia: 3 });
  assert.strictEqual(r.costo, 416.45); assert.strictEqual(r.porAnio, 139); assert.strictEqual(r.estimado, true);
  r = L.costoLicencia("gro", { tipo: "menor", vigencia: 5, duplicado: true });
  assert.strictEqual(r.vigencia, "6m"); assert.strictEqual(r.total, 811.79); assert.strictEqual(r.porAnio, null);
  r = L.costoLicencia("gro", { tipo: "provisional" });
  assert.strictEqual(r.vigencia, "unica"); assert.strictEqual(r.etiqueta, "Hasta 30 días");
  assert.strictEqual(L.costoLicencia("gro", { tipo: "chofer", vigencia: "permanente" }).vigencia, 5, "sin permanente");
  assert.deepStrictEqual(L.tablaLicencia("gro").vigencias, ["6m", 3, 5, "unica"]);
});

prueba("cifras 2026 de Baja California", () => {
  const p = L.paginaLicencia("bc");
  assert.strictEqual(p.nombre, "Baja California"); assert.strictEqual(p.slug, "baja-california");
  for (const u of [p.url, p.citas]) assert.ok(/\.e?bajacalifornia\.gob\.mx$/.test(new URL(u).hostname), u);
  assert.deepStrictEqual(p.tipos.auto.costos, { 3: 1134.72, 5: 1512.96 });
  assert.deepStrictEqual(p.tipos.choferC.costos, { 3: 1294.82, 5: 1726.43 });
  assert.deepStrictEqual(p.tipos.autoRev.costos, { 3: 1007.19, 5: 1342.92 }); assert.strictEqual(p.tipos.autoRev.estimado, true);
  assert.deepStrictEqual(p.tipos.choferCRev.costos, { 3: 1167.29, 5: 1556.4 }); assert.strictEqual(p.tipos.choferCRev.estimado, true);
  assert.deepStrictEqual(p.tipos.menor.costos, { 1: 837.97 });
  assert.strictEqual(p.choferABD, 2135.02); assert.strictEqual(p.provisional, 972.07);
  assert.strictEqual(p.permanente, false); assert.strictEqual(p.duplicado, null);
  // La revalidación cuesta $127.53 menos por 3 años en auto y en chofer C.
  assert.strictEqual(Math.round((p.tipos.auto.costos[3] - p.tipos.autoRev.costos[3]) * 100), 12753);
  assert.strictEqual(Math.round((p.tipos.choferC.costos[3] - p.tipos.choferCRev.costos[3]) * 100), 12753);
  // De junio a diciembre todas las tarifas subieron lo mismo (1.3%).
  for (const [t, c] of Object.entries(p.junio)) for (const [v, antes] of Object.entries(c)) {
    const f = p.tipos[t].costos[v] / antes;
    assert.ok(f > 1.012 && f < 1.0135, `${t} ${v}: ${f}`);
  }
  let r = L.costoLicencia("bc", { tipo: "auto", vigencia: 5 });
  assert.strictEqual(r.total, 1512.96); assert.strictEqual(r.porAnio, 303); assert.strictEqual(r.estimado, false);
  r = L.costoLicencia("bc", { tipo: "auto", vigencia: 6 });
  assert.strictEqual(r.vigencia, 5); assert.strictEqual(r.ajustada, true, "la de 6 años está en disputa");
  r = L.costoLicencia("bc", { tipo: "autoRev", vigencia: 3, duplicado: true });
  assert.strictEqual(r.total, 1007.19); assert.strictEqual(r.estimado, true);
  assert.deepStrictEqual(L.tablaLicencia("bc").vigencias, [1, 3, 5]);
  // Datos raros en los tres estados nuevos: sin NaN y con un total positivo.
  for (const c of ["chih", "gro", "bc"]) for (const e of [{}, { tipo: "zzz", vigencia: "abc" }, { tipo: "__proto__", vigencia: -3 }, { tipo: "constructor", vigencia: 1e30 }, { vigencia: "toString" }, { vigencia: 0.5 }, { tipo: null, vigencia: null, duplicado: "si" }, { vigencia: "x".repeat(500) }]) {
    const x = L.costoLicencia(c, e);
    finito(x, c + " " + JSON.stringify(e));
    assert.ok(x.total > 0 && Number.isFinite(x.total), c + " " + JSON.stringify(e));
  }
});

prueba("páginas de Chihuahua, Guerrero y Baja California", () => {
  const chih = leer("tramites/licencia/chihuahua/index.html");
  for (const m of ["$277", "$257", "$268", "$836", "$2,155", "$313", "$1,476", "$550", "Licencia Digital Chihuahua", "ipagos.chihuahua.gob.mx", "Ciudad Juárez", "estimado"]) assert.ok(chih.includes(m), "Chihuahua: " + m);
  const gro = leer("tramites/licencia/guerrero/index.html");
  for (const m of ["$389.47", "$175.97", "Tarjeta Dorada", "$240", "$345", "$480", "$690", "$410", "$660", "$515", "$583", "$550.85", "$450.23", "$318.27", "$477.40", "ADVALREGRECOLICPER.pdf", "ley-numero-355", "estimado", "no hay una tarifa única"]) assert.ok(gro.toLowerCase().includes(m.toLowerCase()), "Guerrero: " + m);
  const bc = leer("tramites/licencia/baja-california/index.html");
  for (const m of ["$2,135.02", "$972.07", "$1,120.10", "$1,493.46", "$1,096", "$972", "$837", "$828.64", "6 años", "disputa", "Licencia Joven", "Recaudación de Rentas", "25%", "estimad"]) assert.ok(bc.includes(m), "Baja California: " + m);
  for (const s of ["chihuahua", "guerrero", "baja-california"]) {
    assert.ok(leer("tramites/index.html").includes('href="licencia/' + s + '/"'), "índice de trámites: " + s);
    assert.ok(leer("index.html").includes('href="tramites/licencia/' + s + '/"'), "portada: " + s);
    assert.ok(leer("tramites/licencia/index.html").includes('<a class="tema" href="' + s + '/">'), "tarjeta en la lista: " + s);
    assert.ok(leer("README.md").includes("licencia/" + s), "README: " + s);
    assert.ok(leer("tramites/licencia/" + s + "/index.html").includes('href="../../../auto/tenencia/' + s + '/"'), "enlace a la tenencia: " + s);
  }
});

prueba("cifras 2026 de Tamaulipas", () => {
  const p = L.paginaLicencia("tamps");
  assert.strictEqual(p.nombre, "Tamaulipas"); assert.strictEqual(p.slug, "tamaulipas");
  for (const u of [p.url, p.costosPdf]) assert.ok(new URL(u).hostname.endsWith(".tamaulipas.gob.mx"), u);
  assert.deepStrictEqual(p.tipos.auto.costos, { 2: 938, permanente: 1642 });
  assert.deepStrictEqual(p.tipos.moto.costos, p.tipos.auto.costos, "moto cuesta lo mismo que automovilista");
  assert.deepStrictEqual(p.tipos.chofer.costos, { 2: 1173, permanente: 1994 });
  assert.deepStrictEqual(p.tipos.publico.costos, { 2: 1408 });
  assert.deepStrictEqual(p.tipos.aprendiz.costos, { unica: 938 });
  assert.strictEqual(p.permanente, true); assert.strictEqual(p.duplicado, null);
  // Todo sale de las UMA de la Ley de Hacienda, con la UMA 2026 de $117.31, redondeado al peso.
  for (const [t, info] of Object.entries(p.tipos)) for (const [v, u] of Object.entries(info.uma)) {
    assert.strictEqual(Math.round(u * p.uma), info.costos[v], `${t} ${v}: ${u} UMA`);
  }
  assert.strictEqual(Math.round(10 * p.uma), p.evaluacionPermanente, "evaluación de la permanente: 10 UMA");
  assert.strictEqual(Math.round(2 * p.uma), p.digital, "licencia digital: 2 UMA");
  // En enero de 2026 (UMA 2025 de $113.14) costaba menos, con las mismas UMA.
  for (const [t, c] of Object.entries(p.enero2026)) for (const [v, antes] of Object.entries(c)) {
    assert.strictEqual(Math.round(p.tipos[t].uma[v] * 113.14), antes, `${t} ${v} en enero de 2026`);
  }
  assert.deepStrictEqual(p.promoMoto, { costo: 800, hasta: "2026-12-31" });
  let r = L.costoLicencia("tamps", { tipo: "auto", vigencia: "permanente" });
  assert.strictEqual(r.total, 1642); assert.strictEqual(r.etiqueta, "Permanente"); assert.strictEqual(r.porAnio, null); assert.strictEqual(r.ajustada, false);
  r = L.costoLicencia("tamps", { tipo: "publico", vigencia: "permanente" });
  assert.strictEqual(r.vigencia, 2); assert.strictEqual(r.total, 1408); assert.strictEqual(r.ajustada, true, "transporte público solo por 2 años");
  r = L.costoLicencia("tamps", { tipo: "aprendiz", vigencia: 2, duplicado: true });
  assert.strictEqual(r.vigencia, "unica"); assert.strictEqual(r.total, 938); assert.strictEqual(r.etiqueta, "Hasta cumplir 18 años");
  assert.deepStrictEqual(L.tablaLicencia("tamps").vigencias, [2, "unica", "permanente"]);
});

prueba("cifras 2026 de Coahuila", () => {
  const p = L.paginaLicencia("coah");
  assert.strictEqual(p.nombre, "Coahuila"); assert.strictEqual(p.slug, "coahuila");
  for (const u of [p.url, p.citas, p.requisitos, p.modulos, p.pagos]) assert.ok(new URL(u).hostname.endsWith(".gob.mx"), u);
  assert.deepStrictEqual(p.tipos.A.costos, { 2: 1038, 4: 1391 });
  assert.deepStrictEqual(p.tipos.ARen.costos, { 2: 935, 4: 1288 });
  assert.deepStrictEqual(p.tipos.C.costos, { 2: 429, 4: 525 }); assert.deepStrictEqual(p.tipos.CRen.costos, { 2: 326, 4: 422 });
  assert.deepStrictEqual(p.tipos.B.costos, { 2: 996, 4: 1391 }); assert.deepStrictEqual(p.tipos.BRen.costos, { 2: 893, 4: 1288 });
  assert.deepStrictEqual(p.tipos.D.costos, { 2: 1431, 4: 2047 }); assert.deepStrictEqual(p.tipos.DRen.costos, { 2: 1328, 4: 1944 });
  assert.strictEqual(p.permanente, false);
  // Renovar cuesta $103 menos en todos los tipos y vigencias.
  for (const t of ["A", "B", "C", "D"]) for (const v of [2, 4]) assert.strictEqual(p.tipos[t].costos[v] - p.tipos[t + "Ren"].costos[v], 103, `${t} ${v}`);
  // El 50% de la particular: la mitad más $5 a $7.
  for (const [t, d] of [["A", "ADesc"], ["ARen", "ADescRen"]]) for (const v of [2, 4]) {
    const extra = p.tipos[d].costos[v] - p.tipos[t].costos[v] / 2;
    assert.ok(extra >= 5 && extra <= 7, `${d} ${v}: ${extra}`);
  }
  let r = L.costoLicencia("coah", { tipo: "A", vigencia: 4 });
  assert.strictEqual(r.total, 1391); assert.strictEqual(r.porAnio, 348); assert.strictEqual(r.estimado, false);
  r = L.costoLicencia("coah", { tipo: "CRen", vigencia: 3 });
  assert.strictEqual(r.vigencia, 2); assert.strictEqual(r.total, 326); assert.strictEqual(r.ajustada, true);
  assert.strictEqual(L.costoLicencia("coah", { tipo: "A", vigencia: "permanente" }).vigencia, 4, "sin permanente");
  assert.deepStrictEqual(L.tablaLicencia("coah").vigencias, [2, 4]);
});

prueba("cifras 2026 de Hidalgo", () => {
  const p = L.paginaLicencia("hgo");
  assert.strictEqual(p.nombre, "Hidalgo"); assert.strictEqual(p.slug, "hidalgo");
  for (const u of [p.url, p.pagos]) assert.ok(new URL(u).hostname.endsWith(".hidalgo.gob.mx"), u);
  assert.deepStrictEqual(p.tipos.B.costos, { 2: 610, 4: 1197 }); assert.deepStrictEqual(p.tipos.BRen.costos, { 2: 458, 4: 880 });
  assert.deepStrictEqual(p.tipos.C.costos, { 2: 458, 4: 880 }); assert.deepStrictEqual(p.tipos.CRen.costos, { 2: 305, 4: 587 });
  assert.deepStrictEqual(p.tipos.A.costos, { 2: 763, 4: 1424 }); assert.deepStrictEqual(p.tipos.ARen.costos, { 2: 610, 4: 1197 });
  assert.deepStrictEqual(p.tipos.menor.costos, { "6m": 763 });
  assert.strictEqual(p.permanente, false); assert.deepStrictEqual(p.duplicadoPorVigencia, { 2: 305, 4: 587 });
  // Cada escalón (chofer > automovilista > moto > reposición) es el siguiente de la misma tabla de UMA.
  assert.deepStrictEqual(p.tipos.ARen.costos, p.tipos.B.costos); assert.deepStrictEqual(p.tipos.BRen.costos, p.tipos.C.costos);
  assert.deepStrictEqual(p.tipos.CRen.costos, p.duplicadoPorVigencia);
  assert.strictEqual(Math.round(5.2 * p.uma), 610, "automovilista de 2 años: 5.2 UMA");
  let r = L.costoLicencia("hgo", { tipo: "B", vigencia: 2 });
  assert.strictEqual(r.total, 610); assert.strictEqual(r.porAnio, 305);
  r = L.costoLicencia("hgo", { tipo: "BRen", vigencia: 4, duplicado: true });
  assert.strictEqual(r.costo, 880); assert.strictEqual(r.total, 880 + 305);
  r = L.costoLicencia("hgo", { tipo: "menor", vigencia: 4, duplicado: true });
  assert.strictEqual(r.vigencia, "6m"); assert.strictEqual(r.total, 763); assert.strictEqual(r.etiqueta, "6 meses");
  assert.deepStrictEqual(L.tablaLicencia("hgo").vigencias, ["6m", 2, 4]);
  // Datos raros en los tres estados nuevos: sin NaN y con un total positivo.
  for (const c of ["tamps", "coah", "hgo"]) for (const e of [{}, { tipo: "zzz", vigencia: "abc" }, { tipo: "__proto__", vigencia: -3 }, { tipo: "constructor", vigencia: 1e30 }, { vigencia: "toString" }, { vigencia: 0.5 }, { tipo: null, vigencia: null, duplicado: "si" }, { vigencia: "x".repeat(500) }]) {
    const x = L.costoLicencia(c, e);
    finito(x, c + " " + JSON.stringify(e));
    assert.ok(x.total > 0 && Number.isFinite(x.total), c + " " + JSON.stringify(e));
  }
});

prueba("páginas de Tamaulipas, Coahuila e Hidalgo", () => {
  const tam = leer("tramites/licencia/tamaulipas/index.html");
  for (const m of ["$938", "$1,642", "$1,173", "$1,994", "$1,408", "$800", "31 de diciembre de 2026", "$905", "$1,584", "$235", "50%", "SF001", "COSTOS_DE_LIC_DE_CONDUCIR_2026_AGOSTO-DICIEMBRE.pdf", "estimad"]) assert.ok(tam.includes(m), "Tamaulipas: " + m);
  const coa = leer("tramites/licencia/coahuila/index.html");
  for (const m of ["$1,038", "$1,391", "$935", "$1,288", "$429", "$326", "$1,431", "$2,047", "$525", "$702", "$473", "$650", "Mera Mera", "$605", "6 de noviembre de 2018", "licencias-coahuila.gob.mx/Cita", "estimad"]) assert.ok(coa.includes(m), "Coahuila: " + m);
  const hgo = leer("tramites/licencia/hidalgo/index.html");
  for (const m of ["$610", "$1,197", "$458", "$880", "$305", "$587", "$763", "$1,424", "Circula Seguro", "10%", "certificado médico", "Tulancingo", "estimad"]) assert.ok(hgo.includes(m), "Hidalgo: " + m);
  for (const s of ["tamaulipas", "coahuila", "hidalgo"]) {
    assert.ok(leer("tramites/index.html").includes('href="licencia/' + s + '/"'), "índice de trámites: " + s);
    assert.ok(leer("index.html").includes('href="tramites/licencia/' + s + '/"'), "portada: " + s);
    assert.ok(leer("tramites/licencia/index.html").includes('<a class="tema" href="' + s + '/">'), "tarjeta en la lista: " + s);
    assert.ok(leer("README.md").includes("licencia/" + s), "README: " + s);
    assert.ok(leer("tramites/licencia/" + s + "/index.html").includes('href="../../../auto/tenencia/' + s + '/"'), "enlace a la tenencia: " + s);
  }
  // El descuento de motos de Tamaulipas solo se muestra hasta el 31 de diciembre de 2026.
  assert.ok(/new Date\(\)\s*<=\s*new Date\(P\.promoMoto\.hasta \+ "T23:59:59"\)/.test(tam), "promoción con fecha");
});

prueba("cifras 2026 de Sinaloa", () => {
  const p = L.paginaLicencia("sin");
  assert.strictEqual(p.nombre, "Sinaloa"); assert.strictEqual(p.slug, "sinaloa");
  for (const u of [p.url, p.citas, p.enLinea, p.retys]) assert.ok(new URL(u).hostname.endsWith(".sinaloa.gob.mx"), u);
  assert.deepStrictEqual(p.tipos.auto.costos, { 2: 684, 4: 1368 });
  assert.deepStrictEqual(p.tipos.moto.costos, { 2: 645, 4: 1290 });
  assert.deepStrictEqual(p.tipos.chofer.costos, { 2: 710, 4: 1419 });
  assert.deepStrictEqual(p.tipos.aprendiz.costos, { unica: 684 }); assert.strictEqual(p.tipos.aprendiz.estimado, true);
  // UMA de la Ley de Hacienda (art. 48) más 10% de Pro-Educación (art. 111), redondeado al peso.
  for (const [t, info] of Object.entries(p.tipos)) if (info.uma) for (const [v, u] of Object.entries(info.uma)) {
    assert.strictEqual(Math.round(u * p.uma * (1 + p.proEducacion)), info.costos[v], `${t} ${v}: ${u} UMA`);
  }
  assert.strictEqual(Math.round(p.permanenteCerrada.uma * p.uma * 1.1), p.permanenteCerrada.costo, "permanente: 18 UMA más 10%");
  assert.strictEqual(p.permanente, false, "el programa de la permanente cerró el 30 de junio de 2026");
  let r = L.costoLicencia("sin", { tipo: "auto", vigencia: 4 });
  assert.strictEqual(r.total, 1368); assert.strictEqual(r.porAnio, 342);
  r = L.costoLicencia("sin", { tipo: "chofer", vigencia: "permanente" });
  assert.strictEqual(r.vigencia, 4); assert.strictEqual(r.ajustada, true);
  r = L.costoLicencia("sin", { tipo: "aprendiz", vigencia: 2 });
  assert.strictEqual(r.vigencia, "unica"); assert.strictEqual(r.total, 684); assert.strictEqual(r.estimado, true);
  assert.deepStrictEqual(L.tablaLicencia("sin").vigencias, [2, 4, "unica"]);
});

prueba("cifras 2026 de Sonora", () => {
  const p = L.paginaLicencia("son");
  assert.strictEqual(p.nombre, "Sonora"); assert.strictEqual(p.slug, "sonora");
  for (const u of [p.url, p.citas, p.enLinea]) assert.ok(new URL(u).hostname.endsWith(".sonora.gob.mx"), u);
  assert.deepStrictEqual(p.tipos.auto.costos, { 1: 765, 2: 1208, 3: 1573, 4: 1924, 5: 2763 });
  assert.deepStrictEqual(p.tipos.autoMayor.costos, { 1: 377, 3: 668, 5: 1079 });
  assert.deepStrictEqual(p.tipos.autoDisc.costos, { 1: 225, 3: 516, 5: 927 });
  assert.deepStrictEqual(p.tipos.chofer.costos, { 1: 1197, 2: 1410, 3: 1846, 4: 2270 });
  assert.deepStrictEqual(p.tipos.moto.costos, { 1: 650, 2: 1183, 3: 1548 });
  assert.deepStrictEqual(p.tipos.menor.costos, { 1: 2858, 2: 4184 });
  assert.strictEqual(p.tipos.chofer.estimado, true); assert.strictEqual(p.tipos.moto.estimado, true);
  assert.strictEqual(p.tipos.auto.estimado, undefined);
  assert.strictEqual(p.duplicado, 490); assert.strictEqual(p.seguro, 176); assert.deepStrictEqual(p.envio, { sonora: 130, nacional: 290 });
  assert.strictEqual(Math.round(1.5 * 117.31), p.seguro, "seguro: 1.5 UMA");
  assert.strictEqual(p.permanente, false);
  let r = L.costoLicencia("son", { tipo: "auto", vigencia: 5 });
  assert.strictEqual(r.total, 2763); assert.strictEqual(r.porAnio, 553); assert.strictEqual(r.ahorro, 765 * 5 - 2763);
  r = L.costoLicencia("son", { tipo: "chofer", vigencia: 5, duplicado: true });
  assert.strictEqual(r.vigencia, 4); assert.strictEqual(r.total, 2270 + 705); assert.strictEqual(r.estimado, true);
  r = L.costoLicencia("son", { tipo: "autoMayor", vigencia: 2 });
  assert.strictEqual(r.vigencia, 1); assert.strictEqual(r.total, 377); assert.strictEqual(r.ajustada, true);
  assert.deepStrictEqual(L.tablaLicencia("son").vigencias, [1, 2, 3, 4, 5]);
});

prueba("cifras 2026 de San Luis Potosí", () => {
  const p = L.paginaLicencia("slp");
  assert.strictEqual(p.nombre, "San Luis Potosí"); assert.strictEqual(p.slug, "san-luis-potosi");
  for (const u of [p.url, p.requisitos, p.citas]) assert.ok(new URL(u).hostname.endsWith(".gob.mx"), u);
  for (const t of ["auto", "chofer", "moto"]) assert.deepStrictEqual(p.tipos[t].costos, { permanente: 0 }, t);
  assert.deepStrictEqual(p.tipos.reposicion.costos, { unica: 1629 });
  assert.deepStrictEqual(p.tipos.menor.costos, { unica: 897 }); assert.strictEqual(p.tipos.menor.estimado, true);
  assert.deepStrictEqual(p.tipos.autoFuera.costos, { 1: 897, 2: 1295, 3: 1891, 4: 2387 });
  assert.deepStrictEqual(p.tipos.choferFuera.costos, { 1: 969, 2: 1573, 3: 2106, 4: 2674 });
  assert.deepStrictEqual(p.tipos.motoFuera.costos, { 1: 755, 2: 1110, 3: 1465, 4: 1820 });
  for (const t of ["autoFuera", "choferFuera", "motoFuera"]) assert.strictEqual(p.tipos[t].estimado, true, t);
  assert.strictEqual(p.permanente, true); assert.strictEqual(p.gratisResidentes, true);
  let r = L.costoLicencia("slp", { tipo: "auto", vigencia: 3 });
  assert.strictEqual(r.vigencia, "permanente"); assert.strictEqual(r.total, 0); assert.strictEqual(r.porAnio, null); assert.strictEqual(r.etiqueta, "Permanente");
  r = L.costoLicencia("slp", { tipo: "autoFuera", vigencia: 4 });
  assert.strictEqual(r.total, 2387); assert.strictEqual(r.estimado, true);
  r = L.costoLicencia("slp", { tipo: "menor" });
  assert.strictEqual(r.total, 897); assert.strictEqual(r.etiqueta, "Pago único");
  assert.deepStrictEqual(L.tablaLicencia("slp").vigencias, [1, 2, 3, 4, "unica", "permanente"]);
  // Datos raros en los tres estados nuevos: sin NaN; en SLP la licencia de residente puede costar $0.
  for (const c of ["sin", "son", "slp"]) for (const e of [{}, { tipo: "zzz", vigencia: "abc" }, { tipo: "__proto__", vigencia: -3 }, { tipo: "constructor", vigencia: 1e30 }, { vigencia: "toString" }, { vigencia: 0.5 }, { tipo: null, vigencia: null, duplicado: "si" }, { vigencia: "x".repeat(500) }]) {
    const x = L.costoLicencia(c, e);
    finito(x, c + " " + JSON.stringify(e));
    assert.ok(x.total >= 0 && Number.isFinite(x.total), c + " " + JSON.stringify(e));
    if (c !== "slp") assert.ok(x.total > 0, c + " " + JSON.stringify(e));
  }
});

prueba("páginas de Sinaloa, Sonora y San Luis Potosí", () => {
  const sin = leer("tramites/licencia/sinaloa/index.html");
  for (const m of ["$684", "$1,368", "$645", "$1,290", "$710", "$1,419", "$2,323", "30 de junio de 2026", "Pro-Educación", "Ciudadano Digital", "2014", "RH", "estimad"]) assert.ok(sin.includes(m), "Sinaloa: " + m);
  const son = leer("tramites/licencia/sonora/index.html");
  for (const m of ["$765", "$1,208", "$1,573", "$1,924", "$2,763", "$377", "$1,079", "$225", "$927", "$1,197", "$2,270", "$650", "$2,858", "$4,184", "$490", "$176", "$130", "$290", "$760", "3.7%", "estimad"]) assert.ok(son.includes(m), "Sonora: " + m);
  const slp = leer("tramites/licencia/san-luis-potosi/index.html");
  for (const m of ["gratis", "permanente", "$1,629", "$1,760", "$897", "$824", "$2,387", "Carta Compromiso", "Oficinas Recaudadoras", "finanzas.slp.gob.mx/licencia-de-conducir", "estimad"]) assert.ok(slp.includes(m), "San Luis Potosí: " + m);
  for (const s of ["sinaloa", "sonora", "san-luis-potosi"]) {
    assert.ok(leer("tramites/index.html").includes('href="licencia/' + s + '/"'), "índice de trámites: " + s);
    assert.ok(leer("index.html").includes('href="tramites/licencia/' + s + '/"'), "portada: " + s);
    assert.ok(leer("tramites/licencia/index.html").includes('<a class="tema" href="' + s + '/">'), "tarjeta en la lista: " + s);
    assert.ok(!leer("tramites/licencia/index.html").includes(L.paginaLicencia({ sinaloa: "sin", sonora: "son", "san-luis-potosi": "slp" }[s]).nombre + ' <span class="nota">(próximamente)'), "sin próximamente: " + s);
    assert.ok(leer("README.md").includes("licencia/" + s), "README: " + s);
    assert.ok(leer("tramites/licencia/" + s + "/index.html").includes('href="../../../auto/tenencia/' + s + '/"'), "enlace a la tenencia: " + s);
  }
});

prueba("cifras 2026 de Tabasco, Yucatán y Querétaro", () => {
  let p = L.paginaLicencia("tab");
  assert.strictEqual(p.nombre, "Tabasco"); assert.strictEqual(p.slug, "tabasco"); assert.strictEqual(p.revisado, "2027-01-01");
  for (const u of [p.url, p.citas, p.constanciaUrl]) assert.ok(new URL(u).hostname.endsWith(".tabasco.gob.mx"), u);
  assert.deepStrictEqual(p.tipos.auto.costos, { 2: 821, 5: 1877, 10: 3519 });
  assert.deepStrictEqual(p.tipos.moto.costos, { 2: 352, 5: 821, 10: 1525 });
  assert.deepStrictEqual(p.tipos.chofer.costos, { 2: 938, 5: 2112, 10: 3989 });
  assert.deepStrictEqual(p.tipos.menor.costos, { "6m": 587 }); assert.strictEqual(p.tipos.menor.estimado, true);
  assert.strictEqual(p.duplicado, 352); assert.strictEqual(p.duplicadoEstimado, true); assert.strictEqual(p.constancia, 235); assert.strictEqual(p.permanente, false);
  // Ley de Hacienda de Tabasco, art. 75: cuotas en UMA, redondeadas al peso.
  for (const c of ["tab", "qro"]) {
    const q = L.paginaLicencia(c);
    for (const [t, info] of Object.entries(q.tipos)) if (info.uma) for (const [v, u] of Object.entries(info.uma)) {
      assert.strictEqual(Math.round(u * q.uma), info.costos[v], `${c} ${t} ${v}: ${u} UMA`);
    }
  }
  assert.strictEqual(Math.round(3 * 117.31), 352, "reposición: 3 UMA"); assert.strictEqual(Math.round(2 * 117.31), 235, "constancia: 2 UMA");
  let r = L.costoLicencia("tab", { tipo: "auto", vigencia: 10, duplicado: true });
  assert.strictEqual(r.total, 3519 + 352); assert.strictEqual(r.porAnio, 352);
  r = L.costoLicencia("tab", { tipo: "auto", vigencia: 2 }); assert.strictEqual(r.porAnio, 411);
  r = L.costoLicencia("tab", { tipo: "moto", vigencia: 4 }); assert.strictEqual(r.vigencia, 2); assert.strictEqual(r.ajustada, true);
  r = L.costoLicencia("tab", { tipo: "menor", vigencia: 5 }); assert.strictEqual(r.vigencia, "6m"); assert.strictEqual(r.total, 587); assert.strictEqual(r.estimado, true);
  assert.deepStrictEqual(L.tablaLicencia("tab").vigencias, ["6m", 2, 5, 10]);

  p = L.paginaLicencia("yuc");
  assert.strictEqual(p.nombre, "Yucatán"); assert.strictEqual(p.slug, "yucatan");
  for (const u of [p.url, p.citas, p.enLinea]) assert.ok(new URL(u).hostname.endsWith(".yucatan.gob.mx"), u);
  assert.deepStrictEqual(p.tipos.auto.costos, { 2: 845, 3: 1267, 5: 2252 });
  assert.deepStrictEqual(p.tipos.moto.costos, { 2: 422, 3: 607, 5: 1010 });
  assert.deepStrictEqual(p.tipos.chofer.costos, { 2: 985, 3: 1548, 5: 2675 });
  assert.deepStrictEqual(p.tipos.disc.costos, { 2: 302, 3: 455, 5: 757 });
  assert.deepStrictEqual(p.tipos.publico.costos, { 2: 1830, 3: 2206, 5: 3583 });
  assert.deepStrictEqual(p.tipos.menor.costos, { "6m": 523 }); assert.strictEqual(p.tipos.menor.estimado, true);
  assert.strictEqual(p.duplicado, 422); assert.strictEqual(p.duplicadoEstimado, true); assert.strictEqual(p.permanente, false);
  assert.strictEqual(p.decreto2026.hasta, "2026-12-31", "el decreto 143/2025 terminó el 31 de diciembre de 2026");
  r = L.costoLicencia("yuc", { tipo: "auto", vigencia: 5 });
  assert.strictEqual(r.total, 2252); assert.strictEqual(r.porAnio, 450); assert.strictEqual(L.costoLicencia("yuc", { tipo: "auto", vigencia: 2 }).porAnio, 423);
  assert.deepStrictEqual(L.tablaLicencia("yuc").vigencias, ["6m", 2, 3, 5]);

  p = L.paginaLicencia("qro");
  assert.strictEqual(p.nombre, "Querétaro"); assert.strictEqual(p.slug, "queretaro");
  for (const u of [p.url, p.citas, p.enLinea]) assert.ok(new URL(u).hostname.endsWith(".gob.mx"), u);
  assert.deepStrictEqual(p.tipos.A.costos, { 5: 1408 }); assert.deepStrictEqual(p.tipos.B.costos, { 5: 1408 });
  assert.deepStrictEqual(p.tipos.D.costos, { 5: 1056 }); assert.deepStrictEqual(p.tipos.C.costos, { 3: 704 });
  assert.deepStrictEqual(p.tipos.P.costos, { 1: 1642 });
  assert.strictEqual(p.duplicado, 587); assert.strictEqual(Math.round(5 * 117.31), 587, "reposición: 5 UMA");
  assert.strictEqual(p.descuento, 0.5); assert.strictEqual(p.toxicologico, 173); assert.strictEqual(p.permanente, false);
  r = L.costoLicencia("qro", { tipo: "A", vigencia: 3, duplicado: true });
  assert.strictEqual(r.vigencia, 5); assert.strictEqual(r.ajustada, true); assert.strictEqual(r.total, 1408 + 587); assert.strictEqual(r.porAnio, 282);
  assert.strictEqual(Math.round(1056 * p.descuento), 528); assert.strictEqual(Math.round(587 * p.descuento), 294);
  assert.deepStrictEqual(L.tablaLicencia("qro").vigencias, [1, 3, 5]);
  for (const c of ["tab", "yuc", "qro"]) for (const e of [{}, { tipo: "zzz", vigencia: "abc" }, { tipo: "__proto__", vigencia: -3 }, { tipo: "constructor", vigencia: 1e30 }, { vigencia: "toString" }, { vigencia: 0.5 }, { tipo: null, vigencia: null, duplicado: "si" }, { vigencia: "x".repeat(500) }]) {
    const x = L.costoLicencia(c, e);
    finito(x, c + " " + JSON.stringify(e));
    assert.ok(x.total > 0 && Number.isFinite(x.total), c + " " + JSON.stringify(e));
  }
});

prueba("páginas de Tabasco, Yucatán y Querétaro", () => {
  const tab = leer("tramites/licencia/tabasco/index.html");
  for (const m of ["$821", "$1,877", "$3,519", "$352", "$1,525", "$938", "$2,112", "$3,989", "$587", "$235", "$1,930", "$3,694", "$269", "Policía Estatal de Caminos", "licencias.tabasco.gob.mx", "constancia de educación vial", "enero de 2027", "estimad"]) assert.ok(tab.includes(m), "Tabasco: " + m);
  const yuc = leer("tramites/licencia/yucatan/index.html");
  for (const m of ["$845", "$1,267", "$2,252", "$422", "$607", "$1,010", "$985", "$1,548", "$2,675", "$302", "$757", "$1,830", "$3,583", "$523", "143/2025", "31 de diciembre de 2026", "tramites.yucatan.gob.mx", "estimad"]) assert.ok(yuc.includes(m), "Yucatán: " + m);
  const qro = leer("tramites/licencia/queretaro/index.html");
  for (const m of ["$1,408", "$1,056", "$704", "$1,642", "$1,584", "$587", "$294", "$528", "$173", "INAPAM", "RNOA", "citaslicencias.sscqro.gob.mx", "enero de 2027", "estimad"]) assert.ok(qro.includes(m), "Querétaro: " + m);
  const claves = { tabasco: "tab", yucatan: "yuc", queretaro: "qro" };
  for (const s of Object.keys(claves)) {
    const html = leer("tramites/licencia/" + s + "/index.html");
    assert.ok(html.includes('const CLAVE = "' + claves[s] + '"'), "clave: " + s);
    assert.ok(leer("tramites/index.html").includes('href="licencia/' + s + '/"'), "índice de trámites: " + s);
    assert.ok(leer("index.html").includes('href="tramites/licencia/' + s + '/"'), "portada: " + s);
    assert.ok(leer("tramites/licencia/index.html").includes('<a class="tema" href="' + s + '/">'), "tarjeta en la lista: " + s);
    assert.ok(!leer("tramites/licencia/index.html").includes(L.paginaLicencia(claves[s]).nombre + ' <span class="nota">(próximamente)'), "sin próximamente: " + s);
    assert.ok(leer("README.md").includes("licencia/" + s), "README: " + s);
    assert.ok(html.includes('href="../../../auto/tenencia/' + s + '/"'), "enlace a la tenencia: " + s);
  }
});

console.log(`licencia.test.js: ${pruebas} pruebas pasaron`);
