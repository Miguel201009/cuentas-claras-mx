// Pruebas de la sección Dinero y ahorro: node pruebas/dinero.test.js
// Los valores esperados se calcularon a mano (con calculadora) a partir de las fórmulas de cada página.
const assert = require("assert");
const D = require("../assets/dinero.js");
const cerca = (a, b, msg, tol = 0.01) => assert.ok(Math.abs(a - b) < tol, `${msg}: ${a} != ${b}`);
// Ningún número del resultado puede ser NaN o Infinity (revisa también objetos anidados y tablas).
const finito = (r, msg) => {
  const revisar = (v, ruta) => {
    if (typeof v === "number") assert.ok(Number.isFinite(v), `${msg}: ${ruta} = ${v}`);
    else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => revisar(x, ruta + "." + k));
  };
  revisar(r, "r");
};

// ---------- Datos oficiales ----------
assert.strictEqual(D.DATOS.retencionIsr, 0.0068, "retención 2027: 0.68% (LIF 2027, DOF 13 nov 2026; en 2026 fue 0.90%)");
// Límite exento del art. 93 fr. XX LISR: 5 UMA x 365 = 5 x 117.31 x 365 = 214,090.75.
assert.strictEqual(D.limiteExento(), 214090.75);
assert.strictEqual(D.DATOS.ipabUdis, 400000, "IPAB: 400 mil UDIS");
assert.strictEqual(D.DATOS.iva, 0.16, "IVA general 16%");
cerca(D.DATOS.ipabUdis * D.DATOS.udi.valor, 3544119.20, "IPAB en pesos con la UDI de referencia");

// ---------- Rendimiento y retención ----------
// $100,000 al 7.2% por 360 días: intereses 100,000 x 0.072 x 360/360 = 7,200.
// Retención: 100,000 x 0.0068 x 360/365 = 670.68. Neto: 6,529.32.
let r = D.rendimiento({ monto: 100000, tasaAnual: 7.2, dias: 360 });
cerca(r.bruto, 7200, "intereses brutos");
cerca(r.isr, 670.68, "retención 0.68% proporcional a 360 días");
cerca(r.neto, 6529.32, "ganancia neta");
cerca(r.final, 106529.32, "total al final");
// Un año completo (365 días): la retención es exactamente 0.68% del capital.
r = D.rendimiento({ monto: 100000, tasaAnual: 7.2, dias: 365 });
cerca(r.isr, 680, "retención de un año = 680");
// Tasa menor que la retención: la retención no pasa de los intereses (no hay ganancia negativa).
// 100,000 x 0.005 x 365/360 = 506.94 de intereses; la retención sobre capital sería 900.
r = D.rendimiento({ monto: 100000, tasaAnual: 0.5, dias: 365 });
cerca(r.bruto, 506.94, "intereses con 0.5%");
cerca(r.isr, 506.94, "retención limitada a los intereses");
assert.strictEqual(r.neto, 0);
assert.strictEqual(r.retencionTopada, true);

// Inflación: $10,000 con 10% anual por 365 días pierden $1,000.
cerca(D.perdidaInflacion(10000, 10, 365), 1000, "pérdida por inflación de un año");
cerca(D.perdidaInflacion(10000, 0, 365), 0, "sin inflación no hay pérdida");

// Ejemplo de la página CETES vs. banco: $50,000 a 28 días, CETES 6%, banco 4%, inflación 3.5%.
// CETES: 50,000 x 0.06 x 28/360 = 233.33. Banco: 50,000 x 0.04 x 28/360 = 155.56.
// Retención: 50,000 x 0.0068 x 28/365 = 26.08. Netos: 207.25 y 129.47 (diferencia 77.78).
// Inflación: 50,000 x (1.035^(28/365) - 1) = 132.12. Después de inflación: +75.13 y -2.65.
let c = D.compararAhorro({ monto: 50000, dias: 28, tasaCetes: 6, tasaBanco: 4, inflacion: 3.5 });
cerca(c.cetes.bruto, 233.33, "CETES brutos");
cerca(c.banco.bruto, 155.56, "banco brutos");
cerca(c.cetes.isr, 26.08, "retención CETES");
cerca(c.banco.isr, 26.08, "retención banco");
cerca(c.cetes.neto, 207.25, "CETES netos");
cerca(c.banco.neto, 129.47, "banco netos");
cerca(c.diferencia, 77.78, "diferencia");
assert.strictEqual(c.mejor, "cetes");
cerca(c.perdidaInflacion, 132.12, "inflación 28 días");
cerca(c.realCetes, 75.13, "CETES después de inflación");
cerca(c.realBanco, -2.65, "banco después de inflación");
assert.strictEqual(c.recortado, false);
assert.strictEqual(c.bajoMinimoCetes, false);
// El banco gana si su tasa es mayor
assert.strictEqual(D.compararAhorro({ monto: 50000, dias: 28, tasaCetes: 6, tasaBanco: 8, inflacion: 3.5 }).mejor, "banco");
assert.strictEqual(D.compararAhorro({ monto: 50000, dias: 28, tasaCetes: 6, tasaBanco: 6, inflacion: 3.5 }).mejor, "igual");
// Menos de $100: aviso del mínimo de cetesdirecto
assert.strictEqual(D.compararAhorro({ monto: 50, dias: 28, tasaCetes: 6, tasaBanco: 4, inflacion: 3.5 }).bajoMinimoCetes, true);

