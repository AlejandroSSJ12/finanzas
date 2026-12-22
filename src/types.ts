// Mes en formato 'YYYY-MM'
export type YM = string;

export interface Tarjeta {
  id: string;
  nombre: string;
  diaCorte: number;
  diaPago: number;
  // "Yo" si es tuya; otro nombre (ej. "Mamá") si es de alguien a quien le pagas
  titular: string;
  color: string;
  // true = el pago se aparta mitad y mitad en las dos quincenas antes del pago
  dividir?: boolean;
}

export interface Compra {
  id: string;
  tarjetaId: string;
  descripcion: string;
  montoTotal: number;
  meses: number; // 1 = una sola exhibición
  primerPago: YM; // mes en que se paga la primera mensualidad
  fecha?: string; // 'YYYY-MM-DD' si se registró como compra nueva
  // Cargo fijo mensual sin fin (Totalplay, gym…): montoTotal es lo que se carga cada mes
  recurrente?: boolean;
  diaCargo?: number;
  // Cargo sin día fijo (casetas, TAG): se apartan montoTotal/2 cada quincena
  porQuincena?: boolean;
}

// Crédito con mensualidad fija (carro, préstamo personal, etc.)
export interface Credito {
  id: string;
  nombre: string;
  mensualidad: number;
  meses: number; // mensualidades totales
  primerPago: YM;
  diaPago: number;
  color: string;
  // true = la mensualidad se aparta mitad y mitad en las dos quincenas antes del pago
  dividir?: boolean;
  // Pagos de más (o de menos, negativos) sobre el plan de mensualidades.
  // ym = mes del pago en que se hizo; '' = ajuste del saldo al capturar el crédito.
  extras?: { id: string; ym: YM; monto: number }[];
  total?: number; // costo total capturado (para editar)
}

export type QuincenaSel = 1 | 2 | 'ambas';

export interface Gasto {
  id: string;
  nombre: string;
  monto: number;
  quincena: QuincenaSel;
}

export interface Abono {
  id: string;
  fecha: string;
  monto: number;
}

export interface Deuda {
  id: string;
  persona: string;
  descripcion: string;
  monto: number;
  abonoQuincenal: number; // cuánto apartas cada quincena (0 = nada fijo)
  abonos: Abono[];
}

export interface Data {
  version: 1;
  salario: number;
  tarjetas: Tarjeta[];
  compras: Compra[];
  creditos: Credito[];
  gastos: Gasto[];
  deudas: Deuda[];
  // clave `${tarjetaId o creditoId}|${YM}` = pago del mes marcado como hecho
  pagados: Record<string, boolean>;
}

export const DATA_VACIA: Data = {
  version: 1,
  salario: 28000,
  tarjetas: [],
  compras: [],
  creditos: [],
  gastos: [],
  deudas: [],
  pagados: {},
};
