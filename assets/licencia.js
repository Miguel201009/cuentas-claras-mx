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
    },
    // Puebla (revisado el 21 dic 2026). Ley de Ingresos 2026 del estado: automovilista, motociclista o chofer particular $895
    // por 3 años y $1,385 por 5; permiso para conducir (auto o moto) $560 por 6 meses: La Jornada de Oriente (21 dic 2025),
    // A Tiempo (17 nov 2025, iniciativa), Publimetro Puebla (5 ene 2026), adn40 (8 abr y 7 jun 2026), Grupo Hoy (25 sep 2026),
    // Tu Momento (19 nov 2026) y Escuela de Manejo (16 dic 2026). Chofer de transporte mercantil $1,695 por 3 años: La Jornada,
    // A Tiempo, Publimetro, adn40 y Grupo Hoy. Chofer de transporte público y mercantil: $2,210 según La Jornada (3 años), A
    // Tiempo y Tu Momento; $1,210 según Publimetro y adn40: disputado, estimado. Duplicado $555 (particular) y $735 (público o
    // mercantil): La Jornada y A Tiempo; Tu Momento da $555. Duplicado de la permanente (ya no se expide) $1,555: La Jornada,
    // A Tiempo, Publimetro y adn40. Examen teórico $165 por intento: A Tiempo, adn40, Tu Momento y Escuela de Manejo. 2025:
    // $1,015 y $1,485 (A Tiempo, una sola fuente; Publimetro dice que subió 4%), solo en el texto. Citas: citasenlinea.puebla.gob.mx
    // (abierta el 21 dic 2026: primera vez, renovación, reposición, duplicado y permisos de 16 a 18 años y aprendices).
    pue: {
      slug: "puebla", corto: "Puebla", revisado: "2026-12-21",
      dependencia: "Secretaría de Movilidad y Transporte de Puebla (SMT)",
      url: "https://ventanilladigital.puebla.gob.mx/",
      citas: "https://citasenlinea.puebla.gob.mx/",
      tipos: {
        particular: { nombre: "Automovilista, motociclista o chofer particular", costos: { 3: 895, 5: 1385 } },
        mercantil: { nombre: "Chofer de transporte mercantil", costos: { 3: 1695 }, duplicado: 735 },
        publico: { nombre: "Chofer de transporte público y mercantil", costos: { 3: 2210 }, duplicado: 735, estimado: true },
        permiso: { nombre: "Permiso para conducir (16 a 18 años o aprendices)", costos: { "6m": 560 }, duplicado: 0 }
      },
      permanente: false, duplicado: 555, duplicadoPermanente: 1555, examen: 165
    },
    // Guanajuato (revisado el 21 dic 2026). Ley de Ingresos 2026, vigente desde el 1 ene 2026: tipo A (automovilista) $936,
    // $1,189 y $1,420 por 2, 3 y 5 años: Periódico Correo (6 ene 2026), TV Guanajuato (26 dic 2025), Ahorra Seguros, Cultura
    // Colectiva (31 jul 2026) y Todo Sobre Autos (20 nov 2026). Tipo D (moto) $481, $661 y $954: Correo, TV Guanajuato y Ahorra
    // Seguros. Tipo C (carga) $1,001 (Correo, TV Guanajuato; Ahorra Seguros da $1,000: estimado), $1,200 y $1,550. Tipo B
    // (transporte público) igual que la A según Correo y Ahorra Seguros; Cultura Colectiva no lo confirma: estimado. Permiso
    // de menores: auto $936 y moto $481 (Correo, Todo Sobre Autos). Reposición $298: TV Guanajuato, Cultura Colectiva y Todo Sobre
    // Autos. 2025 de la A: unos $780, $991 y $1,198 (TV Guanajuato, una sola fuente), solo en el texto. Sin licencia permanente
    // (Todo Sobre Autos). La página oficial de costos (seguridad.guanajuato.gob.mx) muestra la lista de enero de 2026 como imagen,
    // que no pudimos leer.
    gto: {
      slug: "guanajuato", corto: "Guanajuato", revisado: "2026-12-21",
      dependencia: "Secretaría de Seguridad y Paz de Guanajuato (Dirección de Licencias)",
      url: "https://seguridad.guanajuato.gob.mx/licencias_conducir/costos_licencias/",
      citas: "https://licenciadeconducir.guanajuato.gob.mx/",
      etiquetas: { unica: "Permiso de menor" },
      tipos: {
        A: { nombre: "Tipo A: automovilista", costos: { 2: 936, 3: 1189, 5: 1420 } },
        D: { nombre: "Tipo D: motociclista", costos: { 2: 481, 3: 661, 5: 954 } },
        C: { nombre: "Tipo C: carga", costos: { 2: 1001, 3: 1200, 5: 1550 }, estimado: ["2"] },
        B: { nombre: "Tipo B: transporte público", costos: { 2: 936, 3: 1189, 5: 1420 }, estimado: true },
        permisoA: { nombre: "Permiso para menores: auto", costos: { unica: 936 }, duplicado: 0 },
        permisoD: { nombre: "Permiso para menores: moto", costos: { unica: 481 }, duplicado: 0 }
      },
      permanente: false, duplicado: 298
    },
    // Nuevo León (revisado el 21 dic 2026). La Ley que regula la expedición de licencias cobra en cuotas (UMA de 2026,
    // $117.31): 8 cuotas ($938) por 3 años y 12 ($1,408) por 5, igual la primera vez que al renovar: Infobae (27 may 2026),
    // Cultura Colectiva (31 jul 2026), Todo Sobre Autos (31 oct 2026) y Tu Momento (19 nov 2026). Las fuentes dan una sola tarifa;
    // solo Tu Momento dice que chofer y motociclista tienen las mismas vigencias, por eso esos dos tipos van como estimados.
    // Reposición $938 (8 cuotas): solo Todo Sobre Autos, en el texto. 70% de descuento una vez para policías, tránsitos,
    // bomberos, rescatistas y protección civil (Cultura Colectiva). Sin licencia permanente (Infobae, Todo Sobre Autos).
    // Renovación en línea en icvnl.gob.mx con entrega en delegación (Infobae; Cultura Colectiva; la página del ICV, abierta el
    // 21 dic 2026); Tu Momento la encontró en mantenimiento el 19 nov 2026.
    nl: {
      slug: "nuevo-leon", corto: "Nuevo León", revisado: "2026-12-21",
      dependencia: "Instituto de Control Vehicular de Nuevo León (ICV)",
      url: "https://www.icvnl.gob.mx/Licencia",
      citas: "https://www.icvnl.gob.mx/Licencia",
      tipos: {
        auto: { nombre: "Automovilista", costos: { 3: 938, 5: 1408 } },
        chofer: { nombre: "Chofer", costos: { 3: 938, 5: 1408 }, estimado: true },
        moto: { nombre: "Motociclista", costos: { 3: 938, 5: 1408 }, estimado: true }
      },
      permanente: false, duplicado: null, cuotas: { 3: 8, 5: 12 }
    },
    // Chiapas (revisado el 23 dic 2026). La página oficial de costos de la Subsecretaría de Ingresos
    // (ingresos.finanzaschiapas.gob.mx/servicios/licencia-costos.asp, «Costos de Licencia para Conducir 2026», actualizada el
    // 6 ene 2026 y abierta el 23 dic 2026) da, con el 6% adicional: nueva automovilista $864 (1 año, solo extranjeros), $1,272,
    // $1,330, $1,738 y $2,088 (2 a 5 años); motociclista $631, $747, $864, $922 y $1,214; chofer $981, $1,505, $1,855, $2,438 y
    // $3,021; canje automovilista $922, $1,214, $1,330 y $1,738; motociclista $572, $689, $864 y $922; chofer $1,214, $1,330,
    // $1,622 y $1,972; menores de 16 a 18 años (automovilista, 1 año) $864; reposición $456 (de 2 a 5 años) y de la permanente
    // $1,272, $981 y $747; examen $159. Coinciden: automovilista nueva, UnoTV (25 may 2026), Todo Sobre Autos (29 sep 2026),
    // Tramita Seguro (feb 2026) y adn40 (12 may 2026, también 1 año $864 y moto de 1 a 4 años); moto nueva de 2 a 5 años, Todo
    // Sobre Autos (7 nov 2026) y Tramita Seguro; chofer nueva de 2, 3 y 5 años, Tramita Seguro; canje automovilista, Todo Sobre
    // Autos y Tramita Seguro (2, 3 y 5 años); canje moto de 2, 3 y 5 años, Tramita Seguro; menores $864, adn40, Todo Sobre
    // Autos y Tramita Seguro; reposición $456, Todo Sobre Autos; examen $159, adn40, Tramita Seguro y Cultura Colectiva (Todo
    // Sobre Autos da $150). Solo la página oficial: chofer nueva de 1 y 4 años, canje de chofer y canje de moto de 4 años:
    // estimados. Cada tarifa de 2026 es la de 2025 más $106 (chofer de 1 año, $107). 2025: Posta (13 feb 2025) y Tus Buenas Noticias (26 feb 2025)
    // (automovilista de 1 año: Posta da $874 y Tus Buenas Noticias $758; no se usa). Cultura Colectiva (31 jul 2026) da
    // otras tarifas viejas ($980 por 3 años): no se usan. La página oficial no habla de citas.
    chis: {
      slug: "chiapas", corto: "Chiapas", revisado: "2026-12-23",
      dependencia: "Secretaría de Hacienda de Chiapas (Subsecretaría de Ingresos)",
      url: "https://www.ingresos.finanzaschiapas.gob.mx/servicios/licencia-costos.asp",
      citas: "https://www.ingresos.finanzaschiapas.gob.mx/servicios/licencia-ubic.asp",
      requisitos: "https://www.ingresos.finanzaschiapas.gob.mx/servicios/licencia-req.asp",
      tipos: {
        auto: { nombre: "Automovilista: primera vez", costos: { 1: 864, 2: 1272, 3: 1330, 4: 1738, 5: 2088 } },
        autoCanje: { nombre: "Automovilista: canje (renovación)", costos: { 2: 922, 3: 1214, 4: 1330, 5: 1738 } },
        moto: { nombre: "Motociclista: primera vez", costos: { 1: 631, 2: 747, 3: 864, 4: 922, 5: 1214 } },
        motoCanje: { nombre: "Motociclista: canje (renovación)", costos: { 2: 572, 3: 689, 4: 864, 5: 922 }, estimado: ["4"] },
        chofer: { nombre: "Chofer: primera vez", costos: { 1: 981, 2: 1505, 3: 1855, 4: 2438, 5: 3021 }, estimado: ["1", "4"] },
        choferCanje: { nombre: "Chofer: canje (renovación)", costos: { 2: 1214, 3: 1330, 4: 1622, 5: 1972 }, estimado: true },
        permisoMenor: { nombre: "Menores de 16 a 18 años (automovilista)", costos: { 1: 864 }, duplicado: 0 }
      },
      costos2025: {
        auto: { 2: 1166, 3: 1224, 4: 1632, 5: 1982 }, autoCanje: { 2: 816, 3: 1108, 4: 1224, 5: 1632 },
        moto: { 1: 525, 2: 641, 3: 758, 4: 816, 5: 1108 }, motoCanje: { 2: 466, 3: 583, 4: 758, 5: 816 },
        chofer: { 1: 874, 2: 1399, 3: 1749, 4: 2332, 5: 2915 }, choferCanje: { 2: 1108, 3: 1224, 4: 1516, 5: 1866 }
      },
      permanente: false, duplicado: 456, duplicadoPermanente: { auto: 981, moto: 747, chofer: 1272 }, examen: 159
    },
    // Michoacán (revisado el 23 dic 2026). La página de licencias del Gobierno de Michoacán (michoacan.gob.mx/tramites/licencias,
    // Ley de Ingresos 2026, abierta el 23 dic 2026) da: automovilista $1,216, $1,780 y $2,059 por 2, 4 y 5 años y $2,887
    // permanente; chofer $1,628, $2,486 y $2,833; motociclista $735, $966 y $1,291 y $2,138 permanente; operador de transporte
    // público y especializado $2,070 (3 años) y $2,540 (5); operador de maquinaria $1,628 y $2,299; permiso de 16 y 17 años
    // (hasta 1 año, la prórroga cuesta igual) $604 auto y $469 moto; reposición $515; examen de conocimientos $129 y médico $143.
    // Coinciden: automovilista, UnoTV (25 may 2026), adn40 (7 jul 2026), Cultura Colectiva (31 jul 2026), Tramita Seguro (feb
    // 2026), Todo Sobre Autos (29 sep 2026) y TV Azteca (14 jun 2026); chofer, Cultura Colectiva y Tramita Seguro; moto, Todo
    // Sobre Autos (7 nov 2026); permisos $604 y $469, TV Azteca (Todo Sobre Autos da $604); reposición $515, Todo Sobre Autos.
    // Transporte público: solo la página oficial: estimado. Exámenes: Todo Sobre Autos, Cultura Colectiva y Tramita Seguro dan
    // $134 y $148: disputado. Igual la primera vez que al renovar (Todo Sobre Autos). Multa por renovar tarde: 5, 7 y 10 UMA
    // desde el sexto día hábil (página oficial; Todo Sobre Autos). La página del SATMICH no cargó la tabla de costos.
    mich: {
      slug: "michoacan", corto: "Michoacán", revisado: "2026-12-23",
      dependencia: "Secretaría de Finanzas y Administración de Michoacán (SATMICH)",
      url: "https://michoacan.gob.mx/tramites/licencias/",
      citas: "https://satmich.michoacan.gob.mx/tramites/vehicular/licencias",
      tipos: {
        auto: { nombre: "Automovilista", costos: { 2: 1216, 4: 1780, 5: 2059, permanente: 2887 } },
        moto: { nombre: "Motociclista", costos: { 2: 735, 4: 966, 5: 1291, permanente: 2138 } },
        chofer: { nombre: "Chofer", costos: { 2: 1628, 4: 2486, 5: 2833 } },
        publico: { nombre: "Operador de transporte público y especializado", costos: { 3: 2070, 5: 2540 }, estimado: true },
        permisoAuto: { nombre: "Permiso de 16 y 17 años: auto", costos: { 1: 604 }, duplicado: 0 },
        permisoMoto: { nombre: "Permiso de 16 y 17 años: moto", costos: { 1: 469 }, duplicado: 0 }
      },
      permanente: true, duplicado: 515, examenes: { conocimientos: 129, medico: 143 }, examenesOtros: { conocimientos: 134, medico: 148 }
    },
    // Oaxaca (revisado el 23 dic 2026). Ley Estatal de Derechos: cuotas en UMA más 12% (Todo Sobre Autos, 5 oct 2026). Tipo B
    // (automovilista particular) $788, $1,051 y $1,445 por 2, 3 y 5 años, y tipo A (motociclista) $657, $920 y $1,051: adn40 (20
    // jun 2026), Todo Sobre Autos (5 oct y 7 nov 2026) y Cultura Colectiva (31 jul 2026); UnoTV (25 may 2026) da los del tipo B.
    // Permanente (solo A y B) $3,285: adn40 (14 y 20 jun 2026), Todo Sobre Autos, Cultura Colectiva y UnoTV. F y G (personas con
    // discapacidad y adultos mayores) $699, $855 y $1,088 (adn40; Todo Sobre Autos da $699, $854 y $1,088): 3 años estimado.
    // C $920, $1,183 y $1,577; D $1,051, $1,314 y $1,839; E $1,183, $1,445 y $1,839: solo adn40, estimados (Cultura Colectiva no
    // los confirmó; Ahorra Seguros, 18 dic 2026, da otra tabla con las letras cambiadas), aunque cuadran con UMA por 1.12 (7, 9 y
    // 12; 8, 10 y 14; 9, 11 y 14 UMA). Reposición $525 (Cultura Colectiva,
    // Ahorra Seguros; Todo Sobre Autos da $526) y de la permanente $1,971 (adn40, Todo Sobre Autos, Cultura Colectiva, Ahorra
    // Seguros). Igual la primera vez que al renovar (Todo Sobre Autos). Renovación en la app de la SEMOVI para A y B (adn40;
    // Ahorra Seguros). La página de requisitos de la SEMOVI (abierta el 23 dic 2026) tiene los costos en imagen, de 2024.
    oax: {
      slug: "oaxaca", corto: "Oaxaca", revisado: "2026-12-23",
      dependencia: "Secretaría de Movilidad de Oaxaca (SEMOVI)",
      url: "https://www.oaxaca.gob.mx/semovi/requisitos/",
      citas: "https://citas.semovioaxaca.gob.mx/",
      examenUrl: "https://examen.dle.semovioaxaca.gob.mx/examen",
      tipos: {
        B: { nombre: "Tipo B: automovilista particular", costos: { 2: 788, 3: 1051, 5: 1445, permanente: 3285 } },
        A: { nombre: "Tipo A: motociclista", costos: { 2: 657, 3: 920, 5: 1051, permanente: 3285 } },
        C: { nombre: "Tipo C: transporte público (con concesión)", costos: { 2: 920, 3: 1183, 5: 1577 }, estimado: true },
        D: { nombre: "Tipo D: transporte público o de carga", costos: { 2: 1051, 3: 1314, 5: 1839 }, estimado: true },
        E: { nombre: "Tipo E: servicio especial o de emergencia", costos: { 2: 1183, 3: 1445, 5: 1839 }, estimado: true },
        FG: { nombre: "Tipos F y G: personas con discapacidad y adultos mayores", costos: { 2: 699, 3: 855, 5: 1088 }, estimado: ["3"] }
      },
      permanente: true, duplicado: 525, duplicadoPermanente: 1971, cuotas: { B: { 2: 6, 3: 8, 5: 11, permanente: 25 }, A: { 2: 5, 3: 7, 5: 8, permanente: 25 }, C: { 2: 7, 3: 9, 5: 12 }, D: { 2: 8, 3: 10, 5: 14 }, E: { 2: 9, 3: 11, 5: 14 } }
    },
    // Chihuahua (revisado el 25 dic 2026). Tarifas de la Ley Estatal de Derechos vigentes desde febrero de 2026, lo mismo al
    // renovar que la primera vez (la primera vez se suma el examen). Automovilista particular $559, $1,402 y $1,878 por 1, 3 y 6
    // años: UnoTV (25 may 2026), Tramita Seguro (feb 2026), Ahorra Seguros (21 dic 2026) y Todo Sobre Autos (verificado el 30 sep
    // 2026; da $836, $1,679 y $2,155 la primera vez, que son esos más el examen de $277). Cultura Colectiva (31 jul 2026) da $550,
    // $1,401 y $1,881: no se usa. Chofer particular $571, $1,454 y $1,952 y motociclista $404, $751 y $947: Tramita Seguro y Ahorra
    // Seguros. Servicio público de 6 años, carga $2,546 y pasajeros $2,933: solo Ahorra Seguros: estimados. Menores de 16 y 17 años
    // $890 por 1 año (Todo Sobre Autos; Tramita Seguro da $559): estimado. Examen teórico-práctico $277 (Todo Sobre Autos; en 2025,
    // $257 según Cultura Colectiva y $268 según TV Azteca): estimado. Sin permanente (vigencia máxima 6 años) y sin precio oficial de
    // reposición. La página de la SSPE (abierta el 25 dic 2026) publica los costos en una imagen del 31 ago 2026 que no se pudo abrir.
    chih: {
      slug: "chihuahua", corto: "Chihuahua", revisado: "2026-12-25",
      dependencia: "Secretaría de Seguridad Pública del Estado de Chihuahua (SSPE)",
      url: "https://sspe.chihuahua.gob.mx/licencias/",
      citas: "https://citassspe.chihuahua.gob.mx/info",
      pagos: "https://ipagos.chihuahua.gob.mx/",
      tipos: {
        auto: { nombre: "Automovilista particular", costos: { 1: 559, 3: 1402, 6: 1878 } },
        chofer: { nombre: "Chofer particular", costos: { 1: 571, 3: 1454, 6: 1952 } },
        moto: { nombre: "Motociclista", costos: { 1: 404, 3: 751, 6: 947 } },
        carga: { nombre: "Chofer de servicio público de carga", costos: { 6: 2546 }, estimado: true },
        pasajeros: { nombre: "Chofer de servicio público de pasajeros", costos: { 6: 2933 }, estimado: true },
        menor: { nombre: "Menores de 16 y 17 años", costos: { 1: 890 }, estimado: true }
      },
      permanente: false, duplicado: null, examen: 277, examenOtros: [257, 268]
    },
    // Guerrero (revisado el 25 dic 2026). No hay una tarifa única: la licencia la dan la Secretaría de Finanzas y Administración
    // (Tránsito del Estado, en Chilpancingo, Acapulco e Iguala) y los tránsitos municipales, cada uno con su Ley de Ingresos; desde
    // el acuerdo del 9 sep 2025 (Periódico Oficial 72) las municipales valen en todo el estado solo si siguen el formato estatal. Las
    // fuentes no coinciden en el costo del automovilista de 3 y 5 años: Ahorra Seguros (22 dic 2026) $416.45 y $598.28; UnoTV (25 may
    // 2026) $410 y $660; adn40 (11 abr 2026) $480 y $690 (el doble de $240 y $345 con Tarjeta Dorada); Tramita Seguro (feb 2026) y
    // Mexicenter (jul 2026) $515 o $878 y $583; Azteca Guerrero (3 ago 2026) $550.85 y $605.83 la primera vez y $450.23 y $505.21 al
    // renovar. La Ley de Ingresos 2026 de Atoyac de Álvarez (Congreso de Guerrero) cobra $318.27 y $477.40. La calculadora usa la
    // tabla de Ahorra Seguros (la más reciente y completa): todo estimado. Tarjeta Dorada (60 años o más): 50% (adn40 y Mexicenter).
    gro: {
      slug: "guerrero", corto: "Guerrero", revisado: "2026-12-25",
      dependencia: "Secretaría de Finanzas y Administración de Guerrero (Tránsito del Estado) y tránsitos municipales",
      url: "https://www.guerrero.gob.mx/",
      citas: "https://licencias.guerrero.gob.mx/",
      acuerdo: "https://www.guerrero.gob.mx/wp-content/uploads/2025/09/ADVALREGRECOLICPER.pdf",
      leyAtoyac: "https://www.congresogro.gob.mx/legislacion/leyes-ingresos/2026/ley-numero-355-de-ingresos-para-el-municipio-atoyac-de-alvarez-del-estado-de-guerrero-para-el-ejercicio-fiscal-2026-c6645.pdf",
      etiquetas: { unica: "Hasta 30 días" },
      tipos: {
        auto: { nombre: "Automovilista", costos: { 3: 416.45, 5: 598.28 }, estimado: true },
        moto: { nombre: "Motociclista", costos: { 3: 249.87, 5: 328.47 }, estimado: true },
        chofer: { nombre: "Chofer", costos: { 3: 560.74, 5: 771.9 }, estimado: true },
        menor: { nombre: "Permiso de menores", costos: { "6m": 811.79 }, estimado: true, duplicado: 0 },
        provisional: { nombre: "Licencia provisional", costos: { unica: 207.84 }, estimado: true, duplicado: 0 }
      },
      permanente: false, duplicado: 287.41, duplicadoPorVigencia: { 3: 287.41, 5: 389.47 }, examenMedico: 175.97, descuentoTarjetaDorada: 0.5,
      // Automovilista de 3 y 5 años según cada fuente (para la tabla de la página).
      fuentesAuto: {
        "Ahorra Seguros": [416.45, 598.28], "UnoTV": [410, 660], "adn40": [480, 690], "Tramita Seguro": [515, 583],
        "Azteca Guerrero (primera vez)": [550.85, 605.83], "Azteca Guerrero (renovación)": [450.23, 505.21], "Atoyac de Álvarez (ley municipal)": [318.27, 477.4]
      }
    },
    // Baja California (revisado el 25 dic 2026). Registro Estatal de Trámites y Servicios (retys.bajacalifornia.gob.mx, ficha 661,
    // "actualizado el 01/diciembre/2026", copia del 23 dic 2026) y Ahorra Seguros (18 dic 2026) coinciden en la expedición con
    // tarifas de diciembre de 2026: automovilista o motociclista $1,134.72 y $1,512.96 por 3 y 5 años, chofer C $1,294.82 y $1,726.43,
    // chofer A, B y D $2,135.02, menores de 16 a 18 años $837.97 y provisional hasta 9 meses $972.07. Los montos se actualizan durante
    // el año: en junio eran $1,120.10 y $1,493.46 (adn40, 14 y 20 jun 2026) y Todo Sobre Autos (1 oct 2026) da $1,096 y $1,461.
    // Revalidación $1,007.19 y $1,342.92, chofer C $1,167.29 y $1,556.40: solo Ahorra Seguros (Todo Sobre Autos da $972 y $1,297 con
    // la misma proporción): estimados. Menores de 1 año (Todo Sobre Autos). Reposición $837 (Todo Sobre Autos) y actualización de la
    // permanente cada 5 años $828.64 (UnoTV, 29 dic 2025): sin dato de diciembre, fuera de la calculadora. Ya no hay permanentes
    // nuevas. La licencia de 6 años (adn40 y El Cronista, mayo 2026) no aparece en la ficha oficial de diciembre: en disputa.
    bc: {
      slug: "baja-california", corto: "Baja California", revisado: "2026-12-25",
      dependencia: "Secretaría de Hacienda de Baja California (Recaudación de Rentas)",
      url: "https://retys.bajacalifornia.gob.mx/Portal/TyS/661",
      citas: "https://citas.ebajacalifornia.gob.mx/",
      tipos: {
        auto: { nombre: "Automovilista o motociclista: expedición", costos: { 3: 1134.72, 5: 1512.96 } },
        autoRev: { nombre: "Automovilista o motociclista: revalidación", costos: { 3: 1007.19, 5: 1342.92 }, estimado: true },
        choferC: { nombre: "Chofer tipo C: expedición", costos: { 3: 1294.82, 5: 1726.43 } },
        choferCRev: { nombre: "Chofer tipo C: revalidación", costos: { 3: 1167.29, 5: 1556.4 }, estimado: true },
        menor: { nombre: "Menores de 16 y 17 años (auto o moto)", costos: { 1: 837.97 } }
      },
      permanente: false, duplicado: null, choferABD: 2135.02, provisional: 972.07, reposicion: 837, actualizacionPermanente: 828.64,
      junio: { auto: { 3: 1120.1, 5: 1493.46 }, choferC: { 3: 1278.13, 5: 1704.18 }, menor: { 1: 827.17 } }
    },
    // Tamaulipas (revisado el 28 dic 2026). Tabla oficial de la Secretaría de Finanzas "Costos de licencia de conducir 2026
    // agosto-diciembre" (finanzas.tamaulipas.gob.mx, PDF): Ley de Hacienda art. 73 fr. XVII y XI, en UMA de $117.31 (vigente hasta
    // enero de 2027). Automovilista 8 UMA $938 por 2 años y 14 UMA $1,642 permanente; chofer particular 10 UMA $1,173 y 17 UMA
    // $1,994; motociclista igual que automovilista, reducida a $800 hasta el 31 dic 2026 (acuerdo del POE extraordinario 31 del
    // 1 ago 2026); aprendiz de 16 años hasta la mayoría de edad 8 UMA $938; operador de transporte público 12 UMA $1,408 por 2 años.
    // Coinciden Central de Noticias Tamaulipas (13 oct 2026), Hoy Victoria (4 oct 2026) y Todo Sobre Autos (verificado el 30 sep
    // 2026). En enero de 2026, con la UMA de 2025, eran $905, $1,584, $1,131 y $1,923 (Posta, 2 feb 2026). Evaluación de cada 5
    // años de la permanente, 10 UMA $1,173 (solo Hoy Victoria), licencia digital $235 y 50% para adultos mayores, jubilados y
    // pensionados (Ley de Hacienda art. 74 fr. II, solo Todo Sobre Autos): estimados, fuera de la calculadora.
    tamps: {
      slug: "tamaulipas", corto: "Tamaulipas", revisado: "2026-12-28",
      dependencia: "Secretaría de Finanzas de Tamaulipas (Oficinas Fiscales)",
      url: "https://finanzas.tamaulipas.gob.mx/pago-de-contribuciones/licencia-de-conducir/realizar-tramite.php",
      // La cita para la foto se elige en el mismo trámite en línea (paso 5 de 6).
      citas: "https://finanzas.tamaulipas.gob.mx/pago-de-contribuciones/licencia-de-conducir/realizar-tramite.php",
      costosPdf: "https://finanzas.tamaulipas.gob.mx/uploads/2025/01/informacion-fiscal/COSTOS_DE_LIC_DE_CONDUCIR_2026_AGOSTO-DICIEMBRE.pdf",
      uma: 117.31,
      etiquetas: { unica: "Hasta cumplir 18 años" },
      tipos: {
        auto: { nombre: "Automovilista", costos: { 2: 938, permanente: 1642 }, uma: { 2: 8, permanente: 14 } },
        chofer: { nombre: "Chofer particular", costos: { 2: 1173, permanente: 1994 }, uma: { 2: 10, permanente: 17 } },
        moto: { nombre: "Motociclista", costos: { 2: 938, permanente: 1642 }, uma: { 2: 8, permanente: 14 } },
        publico: { nombre: "Operador de transporte público", costos: { 2: 1408 }, uma: { 2: 12 } },
        aprendiz: { nombre: "Aprendiz (de 16 años a la mayoría de edad)", costos: { unica: 938 }, uma: { unica: 8 }, duplicado: 0 }
      },
      permanente: true, duplicado: null,
      // Descuento de motociclista: $800 por cualquier vigencia hasta el 31 dic 2026 (la página lo muestra solo hasta ese día).
      promoMoto: { costo: 800, hasta: "2026-12-31" },
      evaluacionPermanente: 1173, digital: 235, descuentoAdultosMayores: 0.5,
      enero2026: { auto: { 2: 905, permanente: 1584 }, chofer: { 2: 1131, permanente: 1923 } }
    },
    // Coahuila (revisado el 28 dic 2026). Página oficial de costos del sistema de licencias de la SIDUM
    // (licencias-coahuila.gob.mx/Informacion/Costos, abierta el 28 dic 2026), en pesos y no en UMA: particular (tipo A) $1,038 y
    // $1,391 por 2 y 4 años la primera vez y $935 y $1,288 al renovar; público (B) $996 y $1,391, renovación $893 y $1,288;
    // motociclista (C) $429 y $525, renovación $326 y $422; redes de transporte (D) $1,431 y $2,047, renovación $1,328 y $1,944;
    // 50% solo en la particular para adultos mayores con INE, Tarjeta Mera Mera, ejidatarios (oficio de la CNC) y sindicato del
    // gobierno estatal: $525 y $702, renovación $473 y $650. Coinciden Posta (20 feb 2026), Seguro Inteligente, tramite.com.mx
    // (22 oct 2026) y Todo Sobre Autos (verificado el 30 sep 2026, actualizado el 21 dic 2026; Ley de Hacienda arts. 113, 53-D y
    // 169). Posta llama "primera vez" a los $1,328 y $1,944 de D. Reposición: Posta dice que cuesta como la renovación y Todo Sobre
    // Autos calcula unos $605: estimado, fuera de la calculadora. Sin licencia permanente.
    coah: {
      slug: "coahuila", corto: "Coahuila", revisado: "2026-12-28",
      dependencia: "Secretaría de Infraestructura, Desarrollo Urbano y Movilidad de Coahuila (SIDUM)",
      url: "https://licencias-coahuila.gob.mx/Informacion/Costos",
      requisitos: "https://licencias-coahuila.gob.mx/Informacion/Requisitos",
      citas: "https://licencias-coahuila.gob.mx/Cita",
      modulos: "https://licencias-coahuila.gob.mx/Informacion/Modulos",
      pagos: "https://www.pagafacil.gob.mx/",
      tipos: {
        A: { nombre: "Tipo A: particular, primera vez", costos: { 2: 1038, 4: 1391 } },
        ARen: { nombre: "Tipo A: particular, renovación", costos: { 2: 935, 4: 1288 } },
        ADesc: { nombre: "Tipo A con 50% de descuento, primera vez", costos: { 2: 525, 4: 702 } },
        ADescRen: { nombre: "Tipo A con 50% de descuento, renovación", costos: { 2: 473, 4: 650 } },
        C: { nombre: "Tipo C: motociclista, primera vez", costos: { 2: 429, 4: 525 } },
        CRen: { nombre: "Tipo C: motociclista, renovación", costos: { 2: 326, 4: 422 } },
        B: { nombre: "Tipo B: transporte público, primera vez", costos: { 2: 996, 4: 1391 } },
        BRen: { nombre: "Tipo B: transporte público, renovación", costos: { 2: 893, 4: 1288 } },
        D: { nombre: "Tipo D: redes de transporte (apps), primera vez", costos: { 2: 1431, 4: 2047 } },
        DRen: { nombre: "Tipo D: redes de transporte (apps), renovación", costos: { 2: 1328, 4: 1944 } }
      },
      permanente: false, duplicado: null, reposicionEstimada: 605, examenIncluido: 84, fotoIncluida: 70
    },
    // Hidalgo (revisado el 28 dic 2026). Ley Estatal de Derechos art. 28 fr. I inciso b) y fr. III inciso c), en UMA de $117.31
    // (Todo Sobre Autos, verificado el 1 oct 2026, con la ficha SSP/SSP/SSP/03 del RUTS actualizada el 2 jul 2026). Primera vez:
    // automovilista (tipo B) $610 y $1,197 por 2 y 4 años, motociclista (C) $458 y $880, chofer (A) $763 y $1,424; renovación
    // (canje): automovilista $458 y $880, motociclista $305 y $587, chofer $610 y $1,197; reposición $305 y $587 para cualquier tipo.
    // Coinciden Ahorra Seguros (2026) y Seguro Inteligente (29 jul 2026); adn40 (17 may 2026) da la primera vez de A, B y C. La
    // renovación de chofer solo la dan Ahorra Seguros y Seguro Inteligente. Permiso para menores $763 por 6 meses: adn40 y Todo
    // Sobre Autos. Cupón de 10% para quien pagó el refrendo 2026 con Circula Seguro (Reglas de Control Vehicular 2026, regla 1.4.3):
    // solo Todo Sobre Autos. Sin licencia permanente. La da la Secretaría de Seguridad Pública en 7 módulos.
    hgo: {
      slug: "hidalgo", corto: "Hidalgo", revisado: "2026-12-28",
      dependencia: "Secretaría de Seguridad Pública de Hidalgo (módulos de licencias)",
      url: "https://ruts.hidalgo.gob.mx/",
      // En el RUTS se genera la línea de captura y se agenda el módulo (Seguro Inteligente; Todo Sobre Autos no confirma la cita).
      citas: "https://ruts.hidalgo.gob.mx/",
      pagos: "https://portaltributario.hidalgo.gob.mx/",
      uma: 117.31,
      tipos: {
        B: { nombre: "Tipo B: automovilista, primera vez", costos: { 2: 610, 4: 1197 } },
        BRen: { nombre: "Tipo B: automovilista, renovación", costos: { 2: 458, 4: 880 } },
        C: { nombre: "Tipo C: motociclista, primera vez", costos: { 2: 458, 4: 880 } },
        CRen: { nombre: "Tipo C: motociclista, renovación", costos: { 2: 305, 4: 587 } },
        A: { nombre: "Tipo A: chofer, primera vez", costos: { 2: 763, 4: 1424 } },
        ARen: { nombre: "Tipo A: chofer, renovación", costos: { 2: 610, 4: 1197 } },
        menor: { nombre: "Permiso para menores de 16 y 17 años", costos: { "6m": 763 }, duplicado: 0 }
      },
      permanente: false, duplicado: 305, duplicadoPorVigencia: { 2: 305, 4: 587 }, cuponCirculaSeguro: 0.1
    },
    // Sinaloa (revisado el 30 dic 2026). Ley de Hacienda del Estado art. 48 fr. I, en UMA de $117.31, más 10% de Pro-Educación
    // (art. 111): automovilista 5.30 y 10.60 UMA, $684 y $1,368 por 2 y 4 años; motociclista 5 y 10 UMA, $645 y $1,290; chofer
    // (desde 21 años) 5.50 y 11 UMA, $710 y $1,419. Igual para primera vez, renovación y reposición. Coinciden Todo Sobre Autos
    // (verificado el 1 oct 2026; también su guía de licencia de moto 2026), Tramita Seguro (UMA, actualizado el 3 dic 2026) y
    // Cultura Colectiva (31 jul 2026; da $1,420 para el chofer de 4 años). Aprendiz de 16 y 17 años $684 (solo Todo Sobre Autos):
    // estimado. Licencia permanente: 18 UMA más 10%, $2,323 (Decreto 374, P.O. 19 feb 2026), solo con el programa del SATES del
    // 17 mar al 30 jun 2026, ya cerrado (adn40, 14 jun 2026; Todo Sobre Autos). Renovación en línea en Ciudadano Digital para
    // licencias expedidas desde 2014; primera vez en persona, con cita en línea solo en Culiacán (Cultura Colectiva).
    sin: {
      slug: "sinaloa", corto: "Sinaloa", revisado: "2026-12-30",
      dependencia: "Servicio de Administración Tributaria del Estado de Sinaloa (SATES) y Vialidad y Transportes",
      url: "https://ciudadano.sinaloa.gob.mx/",
      citas: "https://ciudadano.sinaloa.gob.mx/opciones-tramite/licenciaPrimeraVez",
      enLinea: "https://ciudadano.sinaloa.gob.mx/",
      retys: "https://retys.sinaloa.gob.mx/",
      uma: 117.31, proEducacion: 0.1,
      etiquetas: { unica: "Hasta cumplir 18 años" },
      tipos: {
        auto: { nombre: "Automovilista", costos: { 2: 684, 4: 1368 }, uma: { 2: 5.3, 4: 10.6 } },
        moto: { nombre: "Motociclista", costos: { 2: 645, 4: 1290 }, uma: { 2: 5, 4: 10 } },
        chofer: { nombre: "Chofer (desde 21 años)", costos: { 2: 710, 4: 1419 }, uma: { 2: 5.5, 4: 11 } },
        aprendiz: { nombre: "Aprendiz (16 y 17 años)", costos: { unica: 684 }, estimado: true, duplicado: 0 }
      },
      permanente: false, duplicado: null,
      // La permanente ya no se expide: fue un programa del 17 de marzo al 30 de junio de 2026.
      permanenteCerrada: { costo: 2323, uma: 18, desde: "2026-03-17", hasta: "2026-06-30" }
    },
    // Sonora (revisado el 30 dic 2026). Ley de Hacienda del Estado art. 316; los totales ya traen las contribuciones que se cobran
    // junto con el derecho. Automovilista $765, $1,208, $1,573, $1,924 y $2,763 por 1 a 5 años, igual al renovar: Todo Sobre Autos
    // (fichas oficiales, verificado el 30 sep 2026) y El Imparcial (4 sep 2026). El Congresista (2 ene 2026) y Cultura Colectiva
    // (31 jul 2026) dan $5 menos en todo ($760...$2,758): eran las cifras de principios de año. Chofer $1,197, $1,410, $1,846 y
    // $2,270 por 1 a 4 años y reposición de chofer $705 (adn40, 19 ago 2026); El Congresista y Cultura Colectiva daban $1,192 a
    // $2,265: estimado. Motociclista $650, $1,183 y $1,548 por 1 a 3 años (solo El Congresista, enero): estimado. Permiso de
    // menores $2,858 y $4,184 por 1 y 2 años (Todo Sobre Autos; El Congresista $2,853 y $4,179). Reposición de moto $419 (El
    // Congresista, estimado). Reposición de automovilista $490
    // (Todo Sobre Autos; El Congresista $485). Jubilados, pensionados, 60+, socorristas y bomberos $377, $668 y $1,079 por 1, 3 y 5
    // años; discapacidad $225, $516 y $927 (Todo Sobre Autos; El Congresista y Cultura Colectiva coinciden en los extremos).
    // Seguro de responsabilidad civil de 1.5 UMA, $176, aparte (Cultura Colectiva, Tramita Seguro, El Imparcial). Envío de la
    // renovación en línea $130 en Sonora y $290 al resto del país (Todo Sobre Autos, El Imparcial). 2027: Ahorra Seguros (24 dic
    // 2026) dice que la cuota base sube cerca de 3.7% desde el 1 ene 2027, sin totales: una sola fuente, solo en el texto.
    son: {
      slug: "sonora", corto: "Sonora", revisado: "2026-12-30",
      dependencia: "Secretaría de Hacienda de Sonora (Agencias y Subagencias Fiscales)",
      url: "https://hacienda.sonora.gob.mx/",
      citas: "https://hacienda.sonora.gob.mx/",
      enLinea: "https://hacienda.sonora.gob.mx/",
      tipos: {
        auto: { nombre: "Automovilista", costos: { 1: 765, 2: 1208, 3: 1573, 4: 1924, 5: 2763 } },
        autoMayor: { nombre: "Automovilista: jubilados, pensionados y 60+", costos: { 1: 377, 3: 668, 5: 1079 } },
        autoDisc: { nombre: "Automovilista: persona con discapacidad", costos: { 1: 225, 3: 516, 5: 927 } },
        chofer: { nombre: "Chofer", costos: { 1: 1197, 2: 1410, 3: 1846, 4: 2270 }, estimado: true, duplicado: 705 },
        moto: { nombre: "Motociclista", costos: { 1: 650, 2: 1183, 3: 1548 }, estimado: true, duplicado: 419 },
        menor: { nombre: "Permiso para menores de 16 y 17 años", costos: { 1: 2858, 2: 4184 } }
      },
      permanente: false, duplicado: 490, seguro: 176, envio: { sonora: 130, nacional: 290 }, aumento2027: 0.037
    },
    // San Luis Potosí (revisado el 30 dic 2026). Licencia permanente y gratis para quien vive en el estado (automovilista, chofer
    // de servicio particular y motociclista), la primera vez y al renovar: página oficial de la Secretaría de Finanzas
    // (finanzas.slp.gob.mx/licencia-de-conducir, actualizada el 17 feb 2026) y la de requisitos (enlacesipel.slp.gob.mx), adn40
    // (17 feb 2026), TV Azteca (actualizada el 22 oct 2026), Todo Sobre Autos (5 oct 2026; Ley de Hacienda art. 66 fr. I, 0 UMA).
    // Reposición $1,629 (página oficial de Finanzas y Ahorra Seguros; Todo Sobre Autos da $1,760 y Tramita Seguro $1,444).
    // Permiso de menor $897 (página de requisitos y Ahorra Seguros; la página de Finanzas dice $824 y Todo Sobre Autos $931):
    // estimado. Sin domicilio en el estado se paga por año: TV Azteca da automovilista $897, $1,295, $1,891 y $2,387 por 1 a 4
    // años, chofer $969 a $2,674 y moto $755 a $1,820; Ahorra Seguros $924 a $2,444 y Todo Sobre Autos $931 más $515 por año:
    // estimado. Servicio público: lo da la Secretaría de Comunicaciones y Transportes, fuera de la calculadora.
    slp: {
      slug: "san-luis-potosi", corto: "SLP", revisado: "2026-12-30",
      dependencia: "Secretaría de Finanzas de San Luis Potosí (Oficinas Recaudadoras)",
      url: "https://finanzas.slp.gob.mx/licencia-de-conducir/",
      requisitos: "https://enlacesipel.slp.gob.mx/RequisitosLicencias",
      // No hay cita para la licencia; la evaluación de manejo se agenda con la SCT estatal (solo Tramita Seguro).
      citas: "https://citas.sctslp.gob.mx/",
      etiquetas: { unica: "Pago único" },
      tipos: {
        auto: { nombre: "Automovilista (vives en SLP)", costos: { permanente: 0 } },
        chofer: { nombre: "Chofer de servicio particular (vives en SLP)", costos: { permanente: 0 } },
        moto: { nombre: "Motociclista (vives en SLP)", costos: { permanente: 0 } },
        reposicion: { nombre: "Reposición por robo o extravío", costos: { unica: 1629 } },
        menor: { nombre: "Permiso de menor (16 y 17 años)", costos: { unica: 897 }, estimado: true },
        autoFuera: { nombre: "Automovilista sin domicilio en SLP", costos: { 1: 897, 2: 1295, 3: 1891, 4: 2387 }, estimado: true },
        choferFuera: { nombre: "Chofer sin domicilio en SLP", costos: { 1: 969, 2: 1573, 3: 2106, 4: 2674 }, estimado: true },
        motoFuera: { nombre: "Motociclista sin domicilio en SLP", costos: { 1: 755, 2: 1110, 3: 1465, 4: 1820 }, estimado: true }
      },
      permanente: true, gratisResidentes: true, duplicado: 1629
    },
    // Tabasco (revisado el 1 ene 2027; cifras de 2026). Ley de Hacienda del Estado art. 75, en UMA de $117.31 (vale hasta el
    // 31 ene 2027): automovilista 7, 16 y 30 UMA, $821, $1,877 y $3,519 por 2, 5 y 10 años; chofer 8, 18 y 34 UMA, $938, $2,112
    // y $3,989; motociclista 3, 7 y 13 UMA, $352, $821 y $1,525. Igual la primera vez y al renovar. Coinciden Todo Sobre Autos
    // (verificado el 5 oct 2026) y Tramita Seguro (UMA por tipo, actualizado el 1 dic 2026); Ahorra Seguros (22 dic 2026)
    // coincide en la de 2 años y en chofer, pero da $1,930 y $3,694 para auto de 5 y 10 años y $269, $627 y $1,165 para moto
    // (disputado, solo en el texto). Permiso de menor de 16 y 17 años, 6 meses, $587 (5 UMA) y reposición $352 (3 UMA): solo
    // Todo Sobre Autos, estimados. Constancia de educación vial 2 UMA, $235 (Todo Sobre Autos y Tramita Seguro; Cultura
    // Colectiva, 31 jul 2026, dice que es gratis la primera vez: disputado). Sin licencia permanente. La expide la Policía
    // Estatal de Caminos (Secretaría de Seguridad y Protección Ciudadana); cita en licencias.tabasco.gob.mx.
    tab: {
      slug: "tabasco", corto: "Tabasco", revisado: "2027-01-01",
      dependencia: "Policía Estatal de Caminos (Secretaría de Seguridad y Protección Ciudadana de Tabasco)",
      url: "https://licencias.tabasco.gob.mx/ciudadano/",
      citas: "https://licencias.tabasco.gob.mx/ciudadano/",
      constanciaUrl: "https://tramites.tabasco.gob.mx/constancia_vialidad/",
      uma: 117.31,
      tipos: {
        auto: { nombre: "Automovilista", costos: { 2: 821, 5: 1877, 10: 3519 }, uma: { 2: 7, 5: 16, 10: 30 } },
        moto: { nombre: "Motociclista", costos: { 2: 352, 5: 821, 10: 1525 }, uma: { 2: 3, 5: 7, 10: 13 } },
        chofer: { nombre: "Chofer", costos: { 2: 938, 5: 2112, 10: 3989 }, uma: { 2: 8, 5: 18, 10: 34 } },
        menor: { nombre: "Permiso de menor (16 y 17 años)", costos: { "6m": 587 }, uma: { "6m": 5 }, estimado: true }
      },
      permanente: false, duplicado: 352, duplicadoEstimado: true, constancia: 235
    },
    // Yucatán (revisado el 1 ene 2027; cifras de 2026). Ley General de Hacienda del Estado arts. 53 y 54, con 20% adicional
    // (art. 45). Automovilista $845, $1,267 y $2,252 por 2, 3 y 5 años (igual al renovar): Todo Sobre Autos (verificado el 30 sep
    // 2026), Por Esto (28 may 2026) y Tramita Seguro (tarifas de tramites.yucatan.gob.mx). Chofer $985, $1,548 y $2,675,
    // motociclista $422, $607 y $1,010, persona con discapacidad $302, $455 y $757 y transporte público o de carga $1,830,
    // $2,206 y $3,583: Por Esto y Tramita Seguro (Todo Sobre Autos coincide en discapacidad). Permiso de menor (hasta 6 meses)
    // $523 y reposición $422: solo Todo Sobre Autos, que también dice que la reposición es la mitad de la expedición:
    // estimados. Decreto 143/2025: 50% en la de 2 años para trabajadores, jubilados y pensionados de hasta 4.5 salarios mínimos
    // y gratis para amas de casa sin ingresos, estudiantes con beca y desempleados, del 1 ene al 31 dic 2026 (Por Esto, Tramita
    // Seguro, Todo Sobre Autos); al 1 ene 2027 no encontramos si se renovó. Sin licencia permanente. La expide la SSP.
    yuc: {
      slug: "yucatan", corto: "Yucatán", revisado: "2027-01-01",
      dependencia: "Secretaría de Seguridad Pública de Yucatán (Departamento de Licencias)",
      url: "https://tramites.yucatan.gob.mx/tramite/2c75119d",
      citas: "https://tramites.yucatan.gob.mx/",
      enLinea: "https://tramites.yucatan.gob.mx/tramite/5c419b4a",
      tipos: {
        auto: { nombre: "Automovilista", costos: { 2: 845, 3: 1267, 5: 2252 } },
        moto: { nombre: "Motociclista", costos: { 2: 422, 3: 607, 5: 1010 } },
        chofer: { nombre: "Chofer", costos: { 2: 985, 3: 1548, 5: 2675 } },
        disc: { nombre: "Persona con discapacidad (auto o moto)", costos: { 2: 302, 3: 455, 5: 757 } },
        publico: { nombre: "Transporte público o de carga", costos: { 2: 1830, 3: 2206, 5: 3583 } },
        menor: { nombre: "Permiso de menor (16 y 17 años)", costos: { "6m": 523 }, estimado: true }
      },
      permanente: false, duplicado: 422, duplicadoEstimado: true,
      decreto2026: { nombre: "Decreto 143/2025", hasta: "2026-12-31", descuento: 0.5 }
    },
    // Querétaro (revisado el 1 ene 2027; cifras de 2026). Ley de Hacienda del Estado art. 152 fr. I, en UMA de $117.31: tipo A
    // (auto particular) y B (chofer particular o de carga) $1,408 por 5 años (12 UMA), C (servicio público) $704 por 3 años
    // (6 UMA) y D (motociclista) $1,056 por 5 años (9 UMA), igual al renovar: Tramita Seguro (24 may 2026), Cultura Colectiva
    // (31 jul 2026) y adn40 (20 jun 2026); Todo Sobre Autos (29 sep 2026) coincide en la A. Permiso de menor de 16 y 17 años, 1
    // año, $1,642 (14 UMA): Todo Sobre Autos, Cultura Colectiva y adn40; Tramita Seguro da $1,584 (disputado, solo en el texto).
    // Reposición $587 (5 UMA): Todo Sobre Autos, Tramita Seguro y Cultura Colectiva. 50% para INAPAM, jubilados, pensionados y
    // personas con discapacidad (Ley de Hacienda art. 152, según Todo Sobre Autos; adn40; Cultura Colectiva). Examen
    // toxicológico de la tipo C, $173: solo Tramita Seguro, estimado. La expide la Secretaría de Seguridad Ciudadana, con cita.
    qro: {
      slug: "queretaro", corto: "Querétaro", revisado: "2027-01-01",
      dependencia: "Secretaría de Seguridad Ciudadana de Querétaro",
      url: "https://citaslicencias.sscqro.gob.mx/",
      citas: "https://citaslicencias.sscqro.gob.mx/",
      enLinea: "https://tramites.queretaro.gob.mx/",
      uma: 117.31,
      tipos: {
        A: { nombre: "Tipo A: auto particular", costos: { 5: 1408 }, uma: { 5: 12 } },
        B: { nombre: "Tipo B: chofer particular o de carga", costos: { 5: 1408 }, uma: { 5: 12 } },
        D: { nombre: "Tipo D: motociclista", costos: { 5: 1056 }, uma: { 5: 9 } },
        C: { nombre: "Tipo C: servicio público", costos: { 3: 704 }, uma: { 3: 6 } },
        P: { nombre: "Permiso de menor (16 y 17 años)", costos: { 1: 1642 }, uma: { 1: 14 } }
      },
      permanente: false, duplicado: 587, descuento: 0.5, toxicologico: 173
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
