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
    },
    // Ciudad de México (revisado el 18 dic 2026). Tipo A (automovilista, 3 años) $1,142: Posta (23 dic 2025), UnoTV (25 may
    // 2026), Publimetro (29 sep 2026), Todo Sobre Autos (revisado el 29 sep 2026) y N+ (26 nov 2026). A1 (moto, 3 años) $572 y
    // A2 (auto y moto, 3 años) $1,142: Posta, Publimetro, adn40 (10 feb 2026) y N+; Cultura Colectiva (30 jul 2026) da $1,049
    // para la A2. Permanente (solo auto) $1,500: N+, UnoTV, Chilango (5 nov 2026), Cultura Colectiva y Posta; se paga a más
    // tardar el 31 dic 2026 (SAF, según Crónica, 30 nov 2026, e IDC, 2 dic 2026) y quien pague a tiempo podría terminar el
    // trámite hasta el 30 abr 2027 (propuesta del Paquete Económico 2027: IDC; Expansión, 15 dic 2026, dice que se aprobó;
    // Crónica lo da por hecho). Permiso para conducir de 16 y 17 años, hasta los 18, $587: Posta, Todo Sobre Autos y
    // Cultura Colectiva; adn40 (23 jul 2026) da $508. Reposición $1,142 (lo mismo que la licencia): Publimetro y Todo
    // Sobre Autos; Cultura Colectiva da $1,049 para reponer la permanente. 2025: A $1,099, A1 $550, A2 $1,099 (Expansión, 30
    // oct 2025; una sola fuente, solo en el texto). La página de la SEMOVI no se pudo abrir el 18 dic 2026.
    cdmx: {
      slug: "ciudad-de-mexico", corto: "CDMX", revisado: "2026-12-18",
      dependencia: "Secretaría de Movilidad de la Ciudad de México (SEMOVI)",
      url: "https://semovi.cdmx.gob.mx/tramites-y-servicios/vehiculos-particulares/licencias_menu",
      citas: "https://app.semovi.cdmx.gob.mx/citas/",
      enLinea: "https://licencias.cdmx.gob.mx/",
      permanenteUrl: "https://licenciapermanente.cdmx.gob.mx/",
      tipos: {
        A: { nombre: "Tipo A: automovilista", costos: { 3: 1142, permanente: 1500 } },
        A1: { nombre: "Tipo A1: motociclista", costos: { 3: 572 } },
        A2: { nombre: "Tipo A2: auto y moto", costos: { 3: 1142 } },
        permisoMenor: { nombre: "Permiso para conducir de 16 y 17 años", costos: { unica: 587 } }
      },
      permanente: true, permanenteHasta: "2026-12-31", duplicado: 1142
    },
    // Jalisco (revisado el 18 dic 2026). Ley de Ingresos 2026 según Tus Buenas Noticias (7 ene 2026), UnoTV (25 may 2026),
    // adn40 (27 jun 2026), Cultura Colectiva (31 jul 2026), Azteca Jalisco (14 ago 2026) y Todo Sobre Autos (29 sep 2026):
    // automovilista $913 la primera vez y $766 el refrendo; motociclista $600 y $500; chofer $1,030 y $913 (Tus Buenas
    // Noticias da $766 para el refrendo de chofer); transporte público y privado $1,251 (UnoTV, adn40); permiso para menores
    // $557 por 6 meses y $1,143 por 1 año. Vigencia de 4 años: solo Todo Sobre Autos (Cultura Colectiva no la encontró en
    // fuente oficial), por eso la página la da como estimada. No hay licencia permanente (Todo Sobre Autos). Reposición: sin
    // monto publicado; 50% de descuento si es en los dos primeros años de vigencia (Cultura Colectiva, Todo Sobre Autos,
    // Seminuevos). 50% para mayores de 65 años o con discapacidad (adn40, Todo Sobre Autos). 2025: automovilista $882, chofer
    // $995, moto $507 (El Cronista; una sola fuente, solo en el texto). La página de la SETRAN no mostró contenido.
    jal: {
      slug: "jalisco", corto: "Jalisco", revisado: "2026-12-18",
      dependencia: "Secretaría de Transporte de Jalisco (SETRAN)",
      url: "https://setran.jalisco.gob.mx/tramite-de-licencias-de-conducir",
      citas: "https://citas.jalisco.gob.mx/citas",
      etiquetas: { canje: "Refrendo (renovación)" },
      vigenciaAnios: 4, vigenciaEstimada: true,
      tipos: {
        auto: { nombre: "Automovilista", costos: { nueva: 913, canje: 766 } },
        moto: { nombre: "Motociclista", costos: { nueva: 600, canje: 500 } },
        chofer: { nombre: "Chofer", costos: { nueva: 1030, canje: 913 } },
        publico: { nombre: "Transporte público y privado", costos: { nueva: 1251 } },
        permisoMenor: { nombre: "Permiso para menores de 16 y 17 años", costos: { "6m": 557, 1: 1143 } }
      },
      permanente: false, duplicado: null
    },
    // Veracruz (revisado el 18 dic 2026). La página oficial de licencias (veracruz.gob.mx/seguridad/licencias-de-conducir,
    // abierta el 18 dic 2026, con 15% de impuesto adicional para educación) da: nueva A $2,432, B $2,289, C $1,942, D $1,390;
    // canje A $1,287, B $1,144, C $976, D $838; permanente (50 años o más) A $2,146, B $2,003, C $1,655, D $1,380; duplicado
    // A y B $572, C y D $552; permiso de 16 y 17 años (C y D) $1,144; curso para la A $286. Coinciden adn40 (17 jun 2026: nuevas;
    // 3 jun 2026: permanentes, con D $1,379; 15 jun 2026: permiso), UnoTV (25 may 2026: C nueva $1,942 y canje $976), Ahorra
    // Seguros (16 dic 2026: nuevas y permiso) y N+ (5 feb 2026) en A y B. N+ da más para C y D (nueva $2,003 y $1,430, canje
    // $1,001 y $858, permanente $1,716 y $1,430), que son las de 2025 subidas con la UMA: disputado. Canje D ($838) y
    // duplicados de C y D ($552) solo los da la página oficial (Tramita Seguro da $828 y $572): estimados. 2025: A $2,345 y
    // $1,242, B $2,207 y $1,104, C $1,931 y $966, D $1,380 y $828 (El Cronista, 18 feb 2025; Posta, 15 jun 2025). La página
    // oficial no dice cuántos años dura la licencia; por eso el estado cobra por primera vez, canje o permanente.
    ver: {
      slug: "veracruz", corto: "Veracruz", revisado: "2026-12-18",
      dependencia: "Secretaría de Seguridad Pública de Veracruz (módulos de licencias)",
      url: "https://www.veracruz.gob.mx/seguridad/licencias-de-conducir/",
      citas: "https://www.veracruz.gob.mx/seguridad/licencias-de-conducir/",
      etiquetas: { permanente: "Permanente (50 años o más)", unica: "Vigencia limitada" },
      tipos: {
        C: { nombre: "Tipo C: particular (autos y camionetas)", costos: { nueva: 1942, canje: 976, permanente: 1655 }, duplicado: 552 },
        D: { nombre: "Tipo D: motociclista", costos: { nueva: 1390, canje: 838, permanente: 1380 }, duplicado: 552, estimado: ["canje"] },
        B: { nombre: "Tipo B: carga y particular", costos: { nueva: 2289, canje: 1144, permanente: 2003 }, duplicado: 572 },
        A: { nombre: "Tipo A: transporte público de pasajeros", costos: { nueva: 2432, canje: 1287, permanente: 2146 }, duplicado: 572 },
        permisoMenor: { nombre: "Permiso para menores de 16 y 17 años (C y D)", costos: { unica: 1144 } }
      },
      costos2025: { C: { nueva: 1931, canje: 966 }, D: { nueva: 1380, canje: 828 }, B: { nueva: 2207, canje: 1104 }, A: { nueva: 2345, canje: 1242 } },
      permanente: true, duplicado: null, curso: 286
    }
  };

  const MAX_TEXTO = 40;

  // Vigencias que no son un número de años. "6m": 6 meses; "nueva" y "canje": donde el estado cobra distinto la
  // primera vez y la renovación sin decir los años; "unica": permiso que dura hasta cumplir 18 años o con vigencia
  // limitada; "permanente": sin vencimiento. Cada estado puede cambiar la etiqueta con etiquetas: { canje: "..." }.
  const ESPECIALES = { "6m": 0.5, nueva: 100, canje: 101, unica: 102, permanente: 103 };
  const ETIQUETAS = { "6m": "6 meses", nueva: "Primera vez", canje: "Renovación (canje)", unica: "Hasta cumplir 18 años", permanente: "Permanente" };
  const tieneEspecial = k => Object.prototype.hasOwnProperty.call(ESPECIALES, k);
  const orden = v => typeof v === "number" ? v : ESPECIALES[v];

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

  // Vigencias que da un tipo, en orden: 6 meses, años de menor a mayor, primera vez, canje, única y permanente.
  function vigencias(tipo) {
    return Object.keys(tipo.costos).map(k => /^\d+$/.test(k) ? Number(k) : k)
      .filter(v => typeof v === "number" || tieneEspecial(v)).sort((a, b) => orden(a) - orden(b));
  }

  // Cómo se lee una vigencia: 3 -> "3 años"; "canje" -> la etiqueta del estado o la general.
  function etiquetaVigencia(v, clave) {
    const p = typeof clave === "string" && Object.prototype.hasOwnProperty.call(LICENCIAS, clave) ? LICENCIAS[clave] : null;
    if (typeof v === "number" || /^\d+$/.test(String(v))) return Number(v) + (Number(v) === 1 ? " año" : " años");
    if (p && p.etiquetas && Object.prototype.hasOwnProperty.call(p.etiquetas, v)) return p.etiquetas[v];
    return tieneEspecial(v) ? ETIQUETAS[v] : String(v);
  }

  // ¿Esa cifra es estimada? estimado: true marca todo el tipo; una lista marca solo esas vigencias.
  function esEstimado(info, v) {
    return info.estimado === true || (Array.isArray(info.estimado) && info.estimado.map(String).includes(String(v)));
  }

  // Cuánto cuesta la licencia. tipo: clave del tipo ("A", "C", "E"...); sin tipo válido, el primero.
  // vigencia: años, o una de las vigencias especiales ("permanente", "canje"...); si ese tipo no la da, se usa la más
  // larga en años que no pase de lo pedido (o la más corta), o la primera especial si el tipo no da años, y se avisa con
  // ajustada. duplicado: suma la reposición (la del tipo si la tiene, si no la del estado). Devuelve null si el estado no
  // tiene página.
  function costoLicencia(clave, { tipo, vigencia, duplicado = false } = {}) {
    const p = paginaLicencia(clave);
    if (!p) return null;
    const claves = Object.keys(p.tipos);
    const t = typeof tipo === "string" && tipo.length <= MAX_TEXTO && Object.prototype.hasOwnProperty.call(p.tipos, tipo) ? tipo : claves[0];
    const info = p.tipos[t];
    const vs = vigencias(info);
    const nums = vs.filter(x => typeof x === "number");
    let v;
    if (typeof vigencia === "string" && vigencia.length <= MAX_TEXTO && tieneEspecial(vigencia) && vs.includes(vigencia)) v = vigencia;
    else if (!nums.length) v = vs[0];
    else {
      const pedida = Number(vigencia);
      if (vigencia !== null && vigencia !== "" && Number.isFinite(pedida) && nums.includes(pedida)) v = pedida;
      else if (vigencia !== null && vigencia !== "" && Number.isFinite(pedida) && pedida > 0) v = nums.filter(x => x <= pedida).pop() || nums[0];
      else v = nums[nums.length - 1];
    }
    const ajustada = String(v) !== String(vigencia);
    const costo = info.costos[v];
    const anios = typeof v === "number" && v >= 1 ? v : null;
    const porAnio = anios ? Math.round(costo / anios) : null;
    // Lo que pagarías si sacaras la de 1 año cada año durante la misma vigencia.
    const unAnio = info.costos[1];
    const ahorro = anios && anios > 1 && unAnio ? unAnio * anios - costo : 0;
    const reposicion = typeof info.duplicado === "number" ? info.duplicado : p.duplicado;
    const dup = duplicado === true && reposicion ? reposicion : 0;
    const antes = p.costos2025 && p.costos2025[t] && p.costos2025[t][v];
    return {
      clave, nombre: p.nombre, tipo: t, nombreTipo: info.nombre, vigencia: v, etiqueta: etiquetaVigencia(v, clave), vigencias: vs, ajustada,
      costo, porAnio, ahorro, duplicado: dup, total: costo + dup, estimado: esEstimado(info, v),
      costo2025: antes || null, aumento: antes ? costo - antes : null
    };
  }

  // Tabla de costos de un estado: una fila por tipo, con el costo de cada vigencia (null si ese tipo no la da).
  function tablaLicencia(clave) {
    const p = paginaLicencia(clave);
    if (!p) return null;
    const todas = [];
    for (const t of Object.values(p.tipos)) for (const v of vigencias(t)) if (!todas.includes(v)) todas.push(v);
    todas.sort((a, b) => orden(a) - orden(b));
    return {
      vigencias: todas,
      etiquetas: todas.map(v => etiquetaVigencia(v, clave)),
      filas: Object.entries(p.tipos).map(([k, t]) => ({ tipo: k, nombre: t.nombre, estimado: t.estimado === true, estimadas: todas.filter(v => t.costos[v] !== undefined && esEstimado(t, v)), costos: todas.map(v => t.costos[v] === undefined ? null : t.costos[v]) }))
    };
  }

  const api = { LICENCIAS, ETIQUETAS, slugEstado, estadosLicencia, paginaLicencia, vigencias, etiquetaVigencia, costoLicencia, tablaLicencia };
  if (enNode) module.exports = api;
  else raiz.Licencia = api;
})(this);
