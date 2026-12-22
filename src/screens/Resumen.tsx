import React from 'react';
import { Pressable, View } from 'react-native';
import {
  desgloseQuincena,
  diaReal,
  esPropia,
  fechaLabel,
  money,
  mesesFaltanCredito,
  pad,
  pagoCreditoEnMes,
  pagoTarjetaEnMes,
  proximoPagoYM,
  Quincena,
  quincenaActual,
  quincenaLabel,
  saldoCredito,
  saldoDeuda,
  saldoTarjeta,
  siguienteQuincena,
} from '../logic';
import { useStore } from '../store';
import { C, Card, Dot, Empty, H, Row, s, Sub, T, Title } from '../ui';

function QuincenaCard({ q, actual }: { q: Quincena; actual?: boolean }) {
  const { data } = useStore();
  const { ingreso, lineas, egresos, sobra } = desgloseQuincena(data, q);
  return (
    <Card style={actual ? { borderColor: C.accent } : undefined}>
      <Row style={{ justifyContent: 'space-between' }}>
        <H>{quincenaLabel(q)}</H>
        {actual && <Sub style={{ color: C.accent }}>actual</Sub>}
      </Row>
      <Row style={{ justifyContent: 'space-between', marginTop: 8 }}>
        <Sub>Ingreso</Sub>
        <T style={{ color: C.green }}>{money(ingreso)}</T>
      </Row>
      <View style={s.divider} />
      {lineas.length === 0 && <Sub>Sin pagos ni apartados en esta quincena.</Sub>}
      {lineas.map((l, i) => (
        <Row key={i} style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <Row style={{ flex: 1 }}>
            <Dot color={l.color ?? (l.tipo === 'deuda' ? C.yellow : C.sub)} />
            <View style={{ flex: 1 }}>
              <T>{l.nombre}</T>
              <Sub>{l.detalle}</Sub>
            </View>
          </Row>
          <T>-{money(l.monto)}</T>
        </Row>
      ))}
      <View style={s.divider} />
      <Row style={{ justifyContent: 'space-between' }}>
        <Sub>Apartas</Sub>
        <T>{money(egresos)}</T>
      </Row>
      <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
        <H>Te sobra</H>
        <H>
          <T style={{ color: sobra >= 0 ? C.green : C.red, fontSize: 20, fontWeight: '800' }}>{money(sobra)}</T>
        </H>
      </Row>
    </Card>
  );
}

export default function Resumen() {
  const { data, update } = useStore();
  const q1 = quincenaActual();
  const q2 = siguienteQuincena(q1);

  const deudaTarjetasPropias = data.tarjetas.filter(esPropia).reduce((s, t) => s + saldoTarjeta(data, t), 0);
  const deudaOtros =
    data.tarjetas.filter((t) => !esPropia(t)).reduce((s, t) => s + saldoTarjeta(data, t), 0) +
    data.deudas.reduce((s, d) => s + saldoDeuda(d), 0);
  const deudaCreditos = data.creditos.reduce((s, c) => s + saldoCredito(data, c), 0);

  const togglePagado = (key: string) =>
    update((d) => {
      const pagados = { ...d.pagados };
      if (pagados[key]) delete pagados[key];
      else pagados[key] = true;
      return { ...d, pagados };
    });

  const proximos = [
    ...data.tarjetas.map((t) => {
      const ym = proximoPagoYM(data, t);
      const extra = esPropia(t) ? '' : ` · de ${t.titular}`;
      return { id: t.id, nombre: t.nombre, color: t.color, dia: t.diaPago, ym, extra, monto: pagoTarjetaEnMes(data, t, ym) };
    }),
    ...data.creditos
      .map((c) => {
        const ym = proximoPagoYM(data, c);
        const n = mesesFaltanCredito(data, c);
        const extra = ` · ${n === 1 ? 'último pago' : `faltan ${n}`}`;
        return { id: c.id, nombre: c.nombre, color: c.color, dia: c.diaPago, ym, extra, monto: pagoCreditoEnMes(data, c, ym) };
      })
      .filter((x) => x.monto > 0),
  ].sort((a, b) => (a.ym + pad(diaReal(a.ym, a.dia))).localeCompare(b.ym + pad(diaReal(b.ym, b.dia))));

  return (
    <View>
      <Title>Resumen</Title>

      <Row style={{ gap: 12 }}>
        <Card style={{ flex: 1 }}>
          <Sub>Debes en tus tarjetas</Sub>
          <H>{money(deudaTarjetasPropias)}</H>
        </Card>
        <Card style={{ flex: 1 }}>
          <Sub>Debes a otros</Sub>
          <H>{money(deudaOtros)}</H>
        </Card>
      </Row>
      {data.creditos.length > 0 && (
        <Card>
          <Sub>Te falta de créditos</Sub>
          <H>{money(deudaCreditos)}</H>
        </Card>
      )}

      <QuincenaCard q={q1} actual />
      <QuincenaCard q={q2} />

      <H>Próximos pagos</H>
      <View style={{ height: 10 }} />
      {proximos.length === 0 && <Empty>Agrega tus tarjetas en la pestaña Tarjetas.</Empty>}
      {proximos.map(({ id, nombre, color, dia, ym, extra, monto }) => (
        <Card key={id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Row style={{ flex: 1 }}>
              <Dot color={color} />
              <View>
                <T style={{ fontWeight: '700' }}>{nombre}</T>
                <Sub>
                  Vence {fechaLabel(ym, dia)}
                  {extra}
                </Sub>
              </View>
            </Row>
            <View style={{ alignItems: 'flex-end' }}>
              <T style={{ fontWeight: '700' }}>{money(monto)}</T>
              <Pressable onPress={() => togglePagado(`${id}|${ym}`)} hitSlop={8}>
                <Sub style={{ color: C.accent, marginTop: 2 }}>Marcar pagado</Sub>
              </Pressable>
            </View>
          </Row>
        </Card>
      ))}
    </View>
  );
}