// Cuenta de ahorro, nómina o cheques con saldo menor a 5 UMA al año: intereses exentos, sin retención (art. 93 fr. XX LISR).
// Mismo ejemplo: el banco deja 155.56 completos. Diferencia con CETES: 207.25 - 155.56 = 51.70 (con decimales: 51.696).
// Después de inflación el banco gana 155.56 - 132.12 = 23.43.
c = D.compararAhorro({ monto: 50000, dias: 28, tasaCetes: 6, tasaBanco: 4, inflacion: 3.5, bancoExento: true });
assert.strictEqual(c.bancoExento, true);
assert.strictEqual(c.pasaLimiteExento, false);
assert.strictEqual(c.banco.isr, 0);
cerca(c.banco.neto, 155.56, "banco exento: sin retención");
cerca(c.cetes.isr, 26.08, "a CETES sí le retienen");
cerca(c.diferencia, 51.70, "diferencia con cuenta exenta");
cerca(c.realBanco, 23.43, "banco exento después de inflación");
assert.strictEqual(c.mejor, "cetes");
// Justo en el límite (214,090.75) sigue exento; un peso arriba ya no: 214,091.75 x 0.0068 x 28/365 = 111.68.
assert.strictEqual(D.compararAhorro({ monto: 214090.75, dias: 28, tasaCetes: 6, tasaBanco: 4, inflacion: 3.5, bancoExento: true }).banco.isr, 0);
c = D.compararAhorro({ monto: 214091.75, dias: 28, tasaCetes: 6, tasaBanco: 4, inflacion: 3.5, bancoExento: true });
assert.strictEqual(c.bancoExento, false);
assert.strictEqual(c.pasaLimiteExento, true);
cerca(c.banco.isr, 111.68, "arriba del límite se calcula con retención");
// Sin marcar la casilla, todo sigue igual que antes; un texto "true" no cuenta como casilla marcada.
assert.strictEqual(D.compararAhorro({ monto: 50000, dias: 28, tasaCetes: 6, tasaBanco: 4, inflacion: 3.5, bancoExento: "true" }).bancoExento, false);

// Entradas raras: vacío, texto, negativas, infinitas y enormes
for (const malo of ["", "abc", -500, NaN, Infinity, -Infinity, null, undefined]) {
  c = D.compararAhorro({ monto: malo, dias: malo, tasaCetes: malo, tasaBanco: malo, inflacion: malo });
  finito(c, "ahorro con " + malo);
  assert.strictEqual(c.cetes.neto, 0);
}
c = D.compararAhorro({ monto: 1e15, dias: 1e9, tasaCetes: 1e9, tasaBanco: 5, inflacion: 1e9 });
finito(c, "ahorro enorme");
assert.strictEqual(c.recortado, true);
assert.strictEqual(c.cetes.monto, 1e9);
assert.strictEqual(c.cetes.tasa, 1);

// ---------- Meses sin intereses ----------
// Ejemplo de la página: $12,000 de contado o a 12 meses, tu dinero rinde 5% al año, inflación 3.5%.
// Pago: 1,000. i = 0.05/12. Valor de hoy: 1,000 x (1 - (1 + i)^-12) / i = 11,681.22.
// Ahorras hoy 12,000 - 11,681.22 = 318.78; al final te sobran 318.78 x (1 + i)^12 = 335.09.
// Por inflación (mensual = 1.035^(1/12) - 1) los pagos valen hoy 11,779.04.
let m = D.mesesSinIntereses({ precioContado: 12000, precioMeses: 12000, meses: 12, rendimiento: 5, inflacion: 3.5 });
cerca(m.pago, 1000, "mensualidad");
cerca(m.vp, 11681.22, "valor de hoy de las mensualidades");
cerca(m.ventajaHoy, 318.78, "ahorro en pesos de hoy");
cerca(m.alFinal, 335.09, "lo que sobra al final");
cerca(m.intereses, 335.09, "intereses ganados (mismo precio)");
cerca(m.vpInflacion, 11779.04, "pagos en pesos de hoy por inflación");
cerca(m.ahorroInflacion, 220.96, "ahorro por inflación");
assert.strictEqual(m.conviene, "meses");
assert.strictEqual(m.sobreprecio, 0);

