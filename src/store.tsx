import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Data, DATA_VACIA } from './types';

const KEY = 'finanzas-data-v1';

interface Store {
  data: Data;
  listo: boolean;
  update: (fn: (d: Data) => Data) => void;
  reemplazar: (d: Data) => void;
}

const Ctx = createContext<Store | null>(null);

export const normalizar = (raw: any): Data => ({
  ...DATA_VACIA,
  ...raw,
  tarjetas: raw?.tarjetas ?? [],
  compras: raw?.compras ?? [],
  creditos: raw?.creditos ?? [],
  gastos: raw?.gastos ?? [],
  deudas: (raw?.deudas ?? []).map((d: any) => ({ abonoQuincenal: 0, abonos: [], ...d })),
  pagados: raw?.pagados ?? {},
  version: 1,
});

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Data>(DATA_VACIA);
  const [listo, setListo] = useState(false);
  const cargado = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((s) => {
        if (s) setData(normalizar(JSON.parse(s)));
      })
      .catch(() => {})
      .finally(() => {
        cargado.current = true;
        setListo(true);
      });
  }, []);

  useEffect(() => {
    if (cargado.current) AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {});
  }, [data]);

  const value: Store = {
    data,
    listo,
    update: (fn) => setData((d) => fn(d)),
    reemplazar: (d) => setData(d),
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore fuera de StoreProvider');
  return s;
};
