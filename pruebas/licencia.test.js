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
  assert.strictEqual(L.paginaLicencia("gro"), null, "Guerrero todavía no tiene página");
  for (const x of ["xx", "", undefined, null, 5, "__proto__", "constructor", "hasOwnProperty"]) assert.strictEqual(L.paginaLicencia(x), null, String(x));
  assert.strictEqual(L.costoLicencia("gro", { tipo: "A", vigencia: 3 }), null);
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
  assert.strictEqual(L.tablaLicencia("chih"), null);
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
  // Los estados con página: todas sus cifras son números positivos y sus vigencias son conocidas.
  for (const [c, p] of Object.entries(L.LICENCIAS)) for (const [k, t] of Object.entries(p.tipos)) {
    assert.strictEqual(L.vigencias(t).length, Object.keys(t.costos).length, `${c} ${k}: vigencias conocidas`);
    for (const v of Object.values(t.costos)) assert.ok(Number.isInteger(v) && v > 0, `${c} ${k}: ${v}`);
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

console.log(`licencia.test.js: ${pruebas} pruebas pasaron`);