// Rendimiento de 12% (1% al mes): 1,000 x (1 - 1.01^-12) / 0.01 = 11,255.08; ahorras 744.92;
// al final 744.92 x 1.01^12 = 839.40.
m = D.mesesSinIntereses({ precioContado: 12000, precioMeses: 12000, meses: 12, rendimiento: 12, inflacion: 0 });
cerca(m.vp, 11255.08, "valor de hoy al 1% mensual");
cerca(m.ventajaHoy, 744.92, "ahorro al 1% mensual");
cerca(m.alFinal, 839.40, "sobrante al 1% mensual");
cerca(m.vpInflacion, 12000, "sin inflación los pagos valen lo mismo");

// Dinero que no rinde y mismo precio: da igual
m = D.mesesSinIntereses({ precioContado: 12000, precioMeses: 12000, meses: 12, rendimiento: 0, inflacion: 0 });
assert.strictEqual(m.conviene, "igual");
cerca(m.ventajaHoy, 0, "sin rendimiento no hay ventaja");
// Descuento de contado grande: conviene contado. 10,000 contra 12,000 a meses al 5%: 10,000 - 11,681.22 = -1,681.22
m = D.mesesSinIntereses({ precioContado: 10000, precioMeses: 12000, meses: 12, rendimiento: 5, inflacion: 3.5 });
assert.strictEqual(m.conviene, "contado");
cerca(m.ventajaHoy, -1681.22, "contado ahorra 1,681.22 en pesos de hoy");
cerca(m.sobreprecio, 2000, "a meses cuesta 2,000 más");
// Caso del descuento de la página: $10,800 de contado contra $12,000 a 12 meses: 10,800 - 11,681.22 = -881.22.
m = D.mesesSinIntereses({ precioContado: 10800, precioMeses: 12000, meses: 12, rendimiento: 5, inflacion: 3.5 });
assert.strictEqual(m.conviene, "contado");
cerca(m.ventajaHoy, -881.22, "con 10% de descuento conviene contado por 881.22");
// Sin meses: no truena
m = D.mesesSinIntereses({ precioContado: 12000, precioMeses: 12000, meses: 0, rendimiento: 5, inflacion: 3.5 });
assert.strictEqual(m.sinMeses, true);
assert.strictEqual(m.pago, 0);
assert.strictEqual(m.conviene, "faltan");
finito(m, "meses = 0");
// Falta un precio: no hay veredicto ni cifra de ahorro (antes decía "ahorras $12,000" o "$11,681.22").
for (const [pc, pm] of [[12000, ""], ["", 12000], [0, 12000], [12000, 0], [-5, 12000]]) {
  m = D.mesesSinIntereses({ precioContado: pc, precioMeses: pm, meses: 12, rendimiento: 5, inflacion: 3.5 });
  assert.strictEqual(m.faltanPrecios, true, `faltan precios con ${pc} y ${pm}`);
  assert.strictEqual(m.conviene, "faltan");
  assert.strictEqual(m.ventajaHoy, 0);
  assert.strictEqual(m.alFinal, 0);
  assert.strictEqual(m.sobreprecio, 0);
  finito(m, "msi sin un precio");
}
for (const malo of ["", "abc", -12, NaN, Infinity, null, undefined]) {
  finito(D.mesesSinIntereses({ precioContado: malo, precioMeses: malo, meses: malo, rendimiento: malo, inflacion: malo }), "msi con " + malo);
}
m = D.mesesSinIntereses({ precioContado: 1e15, precioMeses: 1e15, meses: 1e6, rendimiento: 1e6, inflacion: 1e6 });
finito(m, "msi enorme");
assert.strictEqual(m.recortado, true);
assert.strictEqual(m.meses, 480);

