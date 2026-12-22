import { Compra, Credito, Data, Deuda, Gasto, Tarjeta, YM } from './types';

const MESES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const MESES_LARGOS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- Fechas ----------

export const pad = (n: number) => String(n).padStart(2, '0');

export const hoyStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const esFechaValida = (s: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  return m >= 1 && m <= 12 && d >= 1 && d <= diasEnMes(`${y}-${pad(m)}`);
};

export const ymOf = (fecha: string): YM => fecha.slice(0, 7);
export const diaOf = (fecha: string) => Number(fecha.slice(8, 10));

export const ymAdd = (ym: YM, n: number): YM => {
  const [y, m] = ym.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${pad((t % 12) + 1)}`;
};

export const ymDiff = (a: YM, b: YM) => {
  const [ya, ma] = a.split('-').map(Number);
  const [yb, mb] = b.split('-').map(Number);
  return ya * 12 + ma - (yb * 12 + mb);
};

export const diasEnMes = (ym: YM) => {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m, 0).getDate();
};

export const ymLabel = (ym: YM) => {
  const [y, m] = ym.split('-').map(Number);
  return `${MESES[m - 1]} ${y}`;
};

export const ymLabelLargo = (ym: YM) => {
  const [y, m] = ym.split('-').map(Number);
  return `${MESES_LARGOS[m - 1]} ${y}`;
};

// Día real en ese mes (ej. día 31 en febrero = 28/29)
export const diaReal = (ym: YM, dia: number) => Math.min(dia, diasEnMes(ym));

export const fechaLabel = (ym: YM, dia: number) => {
  const [, m] = ym.split('-').map(Number);
  return `${diaReal(ym, dia)} ${MESES[m - 1]}`;
};

// ---------- Dinero ----------

export const money = (n: number) => {
  const neg = n < 0;
  const abs = Math.abs(Math.round(n * 100) / 100);
  const [ent, dec] = abs.toFixed(2).split('.');
  const conComas = ent.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${neg ? '-' : ''}$${conComas}${dec === '00' ? '' : '.' + dec}`;
};

export const parseNum = (s: string) => {
  const n = Number(String(s).replace(/[$,\s]/g, ''));
  return isFinite(n) ? n : NaN;
};

// ---------- Tarjetas ----------

// Mes del corte en el que cae una compra hecha en `fecha`
export const corteDeCompra = (t: Tarjeta, fecha: string): YM => {
  const ym = ymOf(fecha);
  return diaOf(fecha) > diaReal(ym, t.diaCorte) ? ymAdd(ym, 1) : ym;
};

// Mes en que se paga un corte
export const pagoDeCorte = (t: Tarjeta, corte: YM): YM =>
  t.diaPago > t.diaCorte ? corte : ymAdd(corte, 1);

export const primerPagoDeCompra = (t: Tarjeta, fecha: string): YM =>
  pagoDeCorte(t, corteDeCompra(t, fecha));

// Próximo mes de pago pendiente de una tarjeta o crédito
export const proximoPagoYM = (data: Data, t: { id: string; diaPago: number }, hoy = hoyStr()): YM => {
  const ym = ymOf(hoy);
  let m = diaOf(hoy) > diaReal(ym, t.diaPago) ? ymAdd(ym, 1) : ym;
  for (let i = 0; i < 24 && data.pagados[`${t.id}|${m}`]; i++) m = ymAdd(m, 1);
  return m;
};

// Algo que se paga en mensualidades a partir de un mes
type Plazo = { meses: number; primerPago: YM };

export const mensualidad = (c: Compra) => c.montoTotal / c.meses;

export const cuotaEnMes = (c: Compra, ym: YM) => {
  const i = ymDiff(ym, c.primerPago);
  if (c.recurrente) return i >= 0 ? c.montoTotal : 0;
  return i >= 0 && i < c.meses ? mensualidad(c) : 0;
};

// Número de mensualidad (1..meses) que toca en `ym`, o 0 si no aplica
export const numCuota = (c: Plazo, ym: YM) => {
  const i = ymDiff(ym, c.primerPago);
  return i >= 0 && i < c.meses ? i + 1 : 0;
};

// Mensualidades que faltan contando desde `desde` (inclusive)
export const restantes = (c: Plazo, desde: YM) =>
  Math.max(0, Math.min(c.meses, c.meses - ymDiff(desde, c.primerPago)));

export const ultimoPago = (c: Plazo): YM => ymAdd(c.primerPago, c.meses - 1);

export const comprasDe = (data: Data, tarjetaId: string) =>
  data.compras.filter((c) => c.tarjetaId === tarjetaId);

// Compras con fin (contado o MSI), sin los cargos fijos mensuales
export const comprasConPlazo = (data: Data, tarjetaId: string) =>
  comprasDe(data, tarjetaId).filter((c) => !c.recurrente);

