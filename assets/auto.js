// Cálculos de la sección Auto de Cuentas Claras MX: costo de gasolina por viaje, calendario de verificación
// y Hoy No Circula (CDMX y zona conurbada) y datos de tenencia por estado. Funciones puras, sin datos personales:
// todo se calcula en el navegador de la persona.
// En el navegador carga antes ../../assets/calc.js (UMA y mxn()). En Node se lee con require.
(function (raiz) {
  const enNode = typeof module !== "undefined" && module.exports;
  const Calc = enNode ? require("./calc.js") : raiz.Calc;
  const DIA = 864e5;

  // Revisión del 20 de octubre de 2026: con buscador, pero los portales oficiales no se pudieron abrir desde
  // nuestra red (403 o falla de DNS). Lo que vimos de fuentes oficiales fue a través de los resultados del
  // buscador; lo demás se confirmó con al menos 2 fuentes secundarias serias y queda anotado como pendiente de
  // verificar con la fuente oficial. Las páginas lo dicen y enlazan al portal oficial.
  const DATOS = {
    anio: 2026,
    revisado: "octubre de 2026",

    gasolina: {
      // Precio de EJEMPLO por litro, NO oficial: cada gasolinera fija su precio y cambia seguido.
      // La página pide escribir el de tu gasolinera (Profeco publica comparativos de precios).
      precioEjemplo: 24
    },

    verificacion: {
      // Calendario por color de engomado (último número de la placa).
      // Fuente: Programa de Verificación Vehicular Obligatoria para el segundo semestre de 2026, Gaceta Oficial
      // de la CDMX núm. 1892 del 1 de julio de 2026, vigente del 1 jul al 31 dic 2026 (visto en el buscador:
      // proyectos.sedema.cdmx.gob.mx/.../GOCDMX_26-07-01_DGCA.pdf). Coincide con lo publicado para el primer
      // semestre de 2026 (Crónica, 2 ene 2026) y con Uno TV, N+ y Milenio (julio de 2026).
      // mes: primer mes del periodo del primer semestre (1 = enero); el periodo dura 2 meses y el del
      // segundo semestre empieza 6 meses después. dia: día entre semana que no circulan los hologramas 1 y 2
      // (Programa Hoy No Circula de la CDMX y del Estado de México). Días confirmados con notas de 2026
      // (Expansión, Uno TV, Récord); pendiente cotejar con el texto oficial del programa.
      colores: [
        { color: "amarillo", digitos: [5, 6], mes: 1, dia: "lunes" },
        { color: "rosa", digitos: [7, 8], mes: 2, dia: "martes" },
        { color: "rojo", digitos: [3, 4], mes: 3, dia: "miércoles" },
        { color: "verde", digitos: [1, 2], mes: 4, dia: "jueves" },
        { color: "azul", digitos: [9, 0], mes: 5, dia: "viernes" }
      ],
      // Hoy No Circula, holograma 1: placas con número impar no circulan el 1er y 3er sábado del mes;
      // con número par, el 2o y 4o. Holograma 2: ningún sábado. Horario de 5:00 a 22:00 h.
      // Confirmado con notas de 2026 (Xataka, adn40, Expansión); pendiente cotejar con el texto oficial.
      sabadosImpar: [1, 3],
      sabadosPar: [2, 4],
      // Multa por verificar fuera de tiempo en la CDMX: 20 veces la UMA = $2,346.20 con la UMA de 2026
      // (117.31, vigente del 1 feb 2026 al 31 ene 2027). Monto que dio la Secretaría de Administración y
      // Finanzas de la CDMX en 2026, según Uno TV y Expansión (abril de 2026) y adn40 (julio de 2026).
      multaUmaCdmx: 20
    },

    // Límites para que una cifra absurda no rompa el resultado: lo que pase de aquí se recorta y se avisa.
    maximos: { km: 50000, rendimiento: 100, rendimientoMinimo: 1, precio: 100, personas: 100, casetas: 1e6 }
  };

  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
    "septiembre", "octubre", "noviembre", "diciembre"];

  // Número válido, finito y positivo; vacío, texto, negativo o infinito cuenta como 0.
  function num(x) {
    if (x === "" || x === null || x === undefined) return 0;
    const n = +x;
    return Number.isFinite(n) && n > 0 ? n : 0;
  }

  // Número positivo con tope. Lo que pasa del máximo (incluso "1e20" o Infinity) se recorta y se marca.
  function acotar(x, maximo) {
    const n = x === "" || x === null || x === undefined ? 0 : +x;
    if (n > maximo) return { valor: maximo, recortado: true };
    return { valor: Number.isFinite(n) && n > 0 ? n : 0, recortado: false };
  }

  // ---------------------------------------------------------------- Gasolina por viaje

  // Litros = km ÷ rendimiento; costo = litros × precio. Ida y vuelta duplica los km.
  // Las casetas son el total del viaje (no se duplican). Por persona = (gasolina + casetas) ÷ personas.
  function gasolinaViaje({ km, rendimiento, precio, idaYVuelta = true, personas = 1, casetas = 0 } = {}) {
    const M = DATOS.maximos;
    const k = acotar(km, M.km);
    const r = acotar(rendimiento, M.rendimiento);
    const p = acotar(precio, M.precio);
    const c = acotar(casetas, M.casetas);
    const pe = acotar(personas, M.personas);
    // Menos de 1 km/l no existe en un auto: se toma 1 y se avisa.
    const rendimientoBajo = r.valor > 0 && r.valor < M.rendimientoMinimo;
    const rend = rendimientoBajo ? M.rendimientoMinimo : r.valor;
    // Personas: número entero, al menos 1 (si dejas el campo vacío, pagas tú solo).
    const nPersonas = Math.max(1, Math.floor(pe.valor));

    const kmTotal = k.valor * (idaYVuelta ? 2 : 1);
    const litros = rend > 0 ? kmTotal / rend : 0;
    const costoGasolina = litros * p.valor;
    const total = costoGasolina + c.valor;
    const porPersona = total / nPersonas;
    // porKm: solo gasolina (precio ÷ rendimiento). porKmTotal: todo el viaje, con casetas (total ÷ km en total).
    const porKm = rend > 0 ? p.valor / rend : 0;
    const porKmTotal = kmTotal > 0 ? total / kmTotal : 0;

    const faltaKm = k.valor === 0, faltaRendimiento = rend === 0, faltaPrecio = p.valor === 0;
    return {
      km: k.valor, kmTotal, rendimiento: rend, precio: p.valor, casetas: c.valor, personas: nPersonas,
      idaYVuelta: !!idaYVuelta, litros, costoGasolina, total, porPersona, porKm, porKmTotal,
      faltaKm, faltaRendimiento, faltaPrecio, sinDatos: faltaKm || faltaRendimiento || faltaPrecio,
      rendimientoBajo,
      recortado: k.recortado || r.recortado || p.recortado || c.recortado || pe.recortado
    };
  }

  // ---------------------------------------------------------------- Verificación y Hoy No Circula

  // Último número de la placa: entero de 0 a 9; cualquier otra cosa da null.
  function digitoValido(x) {
    if (x === "" || x === null || x === undefined) return null;
    const n = +x;
    return Number.isInteger(n) && n >= 0 && n <= 9 ? n : null;
  }

  // Color de engomado, meses de verificación y día que no circula, según el último número de la placa.
  function engomado(digito) {
    const d = digitoValido(digito);
    if (d === null) return null;
    const c = DATOS.verificacion.colores.find(x => x.digitos.includes(d));
    const periodos = [[c.mes, c.mes + 1], [c.mes + 6, c.mes + 7]];
    return {
      digito: d, par: d % 2 === 0, color: c.color, dia: c.dia, digitos: c.digitos.slice(), periodos,
      textoPeriodos: periodos.map(([a, b]) => `${MESES[a - 1]} y ${MESES[b - 1]}`)
    };
  }

  function inicioDelDia(f) {
    return new Date(f.getFullYear(), f.getMonth(), f.getDate());
  }

  // Periodo de verificación que toca en una fecha: el actual si la fecha cae dentro, o el siguiente.
  // Devuelve { enPeriodo, inicio, fin (último día), anio, texto, diasRestantes o diasParaEmpezar }.
  function turnoVerificacion(digito, fecha) {
    const e = engomado(digito);
    if (!e || !(fecha instanceof Date) || isNaN(fecha)) return null;
    const hoy = inicioDelDia(fecha);
    const anio = hoy.getFullYear();
    const candidatos = [[anio, e.periodos[0][0]], [anio, e.periodos[1][0]], [anio + 1, e.periodos[0][0]]];
    for (const [a, m] of candidatos) {
      const inicio = new Date(a, m - 1, 1);
      const despues = new Date(a, m + 1, 1); // primer día después del periodo
      if (hoy < despues) {
        const enPeriodo = hoy >= inicio;
        return {
          enPeriodo, inicio, fin: new Date(a, m + 1, 0), anio: a,
          texto: `${MESES[m - 1]} y ${MESES[m]} de ${a}`,
          diasRestantes: enPeriodo ? Math.round((despues - hoy) / DIA) : 0,
          diasParaEmpezar: enPeriodo ? 0 : Math.round((inicio - hoy) / DIA)
        };
      }
    }
    return null; // no se llega aquí: el primer periodo del año siguiente siempre es futuro
  }

  // Días (del 1 al 31) que son sábado en un mes. mes: 1 a 12.
  function sabadosDelMes(anio, mes) {
    const dias = [];
    const ultimo = new Date(anio, mes, 0).getDate();
    for (let d = 1; d <= ultimo; d++) if (new Date(anio, mes - 1, d).getDay() === 6) dias.push(d);
    return dias;
  }

  const HOLOGRAMAS = ["00", "0", "1", "2"];

  // Restricciones del Hoy No Circula (CDMX y municipios conurbados del Estado de México) fuera de contingencia.
  function hoyNoCircula(digito, holograma) {
    const e = engomado(digito);
    const h = String(holograma);
    if (!e || !HOLOGRAMAS.includes(h)) return null;
    if (h === "00" || h === "0") return { holograma: h, circulaDiario: true, dia: null, sabados: [], textoSabados: "ninguno" };
    if (h === "1") {
      const sabados = (e.par ? DATOS.verificacion.sabadosPar : DATOS.verificacion.sabadosImpar).slice();
      return { holograma: h, circulaDiario: false, dia: e.dia, sabados, textoSabados: `${sabados[0]}º y ${sabados[1]}º sábado del mes` };
    }
    return { holograma: h, circulaDiario: false, dia: e.dia, sabados: [1, 2, 3, 4, 5], textoSabados: "todos los sábados" };
  }

  // Fechas (días del mes) en que no circulas en sábado en un mes dado. mes: 1 a 12.
  function sabadosSinCircular(digito, holograma, anio, mes) {
    const r = hoyNoCircula(digito, holograma);
    if (!r) return [];
    const sab = sabadosDelMes(anio, mes);
    return r.sabados.filter(n => n <= sab.length).map(n => sab[n - 1]);
  }

  // Multa por verificar fuera de tiempo en la CDMX: 20 UMA (ver DATOS.verificacion.multaUmaCdmx).
  function multaExtemporaneaCdmx() {
    return Calc.redondear(DATOS.verificacion.multaUmaCdmx * Calc.DATOS.uma);
  }

  // Une una lista de días: [10, 24] -> "10 y 24"; [3, 10, 17] -> "3, 10 y 17".
  function listaDias(dias) {
    if (!dias.length) return "";
    if (dias.length === 1) return String(dias[0]);
    return dias.slice(0, -1).join(", ") + " y " + dias[dias.length - 1];
  }

  // ---------------------------------------------------------------- Tenencia y refrendo por estado

  // tenencia: "si" = cobra tenencia estatal, con un subsidio que la deja en $0 a muchos autos;
  //           "algunos" = la cobra solo a algunos autos (los de mayor valor);
  //           "no" = no cobra tenencia, solo el pago anual de placas (refrendo, control vehicular o revalidación);
  //           "revisar" = no lo revisamos a fondo para 2026 (desde el 9 dic 2026 ningún estado está en "revisar").
  // Los 32 estados tienen dato propio (TENENCIA_2026, abajo), revisado el 20 oct 2026 (Veracruz y Puebla, el
  // 18 nov 2026; Nuevo León, Chiapas y Michoacán, el 20 nov 2026; Oaxaca, Chihuahua y Guerrero, el 23 nov 2026;
  // Baja California, Tamaulipas y Coahuila, el 25 nov 2026; Hidalgo, Sinaloa y Sonora, el 27 nov 2026; San Luis Potosí,
  // Tabasco y Yucatán, el 30 nov 2026; Querétaro, Morelos y Quintana Roo, el 2 dic 2026; Durango, Zacatecas y
  // Aguascalientes, el 4 dic 2026; Nayarit, Tlaxcala y Campeche, el 7 dic 2026; Baja California Sur y Colima, el 9 dic 2026) con
  // al menos 2 fuentes.
  // corto: título propio del resultado cuando el de su categoría no le queda (Guerrero cobra tenencia sin subsidio).
  // Ninguno se pudo cotejar abriendo el portal oficial (403 desde nuestra red): queda pendiente.
  // portal: "pago" = página oficial de pago o consulta de adeudo vehicular; "finanzas" = secretaría de finanzas
  //         o de hacienda del estado; "catalogo" = catálogo oficial de trámites; "estatal" = portal general
  //         del gobierno del estado (no encontramos la página exacta de pago).
  // Enlaces: páginas .gob.mx que el buscador mostró indexadas en 2026 (oct 2026). Desde nuestra red no se
  // pudieron abrir (403 o falla de DNS): siguen pendientes de abrirse a mano.
  const ESTADOS = [
    { clave: "ags", nombre: "Aguascalientes", tenencia: "no", portal: "pago", url: "https://epagos.aguascalientes.gob.mx/controlvehicular",
      textoPortal: "Portal de pago de control vehicular de la Secretaría de Finanzas de Aguascalientes (SEFI): escribe tu placa para ver si debes algo y pagar en línea." },
    { clave: "bc", nombre: "Baja California", tenencia: "algunos", portal: "pago", url: "https://refrendo.bajacalifornia.gob.mx/",
      textoPortal: "Portal oficial del refrendo de Baja California: desde 2026 el refrendo se paga solo en línea, en la Ventanilla BC." },
    { clave: "bcs", nombre: "Baja California Sur", tenencia: "no", portal: "finanzas", url: "https://finanzas.bcs.gob.mx/",
      textoPortal: "Secretaría de Finanzas y Administración de Baja California Sur: busca el pago de derechos vehiculares (revalidación o revista) y escribe tu placa para ver cuánto debes." },
    { clave: "camp", nombre: "Campeche", tenencia: "no", portal: "finanzas", url: "https://seafi.campeche.gob.mx/",
      textoPortal: "Secretaría de Administración y Finanzas (SEAFI) de Campeche: entra a Pago Vehicular para pagar en línea, o a Presupuesto Vehicular para ver cuánto debes." },
    { clave: "chis", nombre: "Chiapas", tenencia: "no", portal: "pago", url: "https://soluciones.finanzaschiapas.gob.mx/liquidacion_vehicular/default.aspx" },
    { clave: "chih", nombre: "Chihuahua", tenencia: "no", portal: "pago", url: "https://ipagos.chihuahua.gob.mx/" },
    { clave: "cdmx", nombre: "Ciudad de México", tenencia: "si", portal: "finanzas", url: "https://www.finanzas.cdmx.gob.mx/servicios/servicios-de-control-vehicular",
      textoPortal: "Secretaría de Administración y Finanzas de la Ciudad de México: busca “tenencia” o “refrendo”." },
    { clave: "coah", nombre: "Coahuila", tenencia: "no", portal: "pago", url: "https://www.pagafacil.gob.mx/",
      textoPortal: "PagaFácil, portal de pagos del Gobierno de Coahuila: entra a Control Vehicular y escribe tu placa para ver cuánto debes." },
    { clave: "col", nombre: "Colima", tenencia: "si", portal: "pago", url: "https://www.col.gob.mx/finanzas/contenido/MTAyNjg=",
      textoPortal: "Pago de tenencia y calcomanía vehicular del Gobierno de Colima: escribe tu placa y los últimos 4 dígitos del número de serie para ver cuánto debes y pagar en línea." },
    { clave: "dgo", nombre: "Durango", tenencia: "si", portal: "pago", url: "https://www.pagos.durango.gob.mx/",
      textoPortal: "Portal de pagos del Gobierno de Durango: entra a Vehicular, Refrendo, y escribe los datos de tu vehículo para ver cuánto pagas." },
    { clave: "gto", nombre: "Guanajuato", tenencia: "algunos", portal: "pago", url: "https://refrendo.guanajuato.gob.mx/" },
    { clave: "gro", nombre: "Guerrero", tenencia: "si", portal: "pago", url: "https://esefina.ingresos-guerrero.gob.mx/Tenencia/ModuloExterno/",
      corto: "Sí, con descuento por pronto pago",
      textoPortal: "Módulo de pago de tenencia de la Secretaría de Finanzas y Administración de Guerrero: escribe tu placa para ver cuánto debes." },
    { clave: "hgo", nombre: "Hidalgo", tenencia: "si", portal: "pago", url: "https://portaltributario.hidalgo.gob.mx/",
      textoPortal: "Portal Tributario de Hidalgo: entra a Refrendo Vehicular 2026 y escribe tu placa y los últimos cinco dígitos de tu número de serie." },
    { clave: "jal", nombre: "Jalisco", tenencia: "no", portal: "pago", url: "https://refrendo.jalisco.gob.mx/" },
    { clave: "mex", nombre: "Estado de México", tenencia: "si", portal: "pago", url: "https://tenencia.edomex.gob.mx/" },
    { clave: "mich", nombre: "Michoacán", tenencia: "no", portal: "pago", url: "https://refrendodigital.michoacan.gob.mx/" },
    { clave: "mor", nombre: "Morelos", tenencia: "si", portal: "pago", url: "https://digital.morelos.gob.mx/tramitesdigitales/refrendo-anual",
      textoPortal: "Refrendo anual vehicular en Morelos Digital, del Gobierno de Morelos: entras con tu cuenta Llave MX y escribes los datos de tu vehículo." },
    { clave: "nay", nombre: "Nayarit", tenencia: "no", portal: "pago", url: "https://hacienda.minayarit.gob.mx/pagos/consulta-de-adeudos/vehiculo-4",
      textoPortal: "Ventanilla Única de la Secretaría de Administración y Finanzas de Nayarit: elige Refrendo Vehicular (o Refrendo Motocicletas) y escribe tu placa para ver cuánto debes." },
    { clave: "nl", nombre: "Nuevo León", tenencia: "no", portal: "pago", url: "https://www.nl.gob.mx/refrendo",
      textoPortal: "Página oficial del refrendo de Nuevo León; el estado de cuenta con tu placa está en el portal del Instituto de Control Vehicular (ICV)." },
    { clave: "oax", nombre: "Oaxaca", tenencia: "si", portal: "pago", url: "https://siox.finanzasoaxaca.gob.mx/pagoTenencia",
      textoPortal: "Sistema de pago de la Secretaría de Finanzas de Oaxaca: escribe tu placa o tu número de serie para ver cuánto debes." },
    { clave: "pue", nombre: "Puebla", tenencia: "si", portal: "pago", url: "https://rl.puebla.gob.mx/adeudovehicular" },
    { clave: "qro", nombre: "Querétaro", tenencia: "si", portal: "pago", url: "https://tenencia.queretaro.gob.mx/",
      textoPortal: "Portal de tenencia de la Secretaría de Finanzas de Querétaro: escribe tu placa para sacar tu línea de captura y pagar en Recaudanet." },
    { clave: "qroo", nombre: "Quintana Roo", tenencia: "si", portal: "finanzas", url: "https://satq.qroo.gob.mx/",
      textoPortal: "Servicio de Administración Tributaria de Quintana Roo (SATQ): entra a Tenencia y Refrendo Vehicular; necesitas tu Registro Estatal de Contribuyentes (REC)." },
    { clave: "slp", nombre: "San Luis Potosí", tenencia: "no", portal: "pago", url: "https://enlacesipel.slp.gob.mx/ControlVehicular_Liquidacion",
      textoPortal: "Enlace SIPEL, portal de pagos de la Secretaría de Finanzas de San Luis Potosí: entra a Control Vehicular y escribe tu placa para ver cuánto debes." },
    { clave: "sin", nombre: "Sinaloa", tenencia: "no", portal: "pago", url: "https://ciudadano.sinaloa.gob.mx/",
      textoPortal: "Ciudadano Digital, portal de pagos del Gobierno de Sinaloa: entra a Contribuciones Vehiculares y escribe tu placa para ver cuánto debes." },
    { clave: "son", nombre: "Sonora", tenencia: "no", portal: "pago", url: "https://hacienda.sonora.gob.mx/revalidacion-placas",
      textoPortal: "Revalidación de placas de la Secretaría de Hacienda de Sonora: escribe tu placa para ver cuánto debes." },
    { clave: "tab", nombre: "Tabasco", tenencia: "no", portal: "pago", url: "https://llavecanje.tabasco.gob.mx/",
      textoPortal: "Llave Tabasco, portal del canje de placas de la Secretaría de Administración y Finanzas: escribe tu placa y los últimos seis dígitos de tu número de serie." },
    { clave: "tamps", nombre: "Tamaulipas", tenencia: "no", portal: "pago", url: "https://finanzas.tamaulipas.gob.mx/pago-de-contribuciones/control-vehicular/iniciar-tramite.php",
      textoPortal: "Pago de derechos de control vehicular de la Secretaría de Finanzas de Tamaulipas: escribe tu placa y tu número de serie para ver cuánto debes." },
    { clave: "tlax", nombre: "Tlaxcala", tenencia: "algunos", portal: "pago", url: "https://tlaxcallan.sefintlax.gob.mx/",
      textoPortal: "Oficina Virtual Tlaxcallan de la Secretaría de Finanzas de Tlaxcala: en Refrendo y Tenencia escribe tu NIV y tu placa para ver cuánto debes." },
    { clave: "ver", nombre: "Veracruz", tenencia: "si", portal: "pago", url: "https://www.ovh.gob.mx/",
      textoPortal: "Oficina Virtual de Hacienda (OVH) de Veracruz: escribe tu placa para ver cuánto debes." },
    { clave: "yuc", nombre: "Yucatán", tenencia: "no", portal: "pago", url: "https://regularizacion.yucatan.gob.mx/",
      textoPortal: "Portal del reemplacamiento del Gobierno de Yucatán: ahí renuevas tus placas en línea. Tus adeudos los revisas en la Agencia de Administración Fiscal de Yucatán (AAFY)." },
    { clave: "zac", nombre: "Zacatecas", tenencia: "no", portal: "finanzas", url: "https://sefin.zacatecas.gob.mx/",
      textoPortal: "Secretaría de Finanzas de Zacatecas: entra al Portal Tributario, saca tu presupuesto vehicular con tu placa y paga el control vehicular." }
  ];

  const TEXTO_PORTAL = {
    pago: "Página oficial de pago del estado: escribe tu placa para ver cuánto debes.",
    finanzas: "Secretaría de finanzas o de hacienda del estado: busca “tenencia”, “refrendo” o “control vehicular”.",
    catalogo: "Catálogo oficial de trámites del estado: busca “refrendo”, “control vehicular” o “tenencia”.",
    estatal: "Portal oficial del gobierno del estado: busca “refrendo”, “control vehicular” o “tenencia”. No encontramos la página exacta de pago."
  };

  // Lo que revisamos para 2026, estado por estado (20 de octubre de 2026). Cada dato tiene al menos 2 fuentes;
  // ninguna página oficial se pudo abrir directamente, así que todo queda pendiente de verificar en el portal.
  const TENENCIA_2026 = {
    // Tope de $638,000 con IVA y plazo al 30 de junio: Secretaría de Administración y Finanzas (comunicado de
    // enero de 2026; acuerdo de subsidio en la Gaceta Oficial de la CDMX del 16 ene 2026, según AMCPDF),
    // Expansión (dic 2025), El Financiero (28 abr 2026, amplía el plazo 3 meses) y adn40 (25 jun 2026).
    cdmx: {
      detalle: "La Ciudad de México sí cobra tenencia en 2026, pero con un subsidio. Los autos con valor de hasta $638,000 con IVA no la pagaron si estaban al corriente y pagaron el refrendo a más tardar el 30 de junio de 2026. Si se te pasó la fecha, revisa en el portal cuánto debes.",
      fuente: "Secretaría de Administración y Finanzas de la CDMX (comunicado de enero de 2026), El Financiero (28 de abril de 2026) y adn40 (25 de junio de 2026)."
    },
    // Tope de $638,000 con IVA, plazo al 6 de abril, 100% con placas 2021 o más nuevas y 50% con placas 2020:
    // acuerdo en la Gaceta del Gobierno del 19 dic 2025 (Uno TV), Crónica (6 ene 2026), Expansión (28 ene 2026).
    mex: {
      detalle: "El Estado de México sí cobra tenencia en 2026, pero con un subsidio. Los autos con valor de hasta $638,000 con IVA podían no pagarla si estaban al corriente y pagaron el refrendo a más tardar el 6 de abril de 2026. Había más condiciones, como el año de expedición de tus placas. Si se te pasó la fecha, revisa en el portal cuánto debes.",
      fuente: "Secretaría de Finanzas del Estado de México (acuerdo publicado en la Gaceta del Gobierno el 19 de diciembre de 2025), Crónica (6 de enero de 2026) y Expansión (28 de enero de 2026)."
    },
    // Volvió en 2025 solo para autos de valor alto (Motorpasión y Líder Empresarial, 2024 y 2025). La calculadora
    // 2026 de la Secretaría de Finanzas de Guanajuato (vista en el buscador) dice que la pagan los autos con
    // valor factura con IVA de más de $522,000; no ponemos la cifra en la página porque no la pudimos abrir.
    gto: {
      detalle: "Guanajuato volvió a cobrar tenencia en 2025, pero solo a los autos de mayor valor: en 2026, a los que valen más de $522,000 con IVA. La mayoría de los autos paga solo el refrendo cada año. En el portal oficial puedes ver si a tu auto le toca.",
      fuente: "Secretaría de Finanzas de Guanajuato (calculadora de 2026), Todo Sobre Autos (2026), Motorpasión y Líder Empresarial (notas de 2024 y 2025)."
    },
    // Estímulo de 100% a la tenencia para quien pagó el control vehicular del 1 de enero al 31 de marzo de 2026,
    // al corriente y con la verificación hecha; sin tope de valor publicado. Decreto anunciado por la gobernadora
    // (Al Calor Político, 31 dic 2025), adn40 (24 mar 2026) y La Silla Rota (3 ene 2026).
    ver: {
      detalle: "Veracruz sí cobra tenencia en 2026, pero con un estímulo de 100% para quien pagó el control vehicular entre el 1 de enero y el 31 de marzo de 2026, sin adeudos y con la verificación vehicular hecha. No encontramos un tope de valor. Si se te pasó la fecha, revisa en el portal cuánto debes.",
      fuente: "Gobierno de Veracruz (decreto de estímulo, citado por Al Calor Político el 31 de diciembre de 2025), adn40 (24 de marzo de 2026) y La Silla Rota (3 de enero de 2026)."
    },
    // Subsidio de 100% para quien pagó el control vehicular de $700 a tiempo y sin adeudos ni fotomultas; plazo
    // del 31 de marzo ampliado al 30 de abril de 2026 (adn40, 6 abr 2026; N+, 1 abr 2026). Sin tope de valor
    // (Todo Sobre Autos; adn40, N+ y TV Azteca no mencionan ninguno).
    pue: {
      detalle: "Puebla sí cobra tenencia en 2026, pero con un subsidio de 100% para quien pagó el control vehicular a más tardar el 30 de abril de 2026 (el plazo original era el 31 de marzo), sin adeudos ni fotomultas. No encontramos un tope de valor. Si se te pasó la fecha, revisa en el portal cuánto debes.",
      fuente: "adn40 (6 de abril de 2026), N+ (1 de abril de 2026), TV Azteca (30 de marzo de 2026) y Todo Sobre Autos (2026)."
    },
    // Hacienda de Jalisco anunció el refrendo 2026 ($1,000 autos) sin tenencia; Récord (ene 2026) y adn40 (2025)
    // lo listan entre los estados sin tenencia. Su Ley de Ingresos dejó de contemplarla en 2012 (AMDA).
    jal: {
      detalle: "Jalisco no cobra tenencia en 2026. Lo que pagas cada año es el refrendo de tus placas.",
      fuente: "Secretaría de la Hacienda Pública de Jalisco (refrendo 2026), Récord (enero de 2026) y adn40 (2025)."
    },
    // La revalidación 2026 incluye control vehicular, tarjeta, Cruz Roja e impuesto universitario, sin tenencia
    // (comunicado del Gobierno de Chihuahua, 29 ene 2026; N+ y La Razón). La tenencia estatal se quitó desde
    // 2011 (documento de cabildo de Juárez; La Jornada, 15 dic 2011).
    chih: {
      detalle: "Chihuahua no cobra tenencia desde 2011. Lo que pagas cada año es la revalidación vehicular, que incluye el control vehicular, la tarjeta de circulación, la aportación a la Cruz Roja y el impuesto universitario.",
      fuente: "Gobierno de Chihuahua (comunicados de la revalidación 2026 del 29 de enero y del 29 de abril de 2026), N+ y La Razón (2026); La Jornada (2011)."
    },
    // Oaxaca: estímulo fiscal de 100% a la tenencia para quien está al corriente (subsecretario de Ingresos, conferencia
    // del 5 ene 2026, citado por NVI Noticias, 6 ene 2026, La Tinta Oaxaca, 6 ene 2026, y El Universal Oaxaca, 8 ene 2026).
    oax: {
      detalle: "Oaxaca sí cobra tenencia, pero en 2026 tuvo un estímulo fiscal de 100%: quien estaba al corriente pagó $0 de tenencia y solo pagó los derechos vehiculares (placas, refrendo, tarjeta de circulación y verificación). Si debes años anteriores, el estímulo no aplica hasta que te pongas al corriente.",
      fuente: "Secretaría de Finanzas de Oaxaca (conferencia del 5 de enero de 2026), citada por NVI Noticias, La Tinta Oaxaca y El Universal Oaxaca (enero de 2026)."
    },
    // Guerrero: cobra tenencia con descuento por pronto pago de 10% en enero, 8% en febrero y 5% en marzo (Gobierno de
    // Guerrero, comunicado del 9 ene 2026; Quadratín Guerrero, 9 ene 2026; Uno TV, 20 mar 2026). Sitios de trámites
    // hablan de un subsidio para autos de menor valor, pero con topes que no coinciden ($200,000 y $400,000) y sin
    // fuente oficial ni de prensa: no lo usamos.
    gro: {
      detalle: "Guerrero sí cobra tenencia en 2026 y no encontramos un subsidio confirmado. Lo que hubo fue un descuento por pronto pago: 10% en enero, 8% en febrero y 5% en marzo. El monto depende del valor y el modelo de tu vehículo: revísalo en el portal con tu placa.",
      fuente: "Gobierno de Guerrero (comunicado del 9 de enero de 2026), Quadratín Guerrero (9 de enero de 2026) y Uno TV (20 de marzo de 2026)."
    },
    // Nuevo León quitó la tenencia estatal desde 2018 (Congreso de Nuevo León, boletín del 8 nov 2017; Todo Sobre
    // Autos, 2026; Posta, 2 feb 2025). Récord (ene 2026) la pone entre los estados que sí cobran: no lo usamos
    // porque ninguna otra fuente lo dice y el refrendo 2026 del ICV no la incluye (N+, adn40).
    nl: {
      detalle: "Nuevo León no cobra tenencia desde 2018. Lo que pagas cada año es el refrendo de tus placas al Instituto de Control Vehicular, que en 2026 dependió del modelo de tu auto.",
      fuente: "Congreso de Nuevo León (2017), Todo Sobre Autos (2026) y Posta (2025); refrendo 2026: N+ y adn40."
    },
    // La Ley de Ingresos de Chiapas 2026 no trae impuesto de tenencia (solo el de adquisición de vehículos usados),
    // y Todo Sobre Autos (2026) dice que no hay tenencia estatal. Lo que se paga es el refrendo.
    chis: {
      detalle: "Chiapas no cobra tenencia en 2026: su Ley de Ingresos no la incluye. Lo que pagas cada año es el refrendo de tu tarjeta de circulación, con descuento si pagas en enero, febrero o marzo.",
      fuente: "Ley de Ingresos del Estado de Chiapas 2026, Todo Sobre Autos (2026) y TV Azteca (2026)."
    },
    // Michoacán no cobra tenencia estatal (Todo Sobre Autos, 2026: la Ley de Hacienda no la contempla; TramitaSeguro,
    // desde 2012; Récord, ene 2026, lo lista entre los estados sin tenencia).
    // Baja California cobra tenencia solo a vehículos de mayor valor (Tus Buenas Noticias, 6 ene 2026; Posta, 14 ene 2026;
    // Todo Sobre Autos, con la Ley de Hacienda, arts. 156-15 a 156-28; Récord, ene 2026, la pone entre los que cobran).
    // El tope no coincide: Tus Buenas Noticias y Posta dicen más de $685,000 (valor depreciado); Todo Sobre Autos,
    // $500,000 o más sin IVA y depreciado, con hasta 9 años de antigüedad. No ponemos un tope en la calculadora.
    bc: {
      detalle: "Baja California cobra tenencia solo a los vehículos de mayor valor. Las fuentes no coinciden en el tope (unos $500,000 o $685,000, según el valor depreciado). La mayoría de los autos paga solo el refrendo de la tarjeta de circulación. En el portal oficial ves si a tu auto le toca.",
      fuente: "Tus Buenas Noticias (6 de enero de 2026), Posta (14 de enero de 2026), Todo Sobre Autos (2026) y Récord (enero de 2026)."
    },
    // Tamaulipas no cobra tenencia estatal: el capítulo del impuesto en su Ley de Hacienda está derogado (Todo Sobre
    // Autos, 2026; TramitaSeguro, 2026). Récord (ene 2026) lo pone entre los estados sin tenencia.
    tamps: {
      detalle: "Tamaulipas no cobra tenencia en 2026. Lo que pagas cada año son los derechos de control vehicular (placas, engomado y tarjeta de circulación), con 30% de descuento si estás al corriente.",
      fuente: "Todo Sobre Autos (2026), TramitaSeguro (2026) y Récord (enero de 2026); descuento de 30%: adn40 y Posta (2026)."
    },
    // Coahuila no cobra tenencia en 2026 (Posta, 24 abr 2026; Todo Sobre Autos, con la Ley de Hacienda: solo conserva
    // adeudos del impuesto hasta 2016). TramitaSeguro dice que sí la cobra con subsidio: no lo usamos.
    coah: {
      detalle: "Coahuila no cobra tenencia en 2026. Lo que pagas cada año es el control vehicular, más los impuestos y aportaciones que se suman en el mismo pago.",
      fuente: "Posta (24 de abril de 2026) y Todo Sobre Autos (Ley de Hacienda de Coahuila, 2026); control vehicular: Vanguardia y Uno TV (enero de 2026)."
    },
    // Hidalgo cobra tenencia, pero con el programa Circula Seguro quedó exento de la de 2026 quien estaba al corriente y
    // pagó el refrendo del 2 de enero al 30 de junio (Portal Tributario de Hidalgo, página de tenencia y refrendo 2026,
    // abierta el 27 nov 2026; Criterio Hidalgo, 8 ene 2026; Todo Sobre Autos). Además, desde la factura de menos de $200,000
    // (subtotal, sin IVA) ya no se causa tenencia, y arriba de eso solo se paga sobre lo que excede (Portal Tributario;
    // Todo Sobre Autos, arts. 37 y 41 de la Ley de Hacienda).
    hgo: {
      detalle: "Hidalgo sí cobra tenencia, pero en 2026 quedó exento de ella quien estaba al corriente y pagó el refrendo a más tardar el 30 de junio de 2026 (programa Circula Seguro). Además, los autos con factura de menos de $200,000 sin IVA ya no pagan tenencia. Si se te pasó la fecha, revisa en el portal cuánto debes.",
      fuente: "Portal Tributario del Gobierno de Hidalgo (tenencia y refrendo 2026), Criterio Hidalgo (8 de enero y 1 de julio de 2026) y Todo Sobre Autos (2026)."
    },
    // Sinaloa no cobra tenencia estatal en 2026: la Ley de Hacienda solo la conserva para adeudos (Todo Sobre Autos, 2026;
    // TramitaSeguro, 2026; calcu.mx). Récord (ene 2026) pone a Sinaloa en las dos listas: no lo usamos.
    sin: {
      detalle: "Sinaloa no cobra tenencia en 2026. Lo que pagas cada año es la calcomanía vehicular (el refrendo de tus placas), con 55% de descuento para autos modelo 2011 o anteriores si pagas a tiempo.",
      fuente: "Todo Sobre Autos (2026), TramitaSeguro (2026) y calcu.mx; descuento de 55%: adn40, Luz Noticias y Noro (2026)."
    },
    // Sonora no cobra tenencia estatal: los artículos del impuesto en su Ley de Hacienda están derogados (Todo Sobre Autos,
    // 2026, arts. 212-A a 212-G 11). Récord (ene 2026) lo pone entre los estados sin tenencia.
    son: {
      detalle: "Sonora no cobra tenencia en 2026. Lo que pagas cada año es la revalidación de tus placas, con descuento si pagas de enero a marzo, sobre todo en línea.",
      fuente: "Todo Sobre Autos (Ley de Hacienda de Sonora, 2026) y Récord (enero de 2026); revalidación 2026: N+ y El Imparcial (enero de 2026)."
    },
    // San Luis Potosí no cobra tenencia (Secretaría de Finanzas de SLP, comunicado del 3 ene 2026, abierto el 30 nov 2026;
    // El Congresista, 3 ene 2026; tenenciavehicular.com.mx; Rastreator, 6 abr 2026, dice que se eliminó desde 2015).
    slp: {
      detalle: "San Luis Potosí no cobra tenencia en 2026. Lo que pagas cada año es el control vehicular: en 2026 bajó a $1,400 y no se cobró la tarjeta de circulación, que dura tres años.",
      fuente: "Secretaría de Finanzas de San Luis Potosí (comunicado del 3 de enero de 2026), El Congresista (3 de enero de 2026) y Rastreator (abril de 2026)."
    },
    // Tabasco no cobra tenencia estatal desde 2015: la Ley de Hacienda solo la conserva para adeudos de 2014 y antes (Todo
    // Sobre Autos, 2026, arts. 83 y 85 y tercero transitorio; Rastreator, 2023). En 2026 tocó canje de placas, que sustituye
    // al refrendo (Todo Sobre Autos; TV Azteca; Tus Buenas Noticias, 6 ene 2026).
    tab: {
      detalle: "Tabasco no cobra tenencia desde 2015. En 2026 no hubo refrendo: tocó el canje de placas, que incluye las placas, la tarjeta de circulación y el engomado, y se hizo del 5 de enero al 30 de abril.",
      fuente: "Todo Sobre Autos (Ley de Hacienda de Tabasco, 2026) y Rastreator; canje de placas: Diario de Tabasco, Tus Buenas Noticias y TV Azteca (enero de 2026)."
    },
    // Yucatán no cobra tenencia desde 2016 (Diario de Yucatán con El Universal, 16 nov 2025; Todo Sobre Autos, 2026; Trámite MX,
    // decreto 325/2015). En 2026 no hubo refrendo anual (calcu.mx; Todo Sobre Autos; Trámite MX no encontró decreto que lo
    // aplique): lo que siguió fue el reemplacamiento de 2025, con plazo al 30 jun 2026 (adn40, 16 abr 2026; Yucatán a la Mano).
    yuc: {
      detalle: "Yucatán no cobra tenencia desde 2016, y en 2026 no hubo refrendo anual. Lo que tocó fue terminar el reemplacamiento que empezó en 2025: el plazo para hacerlo sin multa fue el 30 de junio de 2026.",
      fuente: "Diario de Yucatán (16 de noviembre de 2025), Todo Sobre Autos (2026) y Trámite MX (2026); reemplacamiento: adn40 (16 de abril de 2026) y Yucatán a la Mano (26 de mayo de 2026)."
    },
    // Querétaro cobra tenencia (Ley de Hacienda, art. 31, según Todo Sobre Autos), con el programa Apoyo Tenencia 2026: hasta 99%
    // de la tenencia para vehículos de hasta $800,000 de valor depreciado sin IVA que pagaron tenencia y refrendo de enero a marzo,
    // al corriente (términos y condiciones de la Secretaría de Finanzas, abiertos el 2 dic 2026: el 1% restante "sujeto a
    // disponibilidad presupuestal"). La prensa lo reporta como exención total (Posta, 10 mar 2026; adn40, 20 mar 2026; Rotativo, 7 abr 2026).
    qro: {
      detalle: "Querétaro sí cobra tenencia, pero con el programa Apoyo Tenencia 2026 no la pagaron (o pagaron casi nada) los vehículos con valor depreciado de hasta $800,000 sin IVA, al corriente, que pagaron tenencia y refrendo de enero a marzo de 2026. Si se te pasó la fecha, revisa en el portal cuánto debes.",
      fuente: "Secretaría de Finanzas de Querétaro (términos y condiciones del Programa Apoyo Tenencia 2026), Posta (10 de marzo de 2026), adn40 (20 de marzo de 2026) y Rotativo (7 de abril de 2026)."
    },
    // Morelos volvió a la tenencia estatal en 2025 (Ley General de Hacienda, art. 7 BIS-15, según Todo Sobre Autos), pero queda exento
    // quien paga el refrendo anual a tiempo: hasta el 31 de mayo de 2026 (adn40, 26 abr 2026; Diario de Morelos, 8 abr 2026, con la
    // Coordinación General de Movilidad y Transportes; tenenciavehicular.com.mx). calcu.mx habla de un tope de $350,000 sin otra
    // fuente: no lo usamos.
    mor: {
      detalle: "Morelos sí cobra tenencia, pero en 2026 quedó exento de ella quien pagó el refrendo anual a más tardar el 31 de mayo de 2026, sin adeudos de años anteriores. No encontramos un tope de valor confirmado. Si se te pasó la fecha, revisa en el portal cuánto debes.",
      fuente: "adn40 (26 de abril de 2026), Diario de Morelos (8 de abril de 2026, con la Coordinación General de Movilidad y Transportes) y Todo Sobre Autos (2026)."
    },
    // Quintana Roo cobra tenencia (autos de hasta 9 años, según Todo Sobre Autos), con subsidio de 100% a quien hizo el canje de placas
    // de enero a marzo de 2026 sin adeudos de control vehicular (Sol Quintana Roo, 6 dic 2025; Heraldo de México Quintana Roo, 10 dic
    // 2025; El Zenit, 16 ene 2026; adn40, 16 feb 2026; Diario de Yucatán, 26 mar 2026).
    qroo: {
      detalle: "Quintana Roo sí cobra tenencia, pero con un subsidio de 100% para quien hizo el canje de placas de enero a marzo de 2026 sin adeudos de control vehicular de años anteriores. En 2026 no hubo refrendo: tocó el canje de placas. Si se te pasó la fecha, revisa en el portal cuánto debes.",
      fuente: "Sol Quintana Roo (6 de diciembre de 2025), Heraldo de México Quintana Roo (10 de diciembre de 2025), adn40 (16 de febrero de 2026) y Diario de Yucatán (26 de marzo de 2026)."
    },
    // Durango cobra tenencia, pero la subsidia al 100% a quien está al corriente en la tenencia y en los derechos del vehículo
    // (Ley de Ingresos 2026, art. 9, apartado A, y Ley de Hacienda, art. 68, abiertas en congresodurango.gob.mx el 4 dic 2026;
    // Posta, 3 dic 2025; El Siglo de Durango, 1 ene 2026; Todo Sobre Autos, 2026). Los autos nuevos, solo si se compraron en Durango.
    dgo: {
      detalle: "Durango sí tiene tenencia en su ley, pero en 2026 la subsidió al 100% a quien estaba al corriente en la tenencia y en los derechos de su vehículo, con sus datos al día en el Registro Estatal Vehicular (los autos nuevos, solo si se compraron en Durango). Lo que pagas cada año es el refrendo, con descuento de enero a abril.",
      fuente: "Ley de Ingresos del Estado de Durango 2026 (art. 9) y Ley de Hacienda del Estado de Durango (art. 68), Posta (3 de diciembre de 2025), El Siglo de Durango (1 de enero de 2026) y Todo Sobre Autos (2026)."
    },
    // Zacatecas no cobra tenencia en 2026: el impuesto sigue en la Ley de Hacienda, pero su cobro está suspendido (Todo Sobre Autos,
    // 2026); calcu.mx y tenenciavehicular.com.mx también dicen que no se cobra. Lo que se paga es el derecho de control vehicular.
    zac: {
      detalle: "Zacatecas no cobra tenencia en 2026: el impuesto sigue en la ley, pero su cobro está suspendido. Lo que pagas cada año es el control vehicular, que depende del modelo, con estímulos en los primeros meses del año.",
      fuente: "Todo Sobre Autos (Ley de Hacienda de Zacatecas, 2026), calcu.mx y tenenciavehicular.com.mx; estímulos de 2026: Secretaría de Finanzas de Zacatecas e Imagen Zacatecas."
    },
    // Aguascalientes no cobra tenencia desde el 1 de enero de 2016 (Todo Sobre Autos, con la reforma publicada el 31 dic 2014;
    // Rastreator, 23 mar 2026). Lo que se paga es el control vehicular.
    ags: {
      detalle: "Aguascalientes no cobra tenencia desde 2016. Lo que pagas cada año es el control vehicular: $960 en 2026, con 10% de descuento si pagas de enero a marzo.",
      fuente: "Todo Sobre Autos (2026) y Rastreator (23 de marzo de 2026); control vehicular 2026: Metropolitano Aguascalientes, Tus Buenas Noticias y La Pluma Centro Norte."
    },
    // Nayarit no cobra tenencia: el capítulo del impuesto estatal en la Ley de Hacienda (arts. 31 a 54) está "DEROGADO, P.O. 12 DE
    // NOVIEMBRE DE 2016" (Ley de Hacienda del Estado de Nayarit, abierta en congresonayarit.gob.mx el 7 dic 2026; Cartrade; Todo Sobre
    // Autos y tenenciavehicular.com.mx, 2026). calcu.mx dice que hay tenencia con subsidio hasta $400,000: no coincide con la ley.
    nay: {
      detalle: "Nayarit no cobra tenencia: el impuesto se derogó en 2016. En 2026 tocó el reemplacamiento (canje total de placas), que incluye las placas, la tarjeta de circulación, el engomado y la verificación, con 15% de descuento hasta el 31 de diciembre de 2026.",
      fuente: "Ley de Hacienda del Estado de Nayarit (capítulo de tenencia derogado el 12 de noviembre de 2016), Todo Sobre Autos y tenenciavehicular.com.mx; reemplacamiento: adn40 (6 de abril y 24 de junio de 2026), Meganoticias (14 de octubre de 2026) y Tribuna de la Bahía (24 de noviembre de 2026)."
    },
    // Tlaxcala tiene tenencia, pero con tasa de 0% para vehículos con valor total de hasta $550,000 y exención para híbridos y eléctricos
    // en 2026 (Ley de Ingresos del Estado de Tlaxcala 2026, arts. 27 y 28, abierta en congresodetlaxcala.gob.mx el 7 dic 2026; Todo Sobre
    // Autos, 2026, que dice que el valor es sin IVA). Rastreator y calcu.mx dan un tope de $175,000, que no coincide con la ley.
    tlax: {
      detalle: "Tlaxcala cobra tenencia solo a los vehículos de más de $550,000: hasta ese valor la tasa es de 0% en 2026, y los híbridos y eléctricos están exentos. Arriba de $550,000 se paga sobre la diferencia. Lo que pagan todos cada año es el refrendo: $452 en enero y $469 desde febrero.",
      fuente: "Ley de Ingresos del Estado de Tlaxcala 2026 (artículos 27 y 28) y Todo Sobre Autos (2026); refrendo: agencia de noticias del Gobierno de Tlaxcala (8 de enero de 2026), adn40 (26 de febrero de 2026), Escenario Tlaxcala y Rastreator."
    },
    // Campeche no cobra tenencia desde el 1 de enero de 2016 (Todo Sobre Autos, con el Decreto 4 de la LXII Legislatura;
    // tenenciavehicular.com.mx; calcu.mx). En 2026 tocó el canje de placas, que sustituye al refrendo (Todo Sobre Autos; Por Esto).
    camp: {
      detalle: "Campeche no cobra tenencia desde 2016. En 2026 no hubo refrendo: tocó el canje de placas, que se pagó del 1 de enero al 31 de marzo ($1,530 en enero y $1,584 desde febrero para autos).",
      fuente: "Todo Sobre Autos (Ley de Hacienda de Campeche, 2026), tenenciavehicular.com.mx y calcu.mx; canje de placas: Por Esto (5 de enero y 1 de mayo de 2026), Todo Sobre Autos y La Jornada Maya (18 de abril de 2026)."
    },
    // Baja California Sur no cobra tenencia estatal: Posta (9 ene 2026) dice que no rige desde 2015, Récord (ene 2026) la pone entre
    // los estados que la quitaron en 2012 y Tramitaseguro (nov 2025) dice que no se cobra. Coinciden en que no se cobra; el año, no.
    // Lo que se paga es la revalidación (o "revista") vehicular: Ley de Derechos y Productos de BCS, art. 27, fr. I, numeral 8.
    bcs: {
      detalle: "Baja California Sur no cobra tenencia estatal. Lo que pagas cada año es la revalidación vehicular (también le dicen revista), en los primeros cuatro meses del año: en 2025 fue de $581 para autos y en 2026 estimamos unos $603.",
      fuente: "Posta (9 de enero de 2026), Récord (enero de 2026) y Tramitaseguro (2025); revalidación: Ley de Derechos y Productos de Baja California Sur (art. 27) y tarifas de derechos estatales 2025 de la Secretaría de Finanzas y Administración."
    },
    // Colima sí tiene tenencia (Ley de Hacienda, arts. 41 V a 41 Z BIS 15), con subsidio de 100% a quien no tiene adeudos de 2025 y
    // anteriores y paga en los primeros tres meses (Ley de Ingresos 2026, art. 11, fr. II, según Todo Sobre Autos; Ahorra Seguros, 23 jun
    // 2026). Kavak (ago 2026) dice que el subsidio es solo para autos de hasta $300,000: no coincide con las otras dos fuentes.
    col: {
      detalle: "Colima sí cobra tenencia, pero en 2026 la subsidió al 100% a quien no tenía adeudos de años anteriores y pagó la calcomanía fiscal vehicular a más tardar el 31 de marzo. Los autos comprados en 2026 tenían el subsidio si se registraban dentro de los 60 días siguientes a la compra. Si se te pasó la fecha, revisa en el portal cuánto debes.",
      fuente: "Todo Sobre Autos (Ley de Hacienda y Ley de Ingresos 2026 de Colima) y Ahorra Seguros (23 de junio de 2026); calcomanía: Uno TV (7 de enero de 2026), Todo Sobre Autos y Ahorra Seguros."
    },
    mich: {
      detalle: "Michoacán no cobra tenencia en 2026. Lo que pagas cada año es el refrendo de tus placas, con 10% de descuento si pagas en enero.",
      fuente: "Todo Sobre Autos (2026), Récord (enero de 2026) y TramitaSeguro (2026); refrendo 2026: Tus Buenas Noticias y adn40."
    }
  };

  // Nombre con artículo para armar frases ("la Ciudad de México", "el Estado de México", "Jalisco").
  const ARTICULO = { cdmx: "la", mex: "el" };
  function conArticulo(e) {
    return ARTICULO[e.clave] ? ARTICULO[e.clave] + " " + e.nombre : e.nombre;
  }

  // Títulos cortos del resultado. Los estados en "si", "algunos" o "no" tienen su detalle en TENENCIA_2026.
  const TEXTO_TENENCIA = {
    si: { corto: "Sí, con subsidio" },
    algunos: { corto: "Solo a algunos autos" },
    no: { corto: "No se cobra" },
    revisar: {
      corto: "Revisa en tu estado",
      detalle: n => `No revisamos a fondo si ${n} cobra tenencia en 2026. Lo que pagan casi todos los estados cada año es el refrendo o control vehicular de las placas.`
    }
  };

  // Datos de tenencia y portal de un estado por su clave, o null si la clave no existe.
  // fuente: de dónde sale el dato de 2026 ("" si no lo revisamos). confirmado: false porque ningún dato se
  // pudo verificar abriendo el portal oficial.
  function tenenciaEstado(clave) {
    const e = ESTADOS.find(x => x.clave === clave);
    if (!e) return null;
    const t = TEXTO_TENENCIA[e.tenencia];
    const r = TENENCIA_2026[e.clave];
    return Object.assign({}, e, {
      corto: e.corto || t.corto, detalle: r ? r.detalle : t.detalle(conArticulo(e)), fuente: r ? r.fuente : "",
      descripcionPortal: e.textoPortal || TEXTO_PORTAL[e.portal],
      nombreFrase: conArticulo(e), dominio: new URL(e.url).hostname, confirmado: false
    });
  }

  // Estados en orden alfabético por el nombre que se ve en el selector ("Estado de México" va en la E).
  function estadosOrdenados() {
    return ESTADOS.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  }

  // ---------------------------------------------------------------- Tenencia y refrendo 2026: una página por estado
  // Una entrada por cada estado que ya tiene su página en auto/tenencia/<slug>/ (la lista de los 32 está en
  // auto/tenencia/). Para agregar un estado: copia una entrada, pon sus cifras con 2 fuentes cada una, crea la
  // página copiando la de un estado parecido y quítale el "próximamente" en auto/tenencia/index.html.
  // Revisado el 16 de noviembre de 2026 (Veracruz, Puebla y Guanajuato, el 18 de noviembre; Nuevo León, Chiapas y
  // Michoacán, el 20 de noviembre; Oaxaca, Chihuahua y Guerrero, el 23 de noviembre; Baja California, Tamaulipas y Coahuila,
  // el 25 de noviembre; Hidalgo, Sinaloa y Sonora, el 27 de noviembre; San Luis Potosí, Tabasco y Yucatán, el 30 de noviembre;
  // Querétaro, Morelos y Quintana Roo, el 2 de diciembre; Durango, Zacatecas y Aguascalientes, el 4 de diciembre; Nayarit,
  // Tlaxcala y Campeche, el 7 de diciembre; Baja California Sur y Colima, el 9 de diciembre). Con eso están los 32 estados.
  // Casi ningún portal oficial dio las cifras (403 desde nuestra red, o se abrió sin montos): cada cifra se confirmó con al
  // menos 2 fuentes secundarias y queda pendiente de cotejar en el portal del estado. Las excepciones: el Portal Tributario de
  // Hidalgo (27 nov 2026), el comunicado de la Secretaría de Finanzas de San Luis Potosí y los decretos 146/2025 y 210/2026
  // de la AAFY de Yucatán (abiertos el 30 nov 2026), los términos del Programa Apoyo Tenencia 2026 de Querétaro (2 dic 2026),
  // la Ley de Ingresos 2026 y la Ley de Hacienda de Durango, el comunicado de febrero de la Secretaría de Finanzas de Zacatecas y
  // el portal de pago de Aguascalientes (4 dic 2026), la Ley de Hacienda de Nayarit, la Ley de Ingresos 2026 de Tlaxcala y la página
  // de la SEAFI de Campeche (7 dic 2026), y las tarifas de derechos 2025 y la Ley de Derechos y Productos de Baja California Sur y la página
  // de pago de Colima (9 dic 2026).
  // refrendo: lo que cuesta el pago anual de placas y tarjeta (null = no encontramos el monto).
  // tope: valor del vehículo con IVA hasta el que aplica el subsidio de 100% a la tenencia (null = no hay tenencia).
  // plazo: último día para pagar a tiempo (con subsidio o sin recargos). placas: año de las placas que da el
  // subsidio completo y el de la mitad. extras: cobros que se suman al refrendo. descuentoEnLinea: pronto pago.
  const PAGINAS_TENENCIA = {
    mex: {
      slug: "estado-de-mexico", corto: "Edomex", cobraTenencia: true,
      // Refrendo 2026: $990 autos y $731 motos (en 2025 fueron $917 y $677). El Imparcial (7 ene 2026),
      // Expansión (28 ene 2026) y adn40 (16 mar 2026).
      refrendo: { auto: 990, moto: 731 },
      // Subsidio de 100% para valor con IVA de hasta $638,000 (autos) y $250,000 (motos): las mismas tres fuentes.
      tope: { auto: 638000, moto: 250000 },
      // Plazo del subsidio: lunes 6 de abril de 2026 (Expansión, 28 ene 2026; adn40, 16 mar 2026).
      plazo: "2026-04-06",
      // Placas expedidas en 2021 o después: 100%; placas de 2020: 50% (adn40, 16 mar 2026; Crónica, 6 ene 2026,
      // y Uno TV con el acuerdo de la Gaceta del Gobierno del 19 dic 2025). Placas más viejas: sin dato confirmado.
      placas: { completo: 2021, mitad: 2020 },
      extras: [], descuentoEnLinea: null
    },
    cdmx: {
      slug: "ciudad-de-mexico", corto: "CDMX", cobraTenencia: true,
      // Refrendo (renovación anual de la tarjeta de circulación, art. 219 del Código Fiscal de la CDMX): $760.
      // Uno TV (5 ene 2026), El Financiero (31 dic 2025) y adn40 (25 jun 2026). De motos no encontramos el monto.
      refrendo: { auto: 760, moto: null },
      // Tope del subsidio con IVA: $638,000 autos y $250,000 motos (Uno TV, 5 ene 2026; El Financiero, 31 dic 2025).
      tope: { auto: 638000, moto: 250000 },
      // Plazo: 31 de marzo de 2026, ampliado al 30 de junio de 2026 (El Imparcial, 29 abr 2026; adn40, 25 jun 2026).
      plazo: "2026-06-30", plazoOriginal: "2026-03-31",
      placas: null, extras: [], descuentoEnLinea: null
    },
    jal: {
      slug: "jalisco", corto: "Jalisco", cobraTenencia: false,
      // Refrendo 2026: $1,000 autos y camionetas y $600 motos, más $40 para la Cruz Roja y $60 para el Hogar
      // Cabañas: $1,100 y $700 en total. Uno TV (6 ene 2026) y TV Azteca (ene 2026); los $1,000, también adn40.
      refrendo: { auto: 1000, moto: 600 },
      extras: [{ nombre: "Cruz Roja", monto: 40 }, { nombre: "Hogar Cabañas", monto: 60 }],
      tope: null, placas: null,
      // Ese precio vale del 2 de enero al último día hábil de marzo (martes 31 de marzo de 2026); después hay
      // recargos. Uno TV (6 ene 2026) y adn40 ("antes de concluir marzo", mar 2026).
      plazo: "2026-03-31",
      // 5% de descuento por pagar en línea en enero y febrero: TV Azteca y adn40. No dicen si se aplica también
      // a los $100 de donativos: lo aplicamos solo a los $1,000 (o $600) del refrendo, como estimación.
      descuentoEnLinea: { porcentaje: 5, hasta: "2026-02-28" }
    },
    ver: {
      slug: "veracruz", corto: "Veracruz", cobraTenencia: true,
      // Control vehicular 2026, con el 15% de fomento a la educación: $1,239 autos (Uno TV, 7 ene 2026; La Silla
      // Rota, 3 ene 2026, con el precio de la Oficina Virtual de Hacienda) y $690 motos (Uno TV). Es el precio de
      // enero: se calcula en UMA y Todo Sobre Autos da $1,287 y $715 después de la UMA de febrero (una sola
      // fuente; la diferencia cuadra con la subida de la UMA de $113.14 a $117.31).
      refrendo: { auto: 1239, moto: 690 },
      // Sin tope de valor publicado para el estímulo de 100% (Al Calor Político, adn40, La Silla Rota).
      tope: null,
      // Estímulo del 1 de enero al 31 de marzo de 2026 (Al Calor Político, 31 dic 2025; adn40, 24 mar 2026).
      // Todo Sobre Autos dice hasta el 30 de abril: no lo usamos porque las otras dos fuentes dicen 31 de marzo.
      plazo: "2026-03-31",
      // Pide la verificación vehicular hecha (Al Calor Político y adn40).
      pideVerificacion: true,
      placas: null, extras: [], descuentoEnLinea: null,
      // Descuento al control vehicular por pagar antes: 15% en enero, 8% en febrero y 7% en marzo (La Silla
      // Rota, 3 ene 2026, y Todo Sobre Autos, con el art. 16 B del Código de Derechos). Lo aplicamos al precio de
      // enero como estimación.
      descuentosPorMes: { enero: 15, febrero: 8, marzo: 7 }
    },
    pue: {
      slug: "puebla", corto: "Puebla", cobraTenencia: true,
      // Control vehicular 2026: $700, igual para autos y motos (en 2025, $670). N+ (7 ene 2026), adn40 (2 mar y
      // 6 abr 2026), TV Azteca (30 mar 2026) y Todo Sobre Autos (autos y motos, art. 31 A de la Ley de Ingresos).
      // Uno TV (7 ene 2026) da $235 a $890 para motos según los cilindros, pero TV Azteca dice que esos montos
      // son de la tenencia completa: usamos $700, que dan adn40 y Todo Sobre Autos para motos.
      refrendo: { auto: 700, moto: 700 },
      tope: null,
      // Plazo del 31 de marzo ampliado al jueves 30 de abril de 2026 (N+, 1 abr 2026; adn40, 6 abr 2026).
      plazo: "2026-04-30", plazoOriginal: "2026-03-31",
      placas: null, extras: [], descuentoEnLinea: null
    },
    gto: {
      slug: "guanajuato", corto: "Guanajuato", cobraTenencia: true,
      // Refrendo 2026: $940 autos (en 2025, $672; el Congreso bajó la propuesta de $1,180). Uno TV (7 ene 2026),
      // Tus Buenas Noticias (18 dic 2025) y El Universal. Motos: $200 según Todo Sobre Autos y Eje Central
      // (propuesta, 11 dic 2025) y $198 según Uno TV: usamos $200 como estimación.
      refrendo: { auto: 940, moto: 200 },
      // Tenencia (impuesto a vehículos de mayor valor) solo si el vehículo vale más de $522,000 con IVA
      // ($450,000 sin IVA): calculadora 2026 de la Secretaría de Finanzas (vista en el buscador) y Todo Sobre Autos.
      // No hay subsidio que dependa del plazo: solo cuenta el valor.
      tope: { auto: 522000, moto: 522000 }, soloPorValor: true,
      // Plazo sin multa: 31 de marzo, ampliado al jueves 9 de abril de 2026 (Uno TV, 3 abr 2026; Todo Sobre Autos).
      plazo: "2026-04-09", plazoOriginal: "2026-03-31",
      placas: null, extras: [], descuentoEnLinea: null
    },
    nl: {
      slug: "nuevo-leon", corto: "Nuevo León", cobraTenencia: false,
      // Refrendo 2026 del Instituto de Control Vehicular, en UMA (con la UMA de enero, $113.14). Precio normal y
      // precio de enero (pronto pago), por modelo: 2011 o anterior $2,206 y $1,075; 2012 a 2016 $2,829 y $1,698;
      // 2017 o más nuevo $3,960 y $3,762; motos, remolques y todoterreno $792 y $752; eléctricos $1,980 y $1,881.
      // N+ (2 ene 2026), Tus Buenas Noticias (14 ene 2026), Posta y El Congresista (ene 2026); los de enero,
      // también adn40 (5 mar 2026). Todo Sobre Autos da $4,106, $2,933, $2,288, $821 y $2,053 con la UMA de
      // febrero ($117.31): una sola fuente, así que usamos los de enero. Uno TV (7 ene 2026) trae $3,368, $1,657 y
      // $1,030, que no coinciden con ninguna otra fuente de 2026: no los usamos.
      refrendo: { auto: 3960, moto: 792, electrico: 1980 },
      // Tarifa según el modelo (hasta = último año del rango). enero: lo que costaba pagando en enero.
      tarifas: {
        auto: [{ hasta: 2011, monto: 2206, enero: 1075 }, { hasta: 2016, monto: 2829, enero: 1698 }, { monto: 3960, enero: 3762 }],
        moto: [{ monto: 792, enero: 752 }],
        electrico: [{ monto: 1980, enero: 1881 }]
      },
      tope: null, placas: null, extras: [], descuentoEnLinea: null,
      // Sin recargos hasta el último día hábil de marzo: martes 31 de marzo de 2026 (adn40, 5 mar 2026, con el ICV;
      // Uno TV, 20 mar 2026; Todo Sobre Autos).
      plazo: "2026-03-31"
    },
    chis: {
      slug: "chiapas", corto: "Chiapas", cobraTenencia: false,
      // Refrendo 2026, servicio particular: $1,219 autos y $1,043 motos, ya con el 6% del art. 261 D del Código
      // Fiscal (Todo Sobre Autos y TV Azteca, 17 jun 2026). Uno TV (7 ene 2026) da $1,150 y $984, que son los mismos
      // montos sin ese 6% ($1,150 x 1.06 = $1,219). En 2025 eran $872 y $714 en la Ley de Derechos.
      refrendo: { auto: 1219, moto: 1043 },
      tope: null, placas: null, extras: [], descuentoEnLinea: null,
      // Se paga en los tres primeros meses del año (art. 6 de la Ley de Derechos; Uno TV, 20 mar 2026; Todo Sobre Autos).
      plazo: "2026-03-31",
      // Descuento por pronto pago: 15% en enero, 10% en febrero y 5% en marzo (art. 4 A, fr. III, de la Ley de
      // Ingresos 2026 y Todo Sobre Autos). Solo para quien no tiene adeudos (TV Azteca y Uno TV).
      descuentosPorMes: { enero: 15, febrero: 10, marzo: 5 }, descuentoPideAlCorriente: true
    },
    mich: {
      slug: "michoacan", corto: "Michoacán", cobraTenencia: false,
      // Refrendo 2026: $1,256 autos y camionetas y $401 motos (Uno TV, 7 ene 2026; adn40, 27 abr 2026; Todo Sobre
      // Autos, con el art. 20 de la Ley de Ingresos 2026). Los $1,256 también en Tus Buenas Noticias (6 ene 2026).
      refrendo: { auto: 1256, moto: 401 },
      tope: null, placas: null, extras: [], descuentoEnLinea: null,
      // Sin recargos hasta el jueves 30 de abril de 2026 (adn40, con la Secretaría de Finanzas; Tus Buenas Noticias;
      // Todo Sobre Autos).
      plazo: "2026-04-30",
      // 10% de descuento pagando en enero, en línea o en ventanilla: Tus Buenas Noticias, El Congresista (5 ene
      // 2026), Sobrecontexto (8 ene 2026) y Todo Sobre Autos.
      descuentosPorMes: { enero: 10 }
    },
    oax: {
      slug: "oaxaca", corto: "Oaxaca", cobraTenencia: true,
      // Paquete de derechos 2026 para autos particulares: placas, refrendo, tarjeta de circulación y verificación por
      // $2,299 en enero (NVI Noticias, 6 ene 2026; La Tinta Oaxaca, 6 ene 2026; El Universal Oaxaca, 8 ene 2026; Ecos
      // del Pacífico, 9 ene 2026). En 2025 fueron $2,316. Se cobra en UMA: desde febrero subió con la UMA nueva y
      // ninguna fuente da el monto; con $117.31 / $113.14 serían unos $2,384 (estimado nuestro). Motos: $723 al año,
      // solo Todo Sobre Autos (estimado).
      refrendo: { auto: 2299, moto: 723 },
      // Estímulo de 100% a la tenencia sin tope de valor publicado, para quien está al corriente (La Tinta Oaxaca).
      tope: null,
      // Plazo con estímulo para quien no tiene adeudos: 30 de junio de 2026 (Rastreator y Seguro Inteligente; también
      // MexiCenter). Ninguna nota de prensa ni fuente oficial lo da: estimado. Esas mismas páginas dan hasta el
      // 19 de diciembre de 2026 para regularizar adeudos de 2022 a 2025 con el estímulo.
      plazo: "2026-06-30", plazoEstimado: true, regularizarHasta: "2026-12-19",
      // Precio de febrero en adelante, estimado con la UMA de febrero (ver arriba).
      precioDesdeFebreroEstimado: 2384,
      placas: null, extras: [], descuentoEnLinea: null
    },
    chih: {
      slug: "chihuahua", corto: "Chihuahua", cobraTenencia: false,
      // Revalidación vehicular 2026 (tarjeta de circulación, Cruz Roja e impuesto universitario) por modelo, con
      // descuento por pronto pago en febrero, marzo y abril: comunicado de la Secretaría de Hacienda de Chihuahua del
      // 29 ene 2026 (chihuahua.gob.mx), N+ (29 ene 2026), adn40 (19 y 22 abr 2026, los de abril) y Chihuahua Hoy.
      // Desde el 1 de mayo, $2,749 para todos los modelos: comunicado del 29 abr 2026 y La Voz del Desierto (8 may
      // 2026). Uno TV (7 ene 2026) daba $2,649 antes del anuncio: no lo usamos. Motos: no se publica (Todo Sobre Autos).
      refrendo: { auto: 2749, moto: null },
      // Tarifa según el modelo (hasta = último año del rango); monto = desde el 1 de mayo.
      tarifas: {
        auto: [
          { hasta: 1995, monto: 2749, febrero: 1507, marzo: 1558, abril: 1609 },
          { hasta: 2000, monto: 2749, febrero: 1660, marzo: 1762, abril: 1864 },
          { hasta: 2005, monto: 2749, febrero: 1762, marzo: 1864, abril: 1966 },
          { hasta: 2010, monto: 2749, febrero: 1915, marzo: 2017, abril: 2119 },
          { hasta: 2015, monto: 2749, febrero: 2068, marzo: 2170, abril: 2272 },
          { hasta: 2020, monto: 2749, febrero: 2272, marzo: 2374, abril: 2476 },
          { monto: 2749, febrero: 2325, marzo: 2427, abril: 2529 }
        ]
      },
      tope: null, placas: null, extras: [], descuentoEnLinea: null,
      // Último día con descuento: jueves 30 de abril de 2026 (comunicado del 29 abr 2026; adn40, 22 abr 2026).
      plazo: "2026-04-30"
    },
    gro: {
      slug: "guerrero", corto: "Guerrero", cobraTenencia: true,
      // No encontramos el monto 2026 de los derechos de control vehicular con dos fuentes: Uno TV (7 ene 2026) da de
      // $500 a $1,500 según el vehículo, con precios de 2025; sitios de trámites dan $618 o unos $520.
      refrendo: { auto: null, moto: null },
      // Tenencia sin subsidio confirmado (ver TENENCIA_2026.gro): se paga completa, con descuento por pronto pago.
      tope: null, sinSubsidio: true,
      // Descuento sobre la tenencia: 10% en enero, 8% en febrero y 5% en marzo (Gobierno de Guerrero, 9 ene 2026;
      // Quadratín Guerrero; Uno TV, 20 mar 2026: "antes de finalizar marzo"; Rastreator).
      descuentosPorMes: { enero: 10, febrero: 8, marzo: 5 }, descuentoSobre: "tenencia",
      plazo: "2026-03-31",
      placas: null, extras: [], descuentoEnLinea: null
    },
    bc: {
      slug: "baja-california", corto: "Baja California", cobraTenencia: true,
      // Refrendo 2026 de la tarjeta de circulación: $1,167 autos, camionetas y motos (Uno TV, 7 ene 2026; Todo Sobre Autos,
      // con el art. 10, fr. II, de la Ley de Ingresos 2026). Tus Buenas Noticias y Posta (ene 2026) dan $1,120 y $1,121, y
      // adn40 (12 jun 2026) da $1,193.40: no coinciden con nadie más, no los usamos.
      refrendo: { auto: 1167, moto: 1167 },
      // Tenencia solo para vehículos de mayor valor, con tope que no coincide entre fuentes (ver TENENCIA_2026.bc): sin
      // tope en la calculadora; la persona dice si su auto es de alto valor (altoValor).
      tope: null, soloPorValor: true,
      // Plazo según el modelo: 2017 a 2026, 31 de marzo; 2016 y anteriores, 30 de junio (El Imparcial, 18 jun 2026;
      // adn40, 12 jun 2026; Todo Sobre Autos, art. 24 de la Ley que Regula los Servicios de Control Vehicular).
      plazo: "2026-03-31",
      plazosPorModelo: [{ hasta: 2016, plazo: "2026-06-30" }, { plazo: "2026-03-31" }],
      // Descuento por pronto pago: 12% en enero, 8.5% en febrero y 5% en marzo (Uno TV, 6 ene 2026; Tus Buenas Noticias,
      // 6 ene 2026; Todo Sobre Autos, art. 10, fr. II, inciso C, de la Ley de Ingresos).
      descuentosPorMes: { enero: 12, febrero: 8.5, marzo: 5 },
      placas: null, extras: [], descuentoEnLinea: null,
      // Decreto de condonación de adeudos de 2023 y anteriores, hasta el 30 de diciembre de 2026 (Uno TV y Eje Central,
      // 30 jul 2026; adn40, 14 ago 2026).
      regularizarHasta: "2026-12-30"
    },
    tamps: {
      slug: "tamaulipas", corto: "Tamaulipas", cobraTenencia: false,
      // Derechos de control vehicular 2026 (engomado y tarjeta de circulación): 20 UMA = $2,346 (Posta, 8 mar 2026, con la
      // Secretaría de Finanzas; Todo Sobre Autos, art. 73 de la Ley de Hacienda). Uno TV (7 ene 2026) dio $2,266 antes de
      // la UMA de febrero. Motos: solo el programa de placas y derechos por $870 (adn40, 22 abr 2026; Todo Sobre Autos).
      refrendo: { auto: 2346, moto: null },
      tope: null, placas: null, extras: [], descuentoEnLinea: null,
      // Plazo: "primeros seis meses" según Todo Sobre Autos (art. 73); TramitaSeguro dice 31 de marzo. Estimado.
      plazo: "2026-06-30", plazoEstimado: true,
      // 30% de descuento para quien está al corriente: primer trimestre (N+, 5 ene 2026), ampliado al 31 de mayo (adn40,
      // 22 abr 2026; Posta, 19 abr 2026) y del 1 de agosto al 31 de diciembre de 2026 (adn40, 17 ago 2026; Posta, 20 sep
      // 2026; Todo Sobre Autos). $2,346 - 30% = $1,642.20 (Posta: $1,643).
      descuentoCumplido: { porcentaje: 30, hasta: "2026-12-31" }, descuentoPideAlCorriente: true,
      // Regularización de modelos 2017 y anteriores con cuota fija: $3,990 (2011 o anterior) y $5,990 (2012 a 2017),
      // hasta el 31 de diciembre de 2026 (El Mañana, 1 jun 2026; Posta, 21 jun 2026).
      cuotasRegularizacion: [{ hasta: 2011, monto: 3990 }, { hasta: 2017, monto: 5990 }],
      regularizarHasta: "2026-12-31"
    },
    coah: {
      slug: "coahuila", corto: "Coahuila", cobraTenencia: false,
      // Control vehicular 2026: $2,441, 4% más que en 2025 (Vanguardia, 27 dic 2025 y 1 ene 2026; Uno TV, 7 ene 2026, autos
      // y motos; adn40, 19 feb 2026; Todo Sobre Autos, art. 96 de la Ley de Hacienda).
      refrendo: { auto: 2441, moto: 2441 },
      // Se suman en el mismo pago: 22.5% para educación y seguridad pública ($549), deporte ($10) y Cruz Roja ($75): total
      // $3,075 (Vanguardia, 1 ene 2026; Posta, 24 abr 2026). Todo Sobre Autos da $11 de deporte ($3,076) y dice que los
      // $75 de la Cruz Roja son un donativo que suma el portal.
      extras: [{ nombre: "Educación y seguridad pública (22.5%)", monto: 549 }, { nombre: "Deporte", monto: 10 }, { nombre: "Cruz Roja", monto: 75 }],
      tope: null, placas: null, descuentoEnLinea: null,
      // Plazo sin recargos: 31 de marzo de 2026 (adn40, 19 feb 2026; Posta, 24 abr 2026; Todo Sobre Autos, art. 96).
      plazo: "2026-03-31",
      // Campaña de regularización del 13 al 17 de noviembre; los formatos se pagan hasta el 30 de noviembre de 2026
      // (Posta, 13 y 14 nov 2026; Players of Life, 17 nov 2026). Terminó el 30 nov 2026 sin prórroga que encontráramos
      // (revisado el 30 nov 2026).
      regularizarHasta: "2026-11-30"
    },
    hgo: {
      slug: "hidalgo", corto: "Hidalgo", cobraTenencia: true,
      // Refrendo 2026 con el programa Circula Seguro, del 2 de enero al 30 de junio: $1,177 autos y camionetas (sin la
      // verificación del primer semestre), $1,050 con ella, y $821 motos y remolques. Portal Tributario de Hidalgo (abierto
      // el 27 nov 2026), Criterio Hidalgo (8 ene 2026), Tus Buenas Noticias (6 y 19 ene 2026), Uno TV (7 ene 2026) y Todo
      // Sobre Autos; los $1,050, también adn40 (3 mar 2026).
      refrendo: { auto: 1177, moto: 821 },
      precioVerificado: { auto: 1050 },
      // Desde el 1 de julio: $1,220 autos (10.4 UMA) y $852 motos (7.26 UMA), más recargos. Solo Todo Sobre Autos (art. 33 de
      // la Ley Estatal de Derechos): estimado. El portal dice que sus costos valen del 2 de enero al 30 de junio.
      precioTarde: { auto: 1220, moto: 852 }, precioTardeEstimado: true,
      // Exento de la tenencia 2026 quien estaba al corriente y pagó a tiempo (ver TENENCIA_2026.hgo), sin tope de valor.
      tope: null,
      // Sin el beneficio, no causa tenencia la factura de menos de $200,000 sin IVA (Portal Tributario; Todo Sobre Autos).
      exentoHasta: 200000,
      // Plazo del programa: martes 30 de junio de 2026 (Portal Tributario; Tus Buenas Noticias, 19 ene 2026; adn40, 3 mar
      // 2026; Criterio Hidalgo, 1 jul 2026: terminó sin prórroga).
      plazo: "2026-06-30",
      // Con adeudos, además del refrendo y lo que debes, pagas el canje de placas: $1,177 autos y $821 motos (Portal Tributario).
      placasConAdeudo: { auto: 1177, moto: 821 },
      placas: null, extras: [], descuentoEnLinea: null
    },
    sin: {
      slug: "sinaloa", corto: "Sinaloa", cobraTenencia: false,
      // Calcomanía 2026: no encontramos el monto con dos fuentes. Todo Sobre Autos da $2,065 autos y $774 motos (16 y 6 UMA
      // más 10%, art. 48 de la Ley de Hacienda, con la UMA de $117.31): lo usamos como estimado. Uno TV (7 ene 2026) y
      // calcu.mx dan $1,529 y $688 (Uno TV dice que son precios de 2025); TramitaSeguro, unos $789. En 2025 fueron $2,098
      // (Luz Noticias, 21 feb 2025) o $2,180 (Tus Buenas Noticias, 5 feb 2025).
      refrendo: { auto: 2065, moto: 774 }, refrendoEstimado: true,
      // Descuento a modelos 2011 y anteriores: 55% autos y 33% motos, sobre la calcomanía (adn40, 3 y 7 abr 2026; Luz
      // Noticias, 31 mar y 15 abr 2026; Noro, 16 ene 2026; Todo Sobre Autos da 33.33% para motos).
      descuentoPorModelo: { hasta: 2011, auto: 55, moto: 33 },
      // Plazo del 31 de marzo ampliado al miércoles 15 de abril de 2026; desde el 16, multas y recargos (adn40, 3 abr 2026;
      // Luz Noticias, 31 mar y 15 abr 2026; Todo Sobre Autos).
      plazo: "2026-04-15", plazoOriginal: "2026-03-31",
      // "Ponte al Corriente": pago único de $6,000 (calcomanía y canje de placas) para modelos 2018 y anteriores con adeudos
      // de hasta $40,000 (Uno TV, 27 ene 2026; Noro, 16 ene 2026; adn40, 7 abr 2026; Crónica, 27 may 2026, hasta el 29 de mayo).
      cuotaRegularizacion: { monto: 6000, hastaModelo: 2018, adeudoMaximo: 40000 },
      tope: null, placas: null, extras: [], descuentoEnLinea: null
    },
    son: {
      slug: "sonora", corto: "Sonora", cobraTenencia: false,
      // Revalidación 2026: $1,909, 3.8% más que en 2025 (N+, 6 ene 2026, y El Imparcial, 7 ene 2026, con la Subsecretaría de
      // Ingresos). Todo Sobre Autos da $1,914 y Uno TV (7 ene 2026), $2,233: no los usamos. Motos: $928, solo Todo Sobre
      // Autos (estimado).
      refrendo: { auto: 1909, moto: 928 },
      // Precio con descuento que publicaron, en pesos (el porcentaje se aplica a una parte del pago, no a los $1,909):
      // enero en línea 15% = $1,749 y en ventanilla 5% = $1,858 (N+, 6 ene 2026; El Imparcial, 7 ene 2026); febrero en línea
      // 10% = $1,803 y en ventanilla 5% = $1,856 (N+, 2 feb 2026; El Imparcial). Marzo, 5% solo en línea (N+ y El Imparcial):
      // sin monto publicado, estimamos $1,856 como el 5% de febrero. Sin descuento para motos publicado.
      preciosPorMomento: { auto: { eneroLinea: 1749, eneroVentanilla: 1858, febreroLinea: 1803, febreroVentanilla: 1856, marzoLinea: 1856 } },
      // Plazo: del 1 de enero al 31 de marzo de 2026 (El Imparcial, 7 ene 2026; Uno TV, 6 ene 2026; Todo Sobre Autos, art. 312).
      plazo: "2026-03-31",
      // Estímulo: 100% de recargos, multas y derechos de 2021 y anteriores; solo pagas los últimos cinco años, hasta el 31 de
      // diciembre de 2026, con licencia de Sonora vigente (El Imparcial, 16 abr 2026; El Congresista, 20 may 2026).
      maxAtrasados: 5, regularizarHasta: "2026-12-31",
      tope: null, placas: null, extras: [], descuentoEnLinea: null
    },
    slp: {
      slug: "san-luis-potosi", corto: "San Luis Potosí", cobraTenencia: false,
      // Control vehicular 2026: $1,400, solo el canje anual; en 2025 fueron $2,240 y en 2026 no se cobró la tarjeta de circulación
      // (vigencia de tres años). Secretaría de Finanzas de SLP (comunicado del 3 ene 2026, abierto el 30 nov 2026), El Congresista
      // (3 ene 2026), adn40 (24 abr 2026), Rastreator (6 abr 2026) y tenenciavehicular.com.mx. Motos: $1,400 para las de más de
      // $30,000, solo Rastreator (estimado). Adultos de 60 años o más, $840: solo Rastreator (no lo usamos en la calculadora).
      refrendo: { auto: 1400, moto: 1400 }, motoEstimada: true,
      // Plazo: primer trimestre, hasta el 31 de marzo de 2026 (Rastreator; tenenciavehicular.com.mx; adn40, 24 abr 2026, da
      // recargos desde abril). "Ponte al Corriente 2026" terminó el 31 de marzo (adn40; tenenciavehicular.com.mx).
      plazo: "2026-03-31",
      // Campañas de 100% de descuento en multas y recargos (el adeudo se paga completo): del 7 al 31 de agosto (El Congresista,
      // 10 ago 2026) y del 13 al 20 de noviembre de 2026 (Secretaría de Finanzas, 13 nov 2026). Las dos terminaron.
      tope: null, placas: null, extras: [], descuentoEnLinea: null
    },
    tab: {
      slug: "tabasco", corto: "Tabasco", cobraTenencia: false,
      // Canje de placas 2026 (placas, tarjeta de circulación y engomado; sustituye al refrendo): en enero, con la UMA de 2025,
      // $1,697 autos y $566 motos (Diario de Tabasco, 6 y 28 ene 2026; Diario Avance, 28 ene 2026; Tus Buenas Noticias, 6 ene
      // 2026; TV Azteca); desde el 1 de febrero, con la UMA de 2026, $1,760 autos (Diario de Tabasco y Diario Avance, 28 ene
      // 2026; Todo Sobre Autos: 15 UMA). Motos desde febrero: $587 (5 UMA), solo Todo Sobre Autos (estimado).
      refrendo: { auto: 1760, moto: 587 }, motoEstimada: true, canje: true,
      preciosPorMomento: { auto: { enero: 1697 }, moto: { enero: 566 } },
      // Plazo del canje: del 5 de enero al jueves 30 de abril de 2026; después, recargos y actualización (TV Azteca; Todo Sobre
      // Autos; tenenciavehicular.com.mx).
      plazo: "2026-04-30",
      // Incentivos "Ponte al Día Choco" (100% de multas, recargos y actualizaciones de 2025 y antes): hasta el 31 de octubre de
      // 2026 (Gobierno de Tabasco, comunicado visto en el buscador; tenenciavehicular.com.mx con El Sol del Sureste, 9 oct 2026).
      regularizarHasta: "2026-10-31",
      tope: null, placas: null, extras: [], descuentoEnLinea: null
    },
    yuc: {
      slug: "yucatan", corto: "Yucatán", cobraTenencia: false,
      // Sin refrendo anual en 2026 (ver TENENCIA_2026.yuc): el pago anual es $0.
      refrendo: { auto: 0, moto: 0 }, sinRefrendoAnual: true,
      // Reemplacamiento (placas, tarjeta y calcomanía) para quien no cambió sus placas: $3,027 autos particulares y $915 motos
      // con la UMA de 2026 (Todo Sobre Autos, 2 oct 2026; Yucatán a la Mano, 26 may 2026). El Heraldo de México Yucatán (8 ene
      // 2026) da $2,919 y $883, que son los mismos montos con la UMA de 2025 (3027 × 113.14 / 117.31 = 2,919); el decreto
      // 146/2025, art. 6, calcula con la UMA de 2025 una parte de lo de 2026 a quien sacó cita a más tardar el 31 dic 2025.
      reemplacamiento: { auto: 3027, moto: 915 }, reemplacamientoUma2025: { auto: 2919, moto: 883 },
      // Plazo del reemplacamiento ampliado al martes 30 de junio de 2026 por el decreto 146/2025 (adn40, 16 abr 2026; Yucatán a
      // la Mano, 26 may 2026). Los beneficios del decreto 146/2025 valen hasta el 31 de diciembre de 2026 (decreto en aafy.yucatan.gob.mx).
      plazo: "2026-06-30", regularizarHasta: "2026-12-31",
      tope: null, placas: null, extras: [], descuentoEnLinea: null
    },
    qro: {
      slug: "queretaro", corto: "Querétaro", cobraTenencia: true,
      // Refrendo (control vehicular) 2026: $1,056 = 9 UMA (Posta, 10 mar 2026; adn40, 20 mar 2026; Rotativo, 7 abr 2026, con la
      // Secretaría de Finanzas; Todo Sobre Autos, art. 157, fr. I, de la Ley de Hacienda). Motos: $1,056, solo Todo Sobre Autos
      // (estimado). INAPAM, jubilados, pensionados y personas con discapacidad pagan la mitad, $528 (Rotativo; Todo Sobre Autos,
      // art. 164): no lo usamos en la calculadora.
      refrendo: { auto: 1056, moto: 1056 }, motoEstimada: true,
      // Apoyo Tenencia 2026 (ver TENENCIA_2026.qro): tope de $800,000 de valor depreciado SIN IVA, para autos y motos (términos y
      // condiciones de la Secretaría de Finanzas; Posta; adn40; Rotativo). Arriba del tope se paga la diferencia.
      tope: { auto: 800000, moto: 800000 }, topeSinIva: true, subsidioHasta: 99,
      // Plazo: de enero a marzo, 31 de marzo de 2026 (términos y condiciones; Posta; adn40; Todo Sobre Autos). Desde el 1 de abril,
      // tenencia completa con recargos (Rotativo).
      plazo: "2026-03-31",
      // Seguro de responsabilidad civil gratis para vehículos de hasta $150,000 de valor depreciado que pagaron a tiempo, vigente
      // hasta el 31 de diciembre de 2026 (Rotativo; Todo Sobre Autos).
      seguroGratisHasta: 150000,
      placas: null, extras: [], descuentoEnLinea: null
    },
    mor: {
      slug: "morelos", corto: "Morelos", cobraTenencia: true,
      // Refrendo anual 2026 (tarjeta de circulación y holograma): 7.5 UMA = $880 autos y 4 UMA = $469 motos (adn40, 26 abr 2026:
      // $879.82 y $469.24; Todo Sobre Autos, art. 84, fr. II, inciso A, de la Ley General de Hacienda; tenenciavehicular.com.mx con
      // TV Azteca y El Heraldo de México). calcu.mx da $434 para motos: no lo usamos.
      refrendo: { auto: 880, moto: 469 },
      // Exento de la tenencia quien paga el refrendo a tiempo (ver TENENCIA_2026.mor), sin tope de valor confirmado.
      tope: null,
      // Plazo: del 1 de enero al domingo 31 de mayo de 2026 (adn40; Diario de Morelos, 8 abr 2026; Todo Sobre Autos, art. 84 BIS).
      plazo: "2026-05-31",
      placas: null, extras: [], descuentoEnLinea: null
    },
    qroo: {
      slug: "quintana-roo", corto: "Quintana Roo", cobraTenencia: true,
      // Canje de placas 2026 (sustituye al refrendo), con la tarjeta de circulación de $141: en enero, con la UMA de 2025, $1,527 +
      // $141 = $1,668 autos y camionetas y $509 + $141 = $650 motos (Sol Quintana Roo, 6 dic 2025, con el SATQ; Heraldo de México
      // Quintana Roo, 10 dic 2025 y 11 ene 2026; adn40, 16 feb 2026, $1,527 y $509 más $141). Desde febrero suben con la UMA de 2026:
      // $1,729 autos y $674 motos, estimado (1,668 × 117.31 / 113.14 = 1,729.48; 650 × 117.31 / 113.14 = 673.96). El Heraldo de
      // México Quintana Roo (11 ene 2026) calculó unos $1,730 y de $650 a $674.
      refrendo: { auto: 1729, moto: 674 }, refrendoEstimado: true, canje: true,
      preciosPorMomento: { auto: { enero: 1668 }, moto: { enero: 650 } },
      // Subsidio de 100% a la tenencia con el canje de enero a marzo, sin adeudos (ver TENENCIA_2026.qroo), sin tope de valor.
      tope: null,
      // Plazo: martes 31 de marzo de 2026 (adn40, 16 feb 2026; El Zenit, 16 ene 2026; Diario de Yucatán, 26 mar 2026). Desde el 1 de
      // abril, tenencia completa con recargos.
      plazo: "2026-03-31",
      placas: null, extras: [], descuentoEnLinea: null
    },
    dgo: {
      slug: "durango", corto: "Durango", cobraTenencia: true,
      // Refrendo 2026: 16 UMA más 40% (22.4 UMA) por el derecho, más 1 UMA de Cruz Roja y Protección Civil: $2,745 autos; motos, 6 UMA
      // más 40% más 1 UMA: $1,103 (Todo Sobre Autos, arts. 130 A, fr. II, y 147 de la Ley de Hacienda). Los $2,745 también: Posta (1 feb y
      // 3 may 2026). Uno TV (7 ene 2026) da $2,534 y $950 sin la Cruz Roja y con la UMA de 2025 (22.4 y 8.4 UMA × $113.14): cuadra.
      // Motos $1,103: solo Todo Sobre Autos, aunque cuadra con los $816 de enero (El Siglo de Durango; calcu.mx): estimado.
      refrendo: { auto: 2745, moto: 1103 }, motoEstimada: true,
      // Subsidio por pronto pago sobre el derecho, no sobre la Cruz Roja (Ley de Ingresos 2026, art. 9, apartado B, fr. I): 26% hasta el
      // 31 ene, 15% en febrero, 10% en marzo y 5% en abril. Precios: enero $1,989 con la UMA de 2025 (El Siglo de Durango, 1 ene 2026;
      // Posta, 1 ene 2026; Meganoticias, 5 ene 2026; calcu.mx; Posta, 3 dic 2025, daba $1,980); febrero $2,351 (Posta, 1 feb 2026; Todo
      // Sobre Autos, $2,350.80); marzo $2,482 (Todo Sobre Autos, $2,482.20; Posta, 3 mar 2026, da $2,485); abril $2,614 (Todo Sobre
      // Autos, $2,613.60; estimado, una sola fuente). Motos: enero $816 (El Siglo de Durango; calcu.mx); febrero a abril, estimados con
      // la misma regla (8.4 UMA de 2026 con el descuento del mes, más 1 UMA).
      preciosPorMomento: { auto: { enero: 1989, febrero: 2351, marzo: 2482, abril: 2614 }, moto: { enero: 816, febrero: 955, marzo: 1004, abril: 1053 } },
      // Subsidio de 100% a la tenencia para quien está al corriente (ver TENENCIA_2026.dgo), sin tope de valor. Lo pierde quien debe
      // tenencia o derechos de años anteriores; no encontramos que se pierda por pagar el refrendo después de abril (subsidioSinPlazo).
      tope: null, subsidioSinPlazo: true,
      // Último día con descuento: jueves 30 de abril de 2026 (Ley de Ingresos 2026, art. 9). La Ley de Hacienda (art. 48) pide pagar la
      // tenencia en los primeros tres meses; desde mayo el refrendo cuesta $2,745 (Posta, 3 may 2026).
      plazo: "2026-04-30",
      placas: null, extras: [], descuentoEnLinea: null
    },
    zac: {
      slug: "zacatecas", corto: "Zacatecas", cobraTenencia: false,
      // Control vehicular 2026 por modelo, sin estímulo (Uno TV, 7 ene 2026; las mismas cifras en tenenciavehicular.com.mx y calcu.mx, y
      // Meganoticias, 18 feb 2025, daba $3,375 y $1,698 en 2025): autos 2021 a 2025, de $2,909 a $3,375; 2016 a 2020, $2,535; 2015 y
      // anteriores, $1,698; motos 2016 a 2025, $946, y 2015 y anteriores, $837. Todo Sobre Autos (2026) da otras: $3,361 (2024 o más
      // nuevos), $3,231 (2022 y 2023), $2,895 (2017 a 2021) y motos $1,396. No coinciden: todo el cálculo de Zacatecas es estimado.
      // Del rango de 2021 a 2025 usamos $2,909 para 2021 y $3,375 para 2022 en adelante (estimado).
      refrendo: { auto: 3375, moto: 946 }, refrendoEstimado: true,
      // Estímulo sobre el control vehicular, según el modelo (Secretaría de Finanzas de Zacatecas, comunicado de febrero de 2026; Imagen
      // Zacatecas, 1 ene 2026; Líder Zacatecas, 31 ene 2026): enero, ampliado al 15 de febrero: 5% (2023 a 2025), 15% (2022), 22% (2017
      // a 2021), hasta 45% más 10% adicional (2016 y anteriores) y 70% motos; del 16 al 28 de febrero: 5% (2023), 15% (2022), 20%
      // (2017 a 2021), hasta 40% más 10% (2016 y anteriores) y 70% motos. Usamos el 45% y el 40% sin el 10% adicional (no sabemos a
      // quién le toca) y el 5% también para 2024 y más nuevos. Hubo estímulo en marzo, pero no encontramos los porcentajes.
      // Precio con el estímulo de cada mes, en pesos redondeados (enero = hasta el 15 de febrero).
      tarifas: {
        auto: [
          { hasta: 2015, monto: 1698, enero: 934, febrero: 1019 },
          { hasta: 2016, monto: 2535, enero: 1394, febrero: 1521 },
          { hasta: 2020, monto: 2535, enero: 1977, febrero: 2028 },
          { hasta: 2021, monto: 2909, enero: 2269, febrero: 2327 },
          { hasta: 2022, monto: 3375, enero: 2869, febrero: 2869 },
          { monto: 3375, enero: 3206, febrero: 3206 }
        ],
        moto: [
          { hasta: 2015, monto: 837, enero: 251, febrero: 251 },
          { monto: 946, enero: 284, febrero: 284 }
        ]
      },
      // Se paga en los primeros tres meses; después, recargos de 2.07% al mes (Todo Sobre Autos, Ley de Ingresos 2026, art. 11; una
      // sola fuente) y actualización. tenenciavehicular.com.mx también da el 31 de marzo.
      plazo: "2026-03-31",
      tope: null, placas: null, extras: [], descuentoEnLinea: null
    },
    ags: {
      slug: "aguascalientes", corto: "Aguascalientes", cobraTenencia: false,
      // Control vehicular 2026: $960 (Metropolitano Aguascalientes, 14 nov 2025, con la iniciativa de Ley de Ingresos; Tus Buenas Noticias,
      // 6 ene 2026; La Pluma Centro Norte, 13 ene 2026, con el secretario de Finanzas; Rastreator, 23 mar 2026; Uno TV, 7 ene 2026; Todo
      // Sobre Autos). Motos: 50% de estímulo de enero a marzo, $480 (Metropolitano; Rastreator; Todo Sobre Autos; Tus Buenas Noticias).
      refrendo: { auto: 960, moto: 480 },
      // 10% de descuento de enero a marzo: $864 (las mismas fuentes). 2% más con tarjeta de débito en el portal, la app Aguascalientes
      // Digital o el chat del 070: $845 según Metropolitano (12% de $960) y $847 según Rastreator (2% sobre $864): estimado, usamos $845.
      preciosPorMomento: { auto: { aTiempo: 864, enLinea: 845 }, moto: {} }, precioEnLineaEstimado: true,
      // Se paga de enero a marzo (Ley de Ingresos 2026, art. 43, citado en el portal de pago de la SEFI, abierto el 4 dic 2026; La Pluma;
      // Todo Sobre Autos). Después, multa de 80% a 90% del derecho según Todo Sobre Autos (una sola fuente).
      plazo: "2026-03-31",
      tope: null, placas: null, extras: [], descuentoEnLinea: null
    },
    nay: {
      slug: "nayarit", corto: "Nayarit", cobraTenencia: false,
      // Reemplacamiento 2026 (canje total de placas; incluye placas, tarjeta de circulación, engomado y verificación; sustituye al
      // refrendo). Con 15% de descuento: $2,408 autos y $1,571 motos y remolques (adn40, 6 abr y 24 jun 2026; Meganoticias, 14 oct 2026,
      // autos; Todo Sobre Autos; tenenciavehicular.com.mx). Sin descuento: $2,830 autos y $1,845 motos según Todo Sobre Autos; Uno TV (14
      // ene 2026) y adn40 (24 jun 2026) dicen "alrededor de $2,800"; Meganoticias (14 oct 2026) da $2,959 para autos. No coinciden:
      // precio sin descuento estimado; motos sin descuento, una sola fuente.
      refrendo: { auto: 2830, moto: 1845 }, refrendoEstimado: true, canje: true,
      preciosPorMomento: { auto: { aTiempo: 2408 }, moto: { aTiempo: 1571 } },
      // Descuento de 15% del 1 de enero al 31 de marzo (Diario de Nayarit, 9 ene 2026; Uno TV), ampliado al 30 de junio (adn40, 6 abr
      // 2026; Tribuna de la Bahía; Periódico Avance) y después al jueves 31 de diciembre de 2026, con 100% de recargos y 50% de la multa
      // del canje de 2022 (Tribuna de la Bahía, 24 nov 2026, con la Secretaría de Administración y Finanzas; Meganoticias, 14 oct 2026;
      // El Heraldo de México, 25 nov 2026). Desde enero de 2027, multas (Meganoticias habla de $2,346: una sola fuente).
      plazo: "2026-12-31",
      tope: null, placas: null, extras: [], descuentoEnLinea: null
    },
    tlax: {
      slug: "tlaxcala", corto: "Tlaxcala", cobraTenencia: true,
      // Refrendo 2026: 4 UMA autos y 1 UMA motos (Código Financiero, art. 153, según Todo Sobre Autos). En enero, con la UMA de 2025:
      // $452 autos (agencia de noticias del Gobierno de Tlaxcala, 8 ene 2026: "se mantiene en 452 pesos"; adn40, 26 feb 2026; Escenario
      // Tlaxcala, 12 ene 2026: $452.56; tenenciavehicular.com.mx) y $113 motos (Escenario Tlaxcala: $113.14; calcu.mx). Desde febrero,
      // con la UMA de 2026: $469 y $117 (Todo Sobre Autos; Rastreator, $469.24 y $113.10).
      refrendo: { auto: 469, moto: 117 },
      preciosPorMomento: { auto: { enero: 452 }, moto: { enero: 113 } },
      // Tenencia con tasa de 0% hasta $550,000 de valor total (Ley de Ingresos 2026, art. 27; sin IVA según Todo Sobre Autos). Arriba, se
      // paga sobre la diferencia; el monto lo da el portal. Solo cuenta el valor (la ley no pide pagar a tiempo para la tasa de 0%).
      tope: { auto: 550000, moto: 550000 }, topeSinIva: true, soloPorValor: true,
      // Plazo disputado: los tres primeros meses, martes 31 de marzo de 2026 (Todo Sobre Autos; Rastreator), o el 31 de mayo (Escenario
      // Tlaxcala; tenenciavehicular.com.mx; calcu.mx). Usamos el 31 de marzo (estimado). Adeudos: hasta el 30 de abril se podían pagar solo
      // los dos últimos años, sin multas ni recargos (Ley de Ingresos 2026, arts. 26 y 33). Después, sanción de 6 UMA por año en autos y
      // 2 UMA en motos según Todo Sobre Autos (una sola fuente).
      plazo: "2026-03-31", plazoEstimado: true,
      placas: null, extras: [], descuentoEnLinea: null
    },
    camp: {
      slug: "campeche", corto: "Campeche", cobraTenencia: false,
      // Canje de placas 2026 (sustituye al refrendo; placas y tarjeta de circulación): 13.5 UMA autos y 4.5 UMA motos. En enero, con la
      // UMA de 2025: $1,530 y $510 (Por Esto, 5 ene 2026, con la SEAFI; Todo Sobre Autos). Desde el 1 de febrero, con la UMA de 2026:
      // $1,584 y $528 (Todo Sobre Autos; tenenciavehicular.com.mx, $1,583.63 y $527.84; Por Esto, 1 may 2026: "de $1,500 a $1,600").
      refrendo: { auto: 1584, moto: 528 }, canje: true,
      preciosPorMomento: { auto: { enero: 1530 }, moto: { enero: 510 } },
      // Plazo: martes 31 de marzo de 2026 (Todo Sobre Autos; tenenciavehicular.com.mx; Por Esto, 1 may 2026; La Jornada Maya, 18 abr
      // 2026). Prórroga solo de las multas de tránsito: al 15 de abril y luego al 30 de abril (La Denuncia, 16 abr 2026, con la
      // Secretaría de Protección y Seguridad Ciudadana; La Jornada Maya, 18 abr 2026); los recargos sí corren desde abril. Multa por
      // circular sin placas vigentes: 10 a 40 UMA, de $1,173 a $4,692 (Todo Sobre Autos; Por Esto, 1 may 2026: unos $1,173).
      plazo: "2026-03-31", sinMultaHasta: "2026-04-30",
      tope: null, placas: null, extras: [], descuentoEnLinea: null
    },
    bcs: {
      slug: "baja-california-sur", corto: "BCS", cobraTenencia: false,
      // Revalidación (revista) vehicular: Ley de Derechos y Productos, art. 27, fr. I, numeral 8 (base de $375 autos, $469 camiones y
      // camionetas, $282 motos), que se actualiza cada 1 de enero con el INPC (art. 1). Tarifas de derechos estatales 2025 de la
      // Secretaría de Finanzas y Administración (factor 1.0454): $581 autos, $724 camiones, camionetas y pick-up, y $436 motos. No
      // encontramos la tarifa oficial de 2026: la estimamos con la inflación de noviembre de 2025 (3.8%): $603, $752 y $453 (estimado).
      // La prensa no coincide: Uno TV (7 ene 2026) da $556, $693 y $417 (las cifras de 2024: $581 / 1.0454 = $556) y Posta (7 y 8 ene
      // 2026) da $695, $832 y $555.90.
      refrendo: { auto: 603, moto: 453, camioneta: 752 }, refrendoEstimado: true,
      refrendo2025: { auto: 581, moto: 436, camioneta: 724 },
      // Se paga en los primeros cuatro meses del año (art. 27 de la Ley de Derechos y Productos; las tarifas 2025; Ecoportal, "de enero
      // hasta abril"): jueves 30 de abril de 2026. Tramitaseguro (nov 2025) habla de 10%, 5% y 5% de descuento de enero a marzo y 50% a
      // jubilados y adultos mayores con INAPAM: una sola fuente, no lo sumamos al cálculo.
      plazo: "2026-04-30",
      tope: null, placas: null, extras: [], descuentoEnLinea: null
    },
    col: {
      slug: "colima", corto: "Colima", cobraTenencia: true,
      // Calcomanía fiscal vehicular (holograma, el refrendo de Colima): 12 UMA, igual para autos y motos (Ley de Hacienda, art. 53, fr.
      // IV). Desde febrero, con la UMA de 2026: $1,408 (Todo Sobre Autos, $1,407.72; Ahorra Seguros, 23 jun 2026, $1,407.72). En enero,
      // con la UMA de 2025: $1,358 (Uno TV, 7 ene 2026, "1 mil 358"; Todo Sobre Autos, $1,357.68).
      refrendo: { auto: 1408, moto: 1408 },
      preciosPorMomento: { auto: { enero: 1358 }, moto: { enero: 1358 } },
      // Subsidio de 100% a la tenencia sin tope de valor para quien no tiene adeudos y paga en los primeros tres meses (Todo Sobre Autos,
      // Ley de Ingresos 2026, art. 11, fr. II; Ahorra Seguros). Kavak da un tope de $300,000 que no coincide: no lo usamos.
      // Plazo: martes 31 de marzo de 2026 (Ley de Hacienda, art. 53, fr. IV, según Todo Sobre Autos; Ahorra Seguros: "de enero a marzo").
      // 50% de la calcomanía ($704) a jubilados, pensionados, personas con discapacidad y adultas mayores en un vehículo particular
      // (Todo Sobre Autos, arts. 53 y 55 B; la Ley de Ingresos 2026, publicada el 18 dic 2025, trae el renglón de ese descuento).
      plazo: "2026-03-31",
      tope: null, placas: null, extras: [], descuentoEnLinea: null
    }
  };
  // Meses en los que una tarifa por modelo puede traer su propio precio de pronto pago (Nuevo León, Chihuahua).
  const MESES_PRONTO_PAGO = ["enero", "febrero", "marzo", "abril"];
  const TIPOS_VEHICULO = ["auto", "moto"];
  const MAX_VALOR = 1e8, MAX_ATRASO = 20;

  // "Estado de México" -> "estado-de-mexico". Sirve para la dirección de la página de cada estado.
  function slugEstado(nombre) {
    return String(nombre).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }

  // Los 32 estados para la lista de auto/tenencia/, en orden alfabético, con su dirección y si ya tiene página.
  function estadosTenencia() {
    return estadosOrdenados().map(e => {
      const p = PAGINAS_TENENCIA[e.clave];
      return { clave: e.clave, nombre: e.nombre, slug: p ? p.slug : slugEstado(e.nombre), lista: !!p };
    });
  }

  // Datos de la página de un estado (con su nombre), o null si todavía no tiene página.
  function paginaTenencia(clave) {
    const p = PAGINAS_TENENCIA[clave];
    const e = ESTADOS.find(x => x.clave === clave);
    if (!p || !e) return null;
    return Object.assign({ clave, nombre: e.nombre, nombreFrase: conArticulo(e), url: e.url }, p);
  }

  // Cuánto pagas en 2026 por tu auto o moto en un estado con página.
  // momento: "aTiempo" (antes del plazo), "tarde" (después del plazo) o "descuento" (en línea en enero o febrero,
  // solo donde hay descuento por pronto pago). valor: valor del vehículo con IVA (el de la factura).
  // alCorriente: sin adeudos de años anteriores. anioPlacas: año en que te dieron las placas (solo Edomex).
  // aniosAtrasados: refrendos de años anteriores que no pagaste (se estiman al costo de 2026, sin recargos).
  // verificado: ya hiciste la verificación vehicular (solo cuenta donde el subsidio la pide, como Veracruz).
  // En Veracruz, Chiapas y Michoacán, momento también puede ser "enero", "febrero" o "marzo" (descuento por mes de
  // pago). modelo: año del modelo del vehículo (solo donde el refrendo depende de él, como Nuevo León; sin modelo
  // se usa la tarifa de los más nuevos). tipo también puede ser "electrico" donde el estado tiene tarifa propia.
  // En Chihuahua, momento puede ser "febrero", "marzo" o "abril" (precio por modelo de cada mes); "tarde" es desde mayo.
  // montoTenencia: la tenencia que te da el portal, solo donde se paga completa con descuento por pronto pago
  // (Guerrero); ahí el descuento del mes se aplica a la tenencia y no al refrendo.
  // En Baja California el plazo depende del modelo (plazosPorModelo) y momento puede ser "abrilJunio": a tiempo solo para
  // los modelos con plazo al 30 de junio. altoValor: la persona dice que su auto es de los que pagan tenencia (solo donde
  // hay tenencia por valor sin un tope confirmado, como Baja California).
  // En Tamaulipas (descuentoCumplido) el descuento se da a quien está al corriente, salvo con momento "tarde".
  // En Hidalgo el refrendo baja con la verificación hecha (precioVerificado) y sube después del plazo (precioTarde); sin el
  // beneficio, valor es el de la factura SIN IVA y no hay tenencia hasta exentoHasta; con adeudos se suma el canje de placas.
  // En Sinaloa (descuentoPorModelo) el descuento depende del modelo. En Sonora (preciosPorMomento) momento puede ser
  // "eneroLinea", "eneroVentanilla", "febreroLinea", "febreroVentanilla" o "marzoLinea", y los atrasados se cuentan hasta
  // maxAtrasados. En Tabasco (canje de placas) momento puede ser "enero" (precio con la UMA de 2025).
  // En Yucatán no hay refrendo anual (sinRefrendoAnual): reemplacar dice si te falta cambiar tus placas: "si" (precio con la
  // UMA de 2026) o "uma2025" (precio con la UMA de 2025); cualquier otro valor, ya las cambiaste. No hay atrasados que sumar.
  // En Durango (preciosPorMomento) momento puede ser "enero", "febrero", "marzo" o "abril"; el subsidio a la tenencia solo se pierde
  // por adeudos (subsidioSinPlazo). En Zacatecas (tarifas por modelo) momento puede ser "enero" (hasta el 15 de febrero) o "febrero".
  // En Aguascalientes momento puede ser "aTiempo" (de enero a marzo, en ventanilla) o "enLinea" (con tarjeta de débito).
  // En Nayarit "aTiempo" es con el 15% de descuento (hasta el 31 de diciembre de 2026). En Tlaxcala y Campeche momento puede ser
  // "enero" (precio con la UMA de 2025); en Tlaxcala la tenencia solo depende del valor (tasa de 0% hasta el tope).
  // En Baja California Sur tipo también puede ser "camioneta" (camiones, camionetas y pick-up). En Colima momento puede ser "enero".
  function pagoTenencia2026(clave, { tipo = "auto", valor, alCorriente = true, momento = "aTiempo", anioPlacas, aniosAtrasados = 0, verificado = true, modelo, montoTenencia, altoValor = false, reemplacar } = {}) {
    const p = paginaTenencia(clave);
    if (!p) return null;
    const t = TIPOS_VEHICULO.includes(tipo) || (typeof tipo === "string" && Object.prototype.hasOwnProperty.call(p.refrendo, tipo)) ? tipo : "auto";
    let refrendo = p.refrendo[t];
    const m = modelo === undefined || modelo === null || modelo === "" ? NaN : Math.floor(+modelo);
    // La primera entrada cuyo rango incluye el modelo; sin modelo válido, la última (la de los más nuevos).
    const porModelo = lista => Number.isFinite(m) ? lista.find(x => x.hasta === undefined || m <= x.hasta) : lista[lista.length - 1];
    // Tarifa por modelo (Nuevo León, Chihuahua).
    let tarifa = null;
    if (p.tarifas && p.tarifas[t]) {
      tarifa = porModelo(p.tarifas[t]);
      refrendo = tarifa.monto;
    }
    // Plazo por modelo (Baja California); sin modelo, el de los más nuevos.
    const plazo = p.plazosPorModelo ? porModelo(p.plazosPorModelo).plazo : p.plazo;
    const tarde = momento === "tarde" || (momento === "abrilJunio" && plazo < "2026-04-01");
    // Precio después del plazo (Hidalgo) o con la verificación hecha a tiempo.
    if (tarde && p.precioTarde && p.precioTarde[t] !== undefined) refrendo = p.precioTarde[t];
    else if (!tarde && verificado && p.precioVerificado && p.precioVerificado[t] !== undefined) refrendo = p.precioVerificado[t];
    const sinRefrendo = refrendo === null || refrendo === undefined;
    const v = acotar(valor, MAX_VALOR);
    const at = acotar(aniosAtrasados, MAX_ATRASO);
    const atrasados = p.sinRefrendoAnual ? 0 : Math.floor(at.valor);
    let pctDescuento = 0;
    if (p.descuentosPorMes && p.descuentosPorMes[momento] !== undefined) pctDescuento = p.descuentosPorMes[momento];
    else if (p.descuentoEnLinea && momento === "descuento") pctDescuento = p.descuentoEnLinea.porcentaje;
    else if (p.descuentoCumplido && !tarde) pctDescuento = p.descuentoCumplido.porcentaje;
    else if (p.descuentoPorModelo && !tarde && Number.isFinite(m) && m <= p.descuentoPorModelo.hasta) pctDescuento = p.descuentoPorModelo[t] || 0;
    // Donde el descuento pide estar al corriente (Chiapas), con adeudos no hay descuento.
    const sinDescuentoPorAdeudo = !!(p.descuentoPideAlCorriente && pctDescuento && (!alCorriente || atrasados > 0));
    if (sinDescuentoPorAdeudo) pctDescuento = 0;

    const extras = p.extras.reduce((s, x) => s + x.monto, 0);
    const sobreTenencia = p.descuentoSobre === "tenencia";
    let descuento = pctDescuento && !sinRefrendo && !sobreTenencia ? Calc.redondear(refrendo * pctDescuento / 100) : 0;
    // Con tarifa por modelo, el precio de pronto pago de cada mes viene en pesos (no es un porcentaje parejo).
    if (tarifa && MESES_PRONTO_PAGO.includes(momento) && tarifa[momento] !== undefined) descuento = Calc.redondear(tarifa.monto - tarifa[momento]);
    // Precio publicado por mes y forma de pago (Sonora).
    const precios = p.preciosPorMomento && p.preciosPorMomento[t];
    if (precios && !sinRefrendo && Object.prototype.hasOwnProperty.call(precios, momento)) descuento = Calc.redondear(refrendo - precios[momento]);

    // Subsidio a la tenencia: "noAplica" (el estado no cobra tenencia), "completo" (100%), "mitad" (50%),
    // "no" (lo pierdes) o "faltaValor" (falta escribir el valor). motivos: por qué no te toca completo.
    let subsidio = "noAplica", exentoPorValor = false;
    const motivos = [];
    // Sin tope (Veracruz, Puebla) no hace falta el valor. Con soloPorValor (Guanajuato) solo cuenta el valor.
    const tope = p.tope && p.tope[t] !== null && p.tope[t] !== undefined ? p.tope[t] : null;
    if (p.cobraTenencia && p.sinSubsidio) subsidio = "sinSubsidio";
    else if (p.cobraTenencia && p.soloPorValor && tope === null) {
      // Tenencia por valor sin tope confirmado (Baja California): la persona dice si su auto es de alto valor.
      if (altoValor) motivos.push("valor");
      subsidio = altoValor ? "no" : "completo";
    } else if (p.cobraTenencia) {
      if (tope !== null && v.valor === 0) subsidio = "faltaValor";
      else {
        if (tope !== null && v.valor > tope) motivos.push("valor");
        if (!p.soloPorValor) {
          if (!alCorriente || atrasados > 0) motivos.push("adeudos");
          if (p.pideVerificacion && !verificado) motivos.push("verificacion");
          if (tarde && !p.subsidioSinPlazo) motivos.push("plazo");
        }
        let pct = 100;
        if (p.placas && anioPlacas !== undefined && anioPlacas !== "") {
          const a = +anioPlacas;
          if (a < p.placas.mitad) { motivos.push("placas"); pct = 0; }
          else if (a < p.placas.completo) pct = 50;
        }
        subsidio = motivos.length ? "no" : pct === 50 ? "mitad" : "completo";
        // Sin el beneficio, la tenencia solo se causa arriba de un valor (Hidalgo, factura sin IVA).
        if (subsidio === "no" && p.exentoHasta) {
          if (v.valor === 0) subsidio = "faltaValor";
          else if (v.valor <= p.exentoHasta) { subsidio = "completo"; exentoPorValor = true; }
        }
      }
    }
    // Si no tienes el subsidio completo, además pagas la tenencia (o la mitad): el monto lo da el portal del estado.
    // "sinSubsidio" (Guerrero): la tenencia se paga completa, con el descuento del mes si lo hay.
    const pagasTenencia = subsidio === "no" || subsidio === "mitad" || subsidio === "sinSubsidio";
    const refrendoNeto = sinRefrendo ? 0 : refrendo - descuento;
    const aniosACobrar = p.maxAtrasados ? Math.min(atrasados, p.maxAtrasados) : atrasados;
    const adeudoEstimado = sinRefrendo ? 0 : aniosACobrar * (refrendo + extras);
    // Canje de placas para quien debe años anteriores (Hidalgo).
    const canjePlacas = p.placasConAdeudo && p.placasConAdeudo[t] !== undefined && (!alCorriente || atrasados > 0) ? p.placasConAdeudo[t] : 0;
    const mt = acotar(montoTenencia, MAX_VALOR);
    const tenencia = subsidio === "sinSubsidio" ? mt.valor : 0;
    const descuentoTenencia = sobreTenencia && pctDescuento ? Calc.redondear(tenencia * pctDescuento / 100) : 0;
    const tenenciaNeta = tenencia - descuentoTenencia;
    // Reemplacamiento pendiente (Yucatán).
    const tablaReemplazo = p.reemplacamiento && (reemplacar === "si" ? p.reemplacamiento : reemplacar === "uma2025" ? p.reemplacamientoUma2025 : null);
    const reemplacamiento = tablaReemplazo && tablaReemplazo[t] !== undefined ? tablaReemplazo[t] : 0;
    const total = (sinRefrendo ? 0 : refrendoNeto + extras + adeudoEstimado + canjePlacas) + tenenciaNeta + reemplacamiento;
    return {
      clave, nombre: p.nombre, tipo: t, valor: v.valor, refrendo: sinRefrendo ? null : refrendo, sinRefrendo, extras, descuento,
      refrendoNeto, subsidio, motivos, pagasTenencia, tope, plazo, sinDescuentoPorAdeudo, exentoPorValor,
      recargos: tarde, atrasados, aniosACobrar, adeudoEstimado, canjePlacas, tenencia, descuentoTenencia, tenenciaNeta, reemplacamiento, total,
      recortado: v.recortado || at.recortado || mt.recortado
    };
  }

  const api = {
    DATOS, MESES, ESTADOS, HOLOGRAMAS, num, acotar, gasolinaViaje, digitoValido, engomado, turnoVerificacion,
    sabadosDelMes, hoyNoCircula, sabadosSinCircular, multaExtemporaneaCdmx, listaDias, tenenciaEstado, estadosOrdenados,
    PAGINAS_TENENCIA, slugEstado, estadosTenencia, paginaTenencia, pagoTenencia2026
  };
  if (enNode) module.exports = api;
  else raiz.Auto = api;
})(this);