// ---------- Préstamo ----------
// $10,000 al 12% anual (1% al mes), 12 meses, sin IVA: pago = 100 / (1 - 1.01^-12) = 888.49.
// Intereses: 888.49 x 12 - 10,000 = 661.85. CAT = 1.01^12 - 1 = 12.68%.
let p = D.prestamo({ monto: 10000, tasaAnual: 12, meses: 12, conIva: false });
cerca(p.pago, 888.49, "pago sin IVA");
cerca(p.totalIntereses, 661.85, "intereses sin IVA");
cerca(p.totalIva, 0, "sin IVA");
cerca(p.cat, 0.126825, "CAT sin comisión = (1 + tasa/12)^12 - 1", 1e-5);
assert.strictEqual(p.tabla.length, 12);
cerca(p.tabla[0].interes, 100, "interés del primer mes");
cerca(p.tabla[0].capital, 788.49, "capital del primer mes");
cerca(p.tabla[11].saldo, 0, "saldo final");
cerca(p.tabla.reduce((s, f) => s + f.capital, 0), 10000, "la suma del capital es el préstamo");

// Con IVA: j = 0.01 x 1.16 = 0.0116; 1.0116^12 = 1.148434, así que pago = 116 / (1 - 1 / 1.148434) = 897.49.
// Primer mes: interés 100, IVA 16, capital 897.49 - 116 = 781.49.
p = D.prestamo({ monto: 10000, tasaAnual: 12, meses: 12, conIva: true });
cerca(p.pago, 897.49, "pago con IVA");
cerca(p.tabla[0].iva, 16, "IVA del primer mes");
cerca(p.tabla[0].capital, 781.49, "capital del primer mes con IVA");
cerca(p.totalIva, p.totalIntereses * 0.16, "IVA = 16% de los intereses");
cerca(p.totalPagado, 10000 + p.totalIntereses + p.totalIva, "total = préstamo + intereses + IVA");
cerca(p.totalPagado, p.pago * 12, "12 pagos iguales");
cerca(p.cat, 0.126825, "el CAT no incluye IVA", 1e-5);

// Ejemplo de la página: $50,000 al 30% anual, 24 meses, con IVA.
// i = 2.5%, j = 2.9%: pago = 50,000 x 0.029 / (1 - 1.029^-24) = 2,920.66.
// Primer mes: interés 1,250, IVA 200, capital 1,470.66. CAT = 1.025^12 - 1 = 34.49%.
p = D.prestamo({ monto: 50000, tasaAnual: 30, meses: 24, conIva: true, comision: 0 });
cerca(p.pago, 2920.66, "pago del ejemplo");
cerca(p.tabla[0].interes, 1250, "interés mes 1");
cerca(p.tabla[0].iva, 200, "IVA mes 1");
cerca(p.tabla[0].capital, 1470.66, "capital mes 1");
cerca(p.totalIntereses, 17323.96, "intereses del ejemplo");
cerca(p.totalIva, 2771.83, "IVA del ejemplo");
cerca(p.totalPagado, 70095.80, "total del ejemplo");
cerca(p.cat, 0.344889, "CAT del ejemplo", 1e-5);
assert.strictEqual(D.porcentaje(p.cat), "34.49%");
cerca(p.tasaConIva, 0.348, "tasa con IVA");
// Con 2% de comisión por apertura: 1,000 de comisión más 160 de IVA, recibes 50,000 - 1,160 = 48,840.
// El CAT se calcula sin IVA (contra 49,000) y sube a 37.38%.
p = D.prestamo({ monto: 50000, tasaAnual: 30, meses: 24, conIva: true, comision: 2 });
cerca(p.recibes, 48840, "recibes con comisión y su IVA");
cerca(p.comisionMonto, 1000, "comisión");
cerca(p.ivaComision, 160, "IVA de la comisión");
assert.strictEqual(D.porcentaje(p.cat), "37.38%");
cerca(p.costoTotal, 17323.96 + 2771.83 + 1000 + 160, "costo total con comisión y su IVA");
// La comisión paga IVA aunque los intereses no (crédito hipotecario): recibes 48,840 igual.
cerca(D.prestamo({ monto: 50000, tasaAnual: 30, meses: 24, conIva: false, comision: 2 }).recibes, 48840, "IVA de comisión sin IVA en intereses");