export const cargosFijos = (data: Data, tarjetaId: string) =>
  comprasDe(data, tarjetaId).filter((c) => c.recurrente);

// Primer mes de pago de un cargo que se hace cada mes el día `dia`. Parte del cargo del
// mes pasado: si se cobró después del corte, todavía cae en el próximo pago.
export const primerPagoDeCargo = (t: Tarjeta, dia: number, hoy = hoyStr()) => {
  const ym = ymAdd(ymOf(hoy), -1);
  return primerPagoDeCompra(t, `${ym}-${pad(diaReal(ym, dia))}`);
};

export const pagoTarjetaEnMes = (data: Data, t: Tarjeta, ym: YM) =>
  comprasDe(data, t.id).reduce((s, c) => s + cuotaEnMes(c, ym), 0);

export const saldoPendienteCompra = (data: Data, c: Compra) => {
  const t = data.tarjetas.find((x) => x.id === c.tarjetaId);
  // Un cargo fijo no es deuda acumulada: solo pesa en el pago de cada mes
  if (!t || c.recurrente) return 0;
  return restantes(c, proximoPagoYM(data, t)) * mensualidad(c);
};

export const saldoTarjeta = (data: Data, t: Tarjeta) =>
  comprasDe(data, t.id).reduce((s, c) => s + saldoPendienteCompra(data, c), 0);

// ---------- Créditos ----------

// Los pagos de más reducen el saldo y acortan el plazo; la mensualidad no cambia.

const sumaExtras = (c: Credito, ym?: YM) =>
  (c.extras ?? []).filter((e) => ym === undefined || e.ym === ym).reduce((s, e) => s + e.monto, 0);

export const saldoCredito = (data: Data, c: Credito) =>
  Math.max(0, restantes(c, proximoPagoYM(data, c)) * c.mensualidad - sumaExtras(c));

export const mesesFaltanCredito = (data: Data, c: Credito) => Math.ceil(saldoCredito(data, c) / c.mensualidad - 1e-9);

export const finCredito = (data: Data, c: Credito): YM | null => {
  const n = mesesFaltanCredito(data, c);
  return n > 0 ? ymAdd(proximoPagoYM(data, c), n - 1) : null;
};

export const pagoCreditoEnMes = (data: Data, c: Credito, ym: YM) => {
  const prox = proximoPagoYM(data, c);
  const k = ymDiff(ym, prox);
  // Meses ya pagados: la mensualidad del plan más lo que se haya pagado de más ese mes
  if (k < 0) return numCuota(c, ym) > 0 ? c.mensualidad + sumaExtras(c, ym) : 0;
  const saldo = saldoCredito(data, c);
  const n = mesesFaltanCredito(data, c);
  if (k >= n) return 0;
  return k === n - 1 ? saldo - (n - 1) * c.mensualidad : c.mensualidad;
};

export const avanceCredito = (data: Data, c: Credito) => 1 - saldoCredito(data, c) / (c.meses * c.mensualidad);

export const esPropia = (t: Tarjeta) => t.titular.trim().toLowerCase() === 'yo' || !t.titular.trim();

// ---------- Deudas ----------

export const abonado = (d: Deuda) => d.abonos.reduce((s, a) => s + a.monto, 0);
export const saldoDeuda = (d: Deuda) => Math.max(0, d.monto - abonado(d));

// ---------- Quincenas ----------
// Q1 de un mes: cobras el 15, cubre lo que vence del 15 al fin de mes.
// Q2 de un mes: cobras el último día, cubre lo que vence del 1 al 14 del mes siguiente.

export interface Quincena {
  ym: YM;
  q: 1 | 2;
}

export const quincenaActual = (hoy = hoyStr()): Quincena => {
  const ym = ymOf(hoy);
  const d = diaOf(hoy);
  if (d < 15) return { ym: ymAdd(ym, -1), q: 2 };
  if (d < diasEnMes(ym)) return { ym, q: 1 };
  return { ym, q: 2 };
};

export const siguienteQuincena = (q: Quincena): Quincena =>
  q.q === 1 ? { ym: q.ym, q: 2 } : { ym: ymAdd(q.ym, 1), q: 1 };

export const quincenaLabel = (q: Quincena) =>
  q.q === 1 ? `Quincena 15 ${ymLabel(q.ym)}` : `Quincena ${diasEnMes(q.ym)} ${ymLabel(q.ym)}`;

// Quincena que cubre un pago con vencimiento en día `dia` del mes `ym`
export const quincenaQueCubre = (ym: YM, dia: number): Quincena =>
  dia >= 15 ? { ym, q: 1 } : { ym: ymAdd(ym, -1), q: 2 };

const mismaQ = (a: Quincena, b: Quincena) => a.ym === b.ym && a.q === b.q;

export const anteriorQuincena = (q: Quincena): Quincena =>
  q.q === 2 ? { ym: q.ym, q: 1 } : { ym: ymAdd(q.ym, -1), q: 2 };

