import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { CompraForm } from '../forms';
import {
  comprasDe,
  cuotaEnMes,
  gastosFijosMes,
  money,
  numCuota,
  proyeccion,
  saldoDeuda,
  ymLabelLargo,
} from '../logic';
import { useStore } from '../store';
import { Btn, C, Card, Dot, Empty, H, Row, s, Sub, T, Title } from '../ui';

export default function Meses() {
  const { data } = useStore();
  const [abierto, setAbierto] = useState<string | null>(null);
  const [nueva, setNueva] = useState(false);
  const meses = proyeccion(data, 12);

  const fijos = gastosFijosMes(data.gastos);
  const abonos = data.deudas.reduce((s, d) => s + (saldoDeuda(d) > 0 ? d.abonoQuincenal * 2 : 0), 0);
  const max = Math.max(1, ...meses.map((m) => m.total));

  return (
    <View>
      <Title
        right={data.tarjetas.length > 0 ? <Btn title="+ Compra" small onPress={() => setNueva(true)} /> : undefined}
      >
        Por mes
      </Title>
      <Sub style={{ marginBottom: 12 }}>
        Lo que pagas de tarjetas y créditos cada mes (por fecha de pago). Toca un mes para ver el detalle.
      </Sub>
      {data.tarjetas.length === 0 && data.creditos.length === 0 && <Empty>Primero agrega una tarjeta o crédito.</Empty>}
      {meses.map((m) => {
        const libre = data.salario - fijos - abonos - m.total;
        const open = abierto === m.ym;
        return (
          <Pressable key={m.ym} onPress={() => setAbierto(open ? null : m.ym)}>
            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <H>{ymLabelLargo(m.ym)}</H>
                <T style={{ fontWeight: '700' }}>{money(m.total)}</T>
              </Row>
              <View style={{ flexDirection: 'row', height: 8, borderRadius: 4, overflow: 'hidden', marginTop: 8, backgroundColor: C.card2 }}>
                {m.porTarjeta.map(({ t, monto }) => (
                  <View key={t.id} style={{ width: `${(monto / max) * 100}%`, backgroundColor: t.color }} />
                ))}
                {m.porCredito.map(({ c, monto }) => (
                  <View key={c.id} style={{ width: `${(monto / max) * 100}%`, backgroundColor: c.color }} />
                ))}
              </View>
              <Sub style={{ marginTop: 6 }}>
                Libre estimado del mes:{' '}
                <Sub style={{ color: libre >= 0 ? C.green : C.red }}>{money(libre)}</Sub>
              </Sub>
              {open && (
                <>
                  <View style={s.divider} />
                  {m.porTarjeta.length === 0 && m.porCredito.length === 0 && <Sub>Sin pagos de tarjeta ni créditos.</Sub>}
                  {m.porCredito.map(({ c, monto }) => (
                    <Row key={c.id} style={{ justifyContent: 'space-between', marginBottom: 10 }}>
                      <Row style={{ flex: 1 }}>
                        <Dot color={c.color} />
                        <T style={{ fontWeight: '700' }}>
                          {c.nombre}
                        </T>
                      </Row>
                      <T style={{ fontWeight: '700' }}>{money(monto)}</T>
                    </Row>
                  ))}
                  {m.porTarjeta.map(({ t, monto }) => (
                    <View key={t.id} style={{ marginBottom: 10 }}>
                      <Row style={{ justifyContent: 'space-between' }}>
                        <Row>
                          <Dot color={t.color} />
                          <T style={{ fontWeight: '700' }}>{t.nombre}</T>
                        </Row>
                        <T style={{ fontWeight: '700' }}>{money(monto)}</T>
                      </Row>
                      {comprasDe(data, t.id)
                        .filter((c) => cuotaEnMes(c, m.ym) > 0)
                        .map((c) => (
                          <Row key={c.id} style={{ justifyContent: 'space-between', paddingLeft: 18, marginTop: 3 }}>
                            <Sub style={{ flex: 1 }}>
                              {c.descripcion}
                              {c.recurrente ? ' (fijo)' : c.meses > 1 ? ` (${numCuota(c, m.ym)}/${c.meses})` : ''}
                            </Sub>
                            <Sub>{money(cuotaEnMes(c, m.ym))}</Sub>
                          </Row>
                        ))}
                    </View>
                  ))}
                  <View style={s.divider} />
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Sub>Salario</Sub>
                    <Sub>{money(data.salario)}</Sub>
                  </Row>
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Sub>Gastos fijos / apartados</Sub>
                    <Sub>-{money(fijos)}</Sub>
                  </Row>
                  {abonos > 0 && (
                    <Row style={{ justifyContent: 'space-between' }}>
                      <Sub>Abonos a deudas</Sub>
                      <Sub>-{money(abonos)}</Sub>
                    </Row>
                  )}
                  <Row style={{ justifyContent: 'space-between' }}>
                    <Sub>Tarjetas y créditos</Sub>
                    <Sub>-{money(m.total)}</Sub>
                  </Row>
                </>
              )}
            </Card>
          </Pressable>
        );
      })}
      <CompraForm visible={nueva} onClose={() => setNueva(false)} />
    </View>
  );
}