// Mismo ejemplo a 48 meses (pregunta frecuente): pago = 50,000 x 0.029 / (1 - 1.029^-48) = 1,942.53;
// intereses con IVA = 1,942.53 x 48 - 50,000 = 43,241.23 (a 24 meses eran 20,095.80).
p = D.prestamo({ monto: 50000, tasaAnual: 30, meses: 48, conIva: true });
cerca(p.pago, 1942.53, "pago a 48 meses");
cerca(p.totalIntereses + p.totalIva, 43241.23, "intereses con IVA a 48 meses");
// Tasa 0: pago = monto / n y CAT 0. Con comisión de 5%, el CAT ya no es 0 (recibes 9,500 y pagas 10,000):
// 9,500 = 833.33 x (1 - (1 + r)^-12) / r da r = 0.80% al mes (con r = 0.8% el factor es 11.399, casi 11.4), CAT de unos 10%.
p = D.prestamo({ monto: 10000, tasaAnual: 0, meses: 12 });
cerca(p.pago, 833.33, "tasa 0");
assert.strictEqual(p.cat, 0);
p = D.prestamo({ monto: 10000, tasaAnual: 0, meses: 12, comision: 5 });
assert.ok(p.cat > 0.099 && p.cat < 0.101, "CAT con comisión y tasa 0: " + p.cat);

// TIR: un pago de 110 por 100 recibidos = 10%
cerca(D.tirMensual([110], 100), 0.10, "TIR simple", 1e-9);

// Entradas raras
p = D.prestamo({ monto: -5, tasaAnual: 30, meses: 24 });
assert.strictEqual(p.sinMonto, true);
assert.strictEqual(p.pago, 0);
finito(p, "monto negativo");
p = D.prestamo({ monto: 50000, tasaAnual: 30, meses: 0 });
assert.strictEqual(p.sinMeses, true);
finito(p, "sin meses");
for (const malo of ["", "abc", -1, NaN, Infinity, null, undefined]) {
  finito(D.prestamo({ monto: malo, tasaAnual: malo, meses: malo, comision: malo }), "préstamo con " + malo);
}
p = D.prestamo({ monto: 1e15, tasaAnual: 1e6, meses: 1e6, comision: 1e6 });
finito(p, "préstamo enorme");
assert.strictEqual(p.recortado, true);
assert.strictEqual(p.meses, 480);
assert.strictEqual(p.tabla.length, 480);
assert.ok(p.cat > 0);
cerca(p.tabla[479].saldo, 0, "liquida aun con tasa enorme");

// Estabilidad con tasa alta y plazo largo: con pago fijo, el total debe ser pago x meses (tolerancia de centavos),
// ningún renglón negativo, cada pago igual al pago fijo y el capital debe sumar el préstamo.
// Antes, con 1,000,000 al 1000% a 480 meses salía un total de 9.6e130; con 50,000 al 90% a 480 meses el último pago
// salía en 54,350 en lugar de 4,350.
const sano = (p, msg) => {
  finito(p, msg);
  cerca(p.totalPagado, p.pago * p.meses, msg + ": total = pago x meses");
  cerca(p.tabla.reduce((s, f) => s + f.capital, 0), p.monto, msg + ": el capital suma el préstamo", Math.max(0.01, p.monto * 1e-12));
  for (const f of p.tabla) {
    assert.ok(f.pago >= 0 && f.capital >= 0 && f.interes >= 0 && f.iva >= 0 && f.saldo >= 0, `${msg}: renglón ${f.mes} negativo`);
    assert.ok(f.saldo <= p.monto + 0.01, `${msg}: saldo del mes ${f.mes} mayor que el préstamo`);
    cerca(f.pago, p.pago, `${msg}: pago del mes ${f.mes}`);
  }
  assert.strictEqual(p.tabla[p.meses - 1].saldo, 0, msg + ": termina en 0");
};
for (const [monto, tasa, meses] of [[1e9, 1000, 480], [1e6, 1000, 480], [50000, 90, 480], [50000, 120, 360],
  [50000, 300, 120], [50000, 30, 24], [10000, 0, 12], [10000, 1e-10, 12], [1, 1000, 1], [1e9, 0.01, 480]]) {
  for (const conIva of [true, false]) sano(D.prestamo({ monto, tasaAnual: tasa, meses, conIva }), `${monto} al ${tasa}% a ${meses} meses iva=${conIva}`);
}
// $50,000 al 90% a 480 meses con IVA: i = 7.5%, j = 8.7%; 1.087^-480 es casi 0, así que pago = 50,000 x 0.087 = 4,350.
p = D.prestamo({ monto: 50000, tasaAnual: 90, meses: 480, conIva: true });
cerca(p.pago, 4350, "pago al 90% a 480 meses");
cerca(p.tabla[479].pago, 4350, "el último pago también es 4,350");
cerca(p.totalPagado, 4350 * 480, "total al 90% a 480 meses");
// 1,000% anual sin la deformación: CAT = (1 + 10/12)^12 - 1 = 1,440.77 (144,077%).
p = D.prestamo({ monto: 1e6, tasaAnual: 1000, meses: 480, conIva: true });
cerca(p.cat, Math.pow(1 + 10 / 12, 12) - 1, "CAT al 1000%", 1e-6);

