// Licencia de manejo por estado (Cuentas Claras MX): costo 2026 por tipo de licencia y vigencia, una página por estado
// en tramites/licencia/<estado>/. Los nombres de los estados salen de Tramites.ESTADOS (assets/tramites.js).
// Funciones puras, sin datos personales: todo se calcula en el navegador.
// En el navegador carga antes ../../../assets/calc.js y ../../../assets/tramites.js.
(function (raiz) {
  const enNode = typeof module !== "undefined" && module.exports;
  const Tramites = enNode ? require("./tramites.js") : raiz.Tramites;

  // ---------------------------------------------------------------- Datos por estado
  // Una entrada por cada estado que ya tiene su página. Para agregar un estado: copia una entrada, pon sus cifras con
  // dos fuentes cada una (o márcalas como estimadas), crea la página copiando la de Edomex, cambia const CLAVE y quita su
  // "próximamente" en tramites/licencia/index.html.
  // tipos: cada tipo de licencia con su costo por vigencia en años ({ 1: 777, 2: 1040 }); "permanente" como vigencia
  //        donde el estado la da. estimado: true si las fuentes no coinciden en ese tipo.
  // permanente: el estado expide licencia permanente (true/false). duplicado: costo de reponerla (null = sin dato).
  const LICENCIAS = {
    // Estado de México (revisado el 9 dic 2026). Costos de servicio particular vigentes desde el 30 ene 2026:
    // Uno TV (2026), Tus Buenas Noticias (15 ene 2026), Chilango (13 jul 2026), Cultura Colectiva (30 jul 2026) y Crónica
    // (19 oct 2026) coinciden en A y C (motociclista): $777, $1,040, $1,390 y $1,848 por 1 a 4 años, y en E (chofer de servicio
    // particular): $1,017, $1,357, $1,809 y $2,410. En 2025 fueron $719, $963, $1,287 y $1,712, y $942, $1,256, $1,675 y $2,232
    // (Expansión, 13 nov 2025). Permiso de práctica para 15 años: $3,694 por 1 año (Uno TV, Tus Buenas Noticias, Crónica).
    // Permiso para 16 y 17 años: $777 por 1 año y $1,040 por 2 (Uno TV, Cultura Colectiva); Tus Buenas Noticias da $1,040 por
    // 1 año: estimado. Duplicado $525 y constancia $118 (Uno TV, Cultura Colectiva). La SEMOV no expide licencia permanente
    // (Cultura Colectiva; El Universal); la de la CDMX ($1,500) se puede sacar con domicilio del Edomex (adn40, 25 jun 2026;
    // Cultura Colectiva). La página oficial de costos (smovilidad.edomex.gob.mx/licencias_permisos) se abrió el 9 dic 2026
    // pero los costos están en documentos que no se leyeron: pendiente de cotejar.
    mex: {
      slug: "estado-de-mexico", corto: "Edomex", revisado: "2026-12-09",
      dependencia: "Secretaría de Movilidad del Estado de México (SEMOV)",
      url: "https://smovilidad.edomex.gob.mx/licencias_permisos",
      citas: "https://smovilidad.edomex.gob.mx/citas_internet",
      tipos: {
        A: { nombre: "Tipo A: automovilista", costos: { 1: 777, 2: 1040, 3: 1390, 4: 1848 } },
        C: { nombre: "Tipo C: motociclista", costos: { 1: 777, 2: 1040, 3: 1390, 4: 1848 } },
        E: { nombre: "Tipo E: chofer de servicio particular", costos: { 1: 1017, 2: 1357, 3: 1809, 4: 2410 } },
        permisoMenor: { nombre: "Permiso para menores de 16 y 17 años", costos: { 1: 777, 2: 1040 }, estimado: true },
        permiso15: { nombre: "Permiso de práctica para 15 años", costos: { 1: 3694 } }
      },
      costos2025: { A: { 1: 719, 2: 963, 3: 1287, 4: 1712 }, C: { 1: 719, 2: 963, 3: 1287, 4: 1712 }, E: { 1: 942, 2: 1256, 3: 1675, 4: 2232 } },
      permanente: false, duplicado: 525, constancia: 118
    }
  };

  const MAX_TEXTO = 40;

  // "Estado de México" -> "estado-de-mexico".
  function slugEstado(nombre) {
    return String(nombre).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  // Los 32 estados (en el orden del selector de licencias), con su dirección y si ya tienen página.
  function estadosLicencia() {
    return Tramites.estadosOrdenados().map(e => {
      const p = LICENCIAS[e.clave];
      return { clave: e.clave, nombre: e.nombre, slug: p ? p.slug : slugEstado(e.nombre), lista: !!p };
    });
  }

  // Datos de la página de un estado (con su nombre), o null si todavía no tiene página.
  function paginaLicencia(clave) {
    if (typeof clave !== "string" || !Object.prototype.hasOwnProperty.call(LICENCIAS, clave)) return null;
    const e = Tramites.ESTADOS.find(x => x.clave === clave);
    if (!e) return null;
    return Object.assign({ clave, nombre: e.nombre }, LICENCIAS[clave]);
  }

  // Vigencias que da un tipo, de menor a mayor (números; "permanente" al final si existe).
  function vigencias(tipo) {
    const ks = Object.keys(tipo.costos);
    const nums = ks.filter(k => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b);
    return ks.includes("permanente") ? nums.concat("permanente") : nums;
  }

  // Cuánto cuesta la licencia. tipo: clave del tipo ("A", "C", "E"...); sin tipo válido, el primero.
  // vigencia: años (o "permanente"); si ese tipo no la da, se usa la más larga que no pase de lo pedido
  // (o la más corta) y se avisa con ajustada. duplicado: suma la reposición. Devuelve null si el estado no tiene página.
  function costoLicencia(clave, { tipo, vigencia, duplicado = false } = {}) {
    const p = paginaLicencia(clave);
    if (!p) return null;
    const claves = Object.keys(p.tipos);
    const t = typeof tipo === "string" && tipo.length <= MAX_TEXTO && Object.prototype.hasOwnProperty.call(p.tipos, tipo) ? tipo : claves[0];
    const info = p.tipos[t];
    const vs = vigencias(info);
    let v;
    if (vigencia === "permanente" && vs.includes("permanente")) v = "permanente";
    else {
      const pedida = Math.floor(Number(vigencia));
      const nums = vs.filter(x => x !== "permanente");
      if (Number.isFinite(pedida) && nums.includes(pedida)) v = pedida;
      else if (Number.isFinite(pedida) && pedida > 0) v = nums.filter(x => x <= pedida).pop() || nums[0];
      else v = nums[nums.length - 1];
    }
    const ajustada = String(v) !== String(vigencia);
    const costo = info.costos[v];
    const anios = typeof v === "number" ? v : null;
    const porAnio = anios ? Math.round(costo / anios) : null;
    // Lo que pagarías si sacaras la de 1 año cada año durante la misma vigencia.
    const unAnio = info.costos[1];
    const ahorro = anios && anios > 1 && unAnio ? unAnio * anios - costo : 0;
    const dup = duplicado && p.duplicado ? p.duplicado : 0;
    const antes = p.costos2025 && p.costos2025[t] && p.costos2025[t][v];
    return {
      clave, nombre: p.nombre, tipo: t, nombreTipo: info.nombre, vigencia: v, vigencias: vs, ajustada,
      costo, porAnio, ahorro, duplicado: dup, total: costo + dup, estimado: !!info.estimado,
      costo2025: antes || null, aumento: antes ? costo - antes : null
    };
  }

  // Tabla de costos de un estado: una fila por tipo, con el costo de cada vigencia (null si ese tipo no la da).
  function tablaLicencia(clave) {
    const p = paginaLicencia(clave);
    if (!p) return null;
    const todas = [];
    for (const t of Object.values(p.tipos)) for (const v of vigencias(t)) if (!todas.includes(v)) todas.push(v);
    todas.sort((a, b) => (a === "permanente") - (b === "permanente") || a - b);
    return {
      vigencias: todas,
      filas: Object.entries(p.tipos).map(([k, t]) => ({ tipo: k, nombre: t.nombre, estimado: !!t.estimado, costos: todas.map(v => t.costos[v] === undefined ? null : t.costos[v]) }))
    };
  }

  const api = { LICENCIAS, slugEstado, estadosLicencia, paginaLicencia, vigencias, costoLicencia, tablaLicencia };
  if (enNode) module.exports = api;
  else raiz.Licencia = api;
})(this);
