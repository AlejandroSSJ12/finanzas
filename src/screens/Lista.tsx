import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { CompraForm, CreditoForm, DeudaForm } from '../forms';
import {
  esPropia,
  finCredito,
  mensualidad,
  mesesFaltanCredito,
  money,
  proximoPagoYM,
  restantes,
  saldoCredito,
  saldoDeuda,
  ultimoPago,
  ymLabel,
} from '../logic';
import { useStore } from '../store';
import { Compra, Credito, Deuda } from '../types';
import { C, Card, Dot, Empty, H, Row, Segmented, Sub, T, Title } from '../ui';

type Orden = 'termina' | 'saldo' | 'mensual';

interface Item {
  key: string;
  nombre: string;
  origen: string;
  color: string;
  saldo: number;
  mensual: number; // 0 si no tiene pago fijo
  faltan: number | null; // meses, null si no se sabe
  termina: string | null; // 'YYYY-MM'
  abrir: () => void;
}

export default function Lista() {
  const { data } = useStore();
  const [orden, setOrden] = useState<Orden>('termina');
  const [compra, setCompra] = useState<Compra | undefined>();
  const [credito, setCredito] = useState<Credito | undefined>();
  const [deuda, setDeuda] = useState<Deuda | undefined>();

  const items: Item[] = [];

  for (const c of data.compras) {
    if (c.recurrente) continue;
    const t = data.tarjetas.find((x) => x.id === c.tarjetaId);
    if (!t) continue;
    const r = restantes(c, proximoPagoYM(data, t));
    if (r === 0) continue;
    items.push({
      key: c.id,
      nombre: c.descripcion,
      origen: `${t.nombre}${esPropia(t) ? '' : ` · de ${t.titular}`}${c.meses > 1 ? ` · ${c.meses} MSI` : ''}`,
      color: t.color,
      saldo: r * mensualidad(c),
      mensual: mensualidad(c),
      faltan: r,
      termina: ultimoPago(c),
      abrir: () => setCompra(c),
    });
  }

  for (const c of data.creditos) {
    const saldo = saldoCredito(data, c);
    if (saldo === 0) continue;
    items.push({
      key: c.id,
      nombre: c.nombre,
      origen: 'Crédito',
      color: c.color,
      saldo,
      mensual: c.mensualidad,
      faltan: mesesFaltanCredito(data, c),
      termina: finCredito(data, c),
      abrir: () => setCredito(c),
    });
  }

  for (const d of data.deudas) {
    const saldo = saldoDeuda(d);
    if (saldo === 0) continue;
    const mensual = d.abonoQuincenal * 2;
    items.push({
      key: d.id,
      nombre: d.descripcion || 'Préstamo',
      origen: `Le debes a ${d.persona}`,
      color: C.yellow,
      saldo,
      mensual,
      faltan: mensual > 0 ? Math.ceil(saldo / mensual) : null,
      termina: null,
      abrir: () => setDeuda(d),
    });
  }

  items.sort((a, b) => {
    if (orden === 'saldo') return b.saldo - a.saldo;
    if (orden === 'mensual') return b.mensual - a.mensual;
    // Sin fecha al final
    return (a.faltan ?? 9999) - (b.faltan ?? 9999);
  });

  const fijos = data.compras
    .filter((c) => c.recurrente)
    .map((c) => ({ c, t: data.tarjetas.find((x) => x.id === c.tarjetaId) }))
    .filter((x) => x.t);

  const totalSaldo = items.reduce((s, i) => s + i.saldo, 0);
  const totalMensual = items.reduce((s, i) => s + i.mensual, 0);
  const totalFijos = fijos.reduce((s, x) => s + x.c.montoTotal, 0);

  return (
    <View>
      <Title>Todo lo que debes</Title>

      <Row style={{ gap: 12 }}>
        <Card style={{ flex: 1 }}>
          <Sub>Saldo total</Sub>
          <H>{money(totalSaldo)}</H>
        </Card>
        <Card style={{ flex: 1 }}>
          <Sub>Al mes</Sub>
          <H>{money(totalMensual + totalFijos)}</H>
          {totalFijos > 0 && <Sub>{money(totalFijos)} de cargos fijos</Sub>}
        </Card>
      </Row>

      <Segmented
        label="Ordenar por"
        options={[
          { label: 'Termina antes', value: 'termina' },
          { label: 'Mayor saldo', value: 'saldo' },
          { label: 'Mayor pago', value: 'mensual' },
        ]}
        value={orden}
        onChange={setOrden}
      />

      {items.length === 0 && <Empty>No debes nada. 🎉</Empty>}
      {items.map((i) => (
        <Pressable key={i.key} onPress={i.abrir}>
          <Card>
            <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Row style={{ flex: 1, alignItems: 'flex-start' }}>
                <View style={{ marginTop: 5 }}>
                  <Dot color={i.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <T style={{ fontWeight: '700' }}>{i.nombre}</T>
                  <Sub>{i.origen}</Sub>
                  <Sub>
                    {i.faltan !== null ? `Faltan ${i.faltan} ${i.faltan === 1 ? 'mes' : 'meses'}` : 'Sin abono fijo'}
                    {i.termina ? ` · termina ${ymLabel(i.termina)}` : ''}
                  </Sub>
                </View>
              </Row>
              <View style={{ alignItems: 'flex-end' }}>
                <T style={{ fontWeight: '700' }}>{money(i.saldo)}</T>
                {i.mensual > 0 && <Sub>{money(i.mensual)}/mes</Sub>}
              </View>
            </Row>
          </Card>
        </Pressable>
      ))}

      {fijos.length > 0 && (
        <>
          <H>Cargos fijos</H>
          <View style={{ height: 10 }} />
          {fijos.map(({ c, t }) => (
            <Pressable key={c.id} onPress={() => setCompra(c)}>
              <Card>
                <Row style={{ justifyContent: 'space-between' }}>
                  <Row style={{ flex: 1 }}>
                    <Dot color={t!.color} />
                    <View style={{ flex: 1 }}>
                      <T style={{ fontWeight: '700' }}>{c.descripcion}</T>
                      <Sub>
                        {t!.nombre} · {c.porQuincena ? `${money(c.montoTotal / 2)} por quincena` : `día ${c.diaCargo}`}
                      </Sub>
                    </View>
                  </Row>
                  <T style={{ fontWeight: '700' }}>{money(c.montoTotal)}/mes</T>
                </Row>
              </Card>
            </Pressable>
          ))}
        </>
      )}

      <CompraForm visible={!!compra} compra={compra} onClose={() => setCompra(undefined)} />
      <CreditoForm visible={!!credito} credito={credito} onClose={() => setCredito(undefined)} />
      <DeudaForm visible={!!deuda} deuda={deuda} onClose={() => setDeuda(undefined)} />
    </View>
  );
}