// Porcentajes
assert.strictEqual(D.porcentaje(0.009), "0.90%");
assert.strictEqual(D.porcentaje(NaN), "0.00%");

// ---------- Interés compuesto ----------
// $10,000 al 10% anual por 1 año: capitalización anual 11,000; diaria 10,000 x (1 + 0.1/365)^365 = 11,051.56.
cerca(D.interesCompuesto({ inicial: 10000, tasaAnual: 10, anios: 1, capitalizacion: 1 }).final, 11000, "anual");
cerca(D.interesCompuesto({ inicial: 10000, tasaAnual: 10, anios: 1, capitalizacion: 365 }).final, 11051.56, "diaria");
cerca(D.interesCompuesto({ inicial: 10000, tasaAnual: 12, anios: 1, capitalizacion: 12 }).final, 11268.25, "mensual: 1.01^12");
// Ejemplo de la página: $10,000 + $1,000 al mes, 7% capitalizable cada mes, 10 años.
// (1 + 0.07/12)^120 = 2.009661; 10,000 x 2.009661 + 1,000 x 1.009661 / 0.0058333 = 193,181.42.
r = D.interesCompuesto({ inicial: 10000, aportacion: 1000, tasaAnual: 7, anios: 10, capitalizacion: 12, inflacion: 3 });
cerca(r.final, 193181.42, "saldo final");
cerca(r.aportado, 130000, "aportado");
cerca(r.intereses, 63181.42, "intereses");
cerca(r.realFinal, 193181.42 / Math.pow(1.03, 10), "en pesos de hoy");
cerca(r.efectiva, 0.072290, "tasa efectiva", 1e-6);
cerca(r.aniosDuplicar, 9.93, "regla del 72: se duplica en unos 10 años");
assert.strictEqual(r.tabla.length, 10);
cerca(r.tabla[9].saldo, r.final, "última fila de la tabla");
// Sin interés solo se suma lo que aportas; con años fraccionados la tabla termina en el último mes.
r = D.interesCompuesto({ inicial: 5000, aportacion: 500, tasaAnual: 0, anios: 2.5 });
cerca(r.final, 5000 + 500 * 30, "tasa 0");
assert.strictEqual(r.tabla.length, 3);
assert.strictEqual(r.tabla[2].anio, 2.5);
assert.ok(D.interesCompuesto({ inicial: 0, aportacion: 0, tasaAnual: 5, anios: 3 }).sinDatos);
assert.ok(D.interesCompuesto({ inicial: 1e12, tasaAnual: 5, anios: 3 }).recortado);
finito(D.interesCompuesto({ inicial: "abc", aportacion: -5, tasaAnual: 1e9, anios: 1e9, capitalizacion: 7 }), "entradas basura");
finito(D.interesCompuesto({ inicial: 1e9, aportacion: 1e9, tasaAnual: 100, anios: 60, capitalizacion: 365 }), "máximos");

// ---------- Crédito automotriz ----------
// Ejemplo de la página: auto de $350,000, 20% de enganche, 15% anual sin IVA, 48 meses, 2% de comisión.
// Crédito 280,000. j = 0.15/12 x 1.16 = 0.0145; pago = 280,000 x 0.0145 / (1 - 1.0145^-48) = 8,137.47.
r = D.creditoAutomotriz({ precio: 350000, enganche: 20, tasaAnual: 15, meses: 48, comision: 2 });
cerca(r.engancheMonto, 70000, "enganche");
cerca(r.credito, 280000, "crédito");
cerca(r.pago, 8137.47, "pago mensual");
cerca(r.totalPagado, 390598.70, "total de pagos");
cerca(r.totalIntereses, 95343.71, "intereses");
cerca(r.totalIva, 15254.99, "IVA de los intereses");
cerca(r.comisionMonto, 5600, "comisión 2%");
cerca(r.ivaComision, 896, "IVA de la comisión");
cerca(r.alInicio, 76496, "al inicio: enganche, comisión e IVA");
cerca(r.costoAuto, 467094.70, "el auto te cuesta en total");
cerca(r.cat, 0.1734, "CAT estimado con comisión", 0.0001);
cerca(D.creditoAutomotriz({ precio: 350000, enganche: 20, tasaAnual: 15, meses: 48 }).cat, 0.1608, "CAT sin comisión", 0.0001);
assert.ok(D.creditoAutomotriz({ precio: 350000, enganche: 100, tasaAnual: 15, meses: 48 }).sinCredito, "enganche de 100%");
assert.ok(D.creditoAutomotriz({ precio: 0, enganche: 20, tasaAnual: 15, meses: 48 }).sinPrecio);
assert.ok(D.creditoAutomotriz({ precio: 350000, enganche: 150, tasaAnual: 15, meses: 48 }).recortado);
finito(D.creditoAutomotriz({ precio: "x", enganche: -3, tasaAnual: 1e6, meses: 1e6, comision: 1e3 }), "auto basura");

