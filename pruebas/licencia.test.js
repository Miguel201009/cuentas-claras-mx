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
  assert.strictEqual(L.paginaLicencia("cdmx"), null, "la CDMX todavía no tiene página");
  for (const x of ["xx", "", undefined, null, 5, "__proto__", "constructor", "hasOwnProperty"]) assert.strictEqual(L.paginaLicencia(x), null, String(x));
  assert.strictEqual(L.costoLicencia("cdmx", { tipo: "A", vigencia: 3 }), null);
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
  assert.strictEqual(L.tablaLicencia("jal"), null);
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

console.log(`licencia.test.js: ${pruebas} pruebas pasaron`);