export interface LineaQuincena {
  tipo: 'tarjeta' | 'credito' | 'gasto' | 'deuda';
  nombre: string;
  detalle: string;
  monto: number;
  color?: string;
}

export const desgloseQuincena = (data: Data, q: Quincena) => {
  const lineas: LineaQuincena[] = [];

  // Pagos de tarjeta que vencen en el periodo de esta quincena
  for (const t of data.tarjetas) {
    // Lo que se aparta por quincena va en su propia línea, no dentro del pago de la tarjeta
    const porQ = comprasDe(data, t.id).filter((c) => c.porQuincena);
    for (const c of porQ) {
      if (cuotaEnMes(c, ymAdd(q.ym, 1)) === 0) continue;
      lineas.push({
        tipo: 'tarjeta',
        nombre: c.descripcion,
        detalle: `Se paga con ${t.nombre} · varía`,
        monto: c.montoTotal / 2,
        color: t.color,
      });
    }

    for (const ym of [q.ym, ymAdd(q.ym, 1)]) {
      const cubre = quincenaQueCubre(ym, t.diaPago);
      const toca = mismaQ(cubre, q) || (!!t.dividir && mismaQ(anteriorQuincena(cubre), q));
      const monto = pagoTarjetaEnMes(data, t, ym) - porQ.reduce((s, c) => s + cuotaEnMes(c, ym), 0);
      if (!toca || monto <= 0) continue;
      lineas.push({
        tipo: 'tarjeta',
        nombre: t.nombre,
        detalle: `Vence ${fechaLabel(ym, t.diaPago)}${esPropia(t) ? '' : ` · de ${t.titular}`}${t.dividir ? ' · mitad' : ''}${
          data.pagados[`${t.id}|${ym}`] ? ' · pagado ✓' : ''
        }`,
        monto: t.dividir ? monto / 2 : monto,
        color: t.color,
      });
    }
  }

  for (const c of data.creditos) {
    for (const ym of [q.ym, ymAdd(q.ym, 1)]) {
      const cubre = quincenaQueCubre(ym, c.diaPago);
      // Dividido: la quincena que cubre el pago y la anterior ponen la mitad cada una
      const toca = mismaQ(cubre, q) || (!!c.dividir && mismaQ(anteriorQuincena(cubre), q));
      const monto = pagoCreditoEnMes(data, c, ym);
      if (!toca || monto <= 0) continue;
      lineas.push({
        tipo: 'credito',
        nombre: c.nombre,
        detalle: `Vence ${fechaLabel(ym, c.diaPago)}${c.dividir ? ' · mitad' : ''}${
          data.pagados[`${c.id}|${ym}`] ? ' · pagado ✓' : ''
        }`,
        monto: c.dividir ? monto / 2 : monto,
        color: c.color,
      });
    }
  }

  for (const g of data.gastos) {
    if (g.quincena === 'ambas' || g.quincena === q.q) {
      lineas.push({ tipo: 'gasto', nombre: g.nombre, detalle: 'Gasto fijo / apartado', monto: g.monto });
    }
  }

  for (const d of data.deudas) {
    const saldo = saldoDeuda(d);
    if (d.abonoQuincenal > 0 && saldo > 0) {
      lineas.push({
        tipo: 'deuda',
        nombre: `Abono a ${d.persona}`,
        detalle: d.descripcion,
        monto: Math.min(d.abonoQuincenal, saldo),
      });
    }
  }

  const ingreso = data.salario / 2;
  const egresos = lineas.reduce((s, l) => s + l.monto, 0);
  return { ingreso, lineas, egresos, sobra: ingreso - egresos };
};

// ---------- Proyección ----------

export const proyeccion = (data: Data, meses = 12) => {
  const inicio = ymOf(hoyStr());
  const out: {
    ym: YM;
    total: number;
    porTarjeta: { t: Tarjeta; monto: number }[];
    porCredito: { c: Credito; monto: number }[];
  }[] = [];
  for (let i = 0; i < meses; i++) {
    const ym = ymAdd(inicio, i);
    const porTarjeta = data.tarjetas
      .map((t) => ({ t, monto: pagoTarjetaEnMes(data, t, ym) }))
      .filter((x) => x.monto > 0);
    const porCredito = data.creditos
      .map((c) => ({ c, monto: pagoCreditoEnMes(data, c, ym) }))
      .filter((x) => x.monto > 0);
    const total = porTarjeta.reduce((s, x) => s + x.monto, 0) + porCredito.reduce((s, x) => s + x.monto, 0);
    out.push({ ym, porTarjeta, porCredito, total });
  }
  return out;
};

export const gastosFijosMes = (gastos: Gasto[]) =>
  gastos.reduce((s, g) => s + (g.quincena === 'ambas' ? g.monto * 2 : g.monto), 0);