// ---------- Tarjeta de crédito: pago mínimo ----------
// Regla de Banxico (Circular 13/2011, numeral 2.1): el mayor entre 1.5% del saldo + intereses con IVA y 1.25% de la línea.
assert.strictEqual(D.DATOS.tarjeta.pctSaldo, 0.015);
assert.strictEqual(D.DATOS.tarjeta.pctLinea, 0.0125);
// Ejemplo de la página: debes $30,000, línea de $50,000, 45% anual sin IVA, pago fijo de $2,000.
// Mes 1: interés 30,000 x 0.45 / 12 = 1,125; IVA 180; mínimo = 450 + 1,305 = 1,755 (1.25% de 50,000 = 625 es menor).
// Totales calculados aparte, mes por mes, con un script en Python.
r = D.pagoMinimoTarjeta({ saldo: 30000, linea: 50000, tasaAnual: 45, pagoFijo: 2000 });
cerca(r.primerMinimo, 1755, "primer pago mínimo");
cerca(r.minimo.primerPago, 1755, "primer pago de la simulación");
cerca(r.fijoMinimoUtil, 1305, "interés con IVA del primer mes");
assert.strictEqual(r.minimo.meses, 101, "101 meses pagando el mínimo");
cerca(r.minimo.costo, 65309.67, "intereses con IVA pagando el mínimo");
cerca(r.minimo.totalPagado, 95309.67, "total pagado con el mínimo");
assert.strictEqual(r.fijo.meses, 25, "25 meses con $2,000 fijos");
cerca(r.fijo.costo, 19652.92, "intereses con IVA con pago fijo");
cerca(r.fijo.totalPagado, 49652.92, "total pagado con pago fijo");
cerca(r.ahorro, 45656.75, "ahorro con el pago fijo");
assert.strictEqual(r.mesesMenos, 76);
cerca(r.minimo.totalPagado - r.minimo.costo, 30000, "lo pagado menos intereses es la deuda");
assert.strictEqual(r.minimo.porAnio[r.minimo.porAnio.length - 1].saldo, 0, "la tabla termina en cero");
// Línea chica: manda el 1.25% de la línea. Debes 10,000 con línea de 100,000 al 0%: mínimo 1,250, 8 meses.
r = D.pagoMinimoTarjeta({ saldo: 10000, linea: 100000, tasaAnual: 0 });
cerca(r.primerMinimo, 1250, "1.25% de la línea");
assert.strictEqual(r.minimo.meses, 8);
cerca(r.minimo.costo, 0, "sin tasa no hay intereses");
// Sin IVA: interés 1,125 y mínimo 1,575.
cerca(D.pagoMinimoTarjeta({ saldo: 30000, linea: 50000, tasaAnual: 45, conIva: false }).primerMinimo, 1575, "sin IVA");
// Pago fijo que no cubre los intereses: nunca terminas.
r = D.pagoMinimoTarjeta({ saldo: 30000, linea: 50000, tasaAnual: 45, pagoFijo: 1000 });
assert.ok(r.fijo.nunca, "1,000 no cubre 1,305 de intereses con IVA");
assert.strictEqual(r.ahorro, 0);
// Sin línea: se usa la deuda como línea y se avisa.
r = D.pagoMinimoTarjeta({ saldo: 30000, tasaAnual: 45 });
assert.ok(r.lineaAjustada);
assert.strictEqual(r.linea, 30000);
assert.strictEqual(r.fijo, null, "sin pago fijo no hay comparación");
assert.ok(D.pagoMinimoTarjeta({ saldo: 0, tasaAnual: 45 }).sinSaldo);
assert.ok(D.pagoMinimoTarjeta({ saldo: 1e12, tasaAnual: 45 }).recortado);
finito(D.pagoMinimoTarjeta({ saldo: "x", linea: -5, tasaAnual: 1e9, pagoFijo: "abc" }), "tarjeta basura");
finito(D.pagoMinimoTarjeta({ saldo: 1e9, linea: 1e9, tasaAnual: 300, pagoFijo: 1e9 }), "tarjeta máximos");

// ---------- Remesas ----------
assert.strictEqual(D.DATOS.remesas.impuestoEeuu, 0.01, "impuesto de 1% de EE. UU. a envíos en efectivo");
// Ejemplo de la página: 400 dólares, referencia 18.00. A: comisión 2.99, paga 17.80. B: sin comisión, paga 17.50.
// A: llega 400 x 17.80 = 7,120; margen 7,200 - 7,120 = 80 (1.11%); comisión 2.99 x 18 = 53.82; costo 133.82 (1.86%).
// B: llega 7,000; margen 200 (2.78%); costo 200. A conviene por 66.18.
const rc = D.compararRemesas({ dolares: 400, tipoReferencia: 18 }, { comision: 2.99, tipoOfrecido: 17.8 }, { comision: 0, tipoOfrecido: 17.5 });
cerca(rc.a.recibe, 7120, "A: llegan");
cerca(rc.a.margen, 80, "A: margen");
cerca(rc.a.margenPct, 0.0111, "A: margen %", 0.0001);
cerca(rc.a.comisionPesos, 53.82, "A: comisión en pesos");
cerca(rc.a.costo, 133.82, "A: costo");
cerca(rc.a.costoPct, 0.0186, "A: costo %", 0.0001);
cerca(rc.b.recibe, 7000, "B: llegan");
cerca(rc.b.costo, 200, "B: costo");
cerca(rc.b.costoPct, 0.0278, "B: costo %", 0.0001);
assert.strictEqual(rc.mejor, "a");
cerca(rc.diferencia, 66.18, "diferencia");
// En efectivo: 1% de 400 = 4 dólares (72 pesos); costo de A = 205.82 (2.86%); quien envía paga 406.99 dólares.
r = D.remesa({ dolares: 400, comision: 2.99, tipoReferencia: 18, tipoOfrecido: 17.8, efectivo: true });
cerca(r.impuesto, 4, "impuesto en dólares");
cerca(r.impuestoPesos, 72, "impuesto en pesos");
cerca(r.costo, 205.82, "costo con impuesto");
cerca(r.costoPct, 0.0286, "costo % con impuesto", 0.0001);
cerca(r.pagaUsd, 406.99, "paga quien envía");
cerca(r.recibe, 7120, "el impuesto no cambia lo que llega");
assert.strictEqual(D.remesa({ dolares: 400, tipoReferencia: 18, tipoOfrecido: 17.8, efectivo: "si" }).impuesto, 0, "solo true activa el impuesto");
// Paga más que la referencia: margen negativo y aviso.
r = D.remesa({ dolares: 100, tipoReferencia: 18, tipoOfrecido: 18.2 });
cerca(r.margen, -20, "margen negativo");
assert.ok(r.ofreceMasQueReferencia);
assert.strictEqual(D.compararRemesas({ dolares: 0, tipoReferencia: 18 }, { tipoOfrecido: 17 }, { tipoOfrecido: 17 }).mejor, "faltan");
assert.strictEqual(D.compararRemesas({ dolares: 100, tipoReferencia: 18 }, { tipoOfrecido: 17 }, { tipoOfrecido: 17 }).mejor, "igual");
assert.ok(D.remesa({ dolares: 1e12, tipoReferencia: 18, tipoOfrecido: 17 }).recortado);
finito(D.remesa({ dolares: "x", comision: -1, tipoReferencia: 0, tipoOfrecido: 1e9, efectivo: true }), "remesa basura");

// Las páginas muestran los ejemplos calculados aquí.
{
  const fs = require("fs"), path = require("path");
  const tar = fs.readFileSync(path.join(__dirname, "../dinero/tarjeta-de-credito-pago-minimo/index.html"), "utf8");
  for (const t of ["$1,755", "101 meses", "$65,309.67", "$95,309.67", "25 meses", "$19,652.92", "$45,656.75", "1.25%", "13/2011"])
    assert.ok(tar.includes(t), `tarjeta: falta ${t}`);
  const rem = fs.readFileSync(path.join(__dirname, "../dinero/remesas/index.html"), "utf8");
  for (const t of ["$7,120.00", "$133.82, 1.86%", "$7,000.00", "$200, 2.78%", "$66.18", "$205.82 (2.86%)", "qqed.profeco.gob.mx"])
    assert.ok(rem.includes(t), `remesas: falta ${t}`);
}

console.log("Todas las pruebas de dinero pasaron");
