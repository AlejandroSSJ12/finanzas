import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { CompraForm, TarjetaForm } from '../forms';
import {
  cargosFijos,
  comprasConPlazo,
  esPropia,
  fechaLabel,
  mensualidad,
  money,
  numCuota,
  pagoTarjetaEnMes,
  proximoPagoYM,
  restantes,
  saldoTarjeta,
  ultimoPago,
  ymAdd,
  ymLabel,
} from '../logic';
import { useStore } from '../store';
import { Compra, Tarjeta } from '../types';
import { Btn, C, Card, Empty, H, Progress, Row, Sub, T, Title } from '../ui';

function Detalle({ t, onBack }: { t: Tarjeta; onBack: () => void }) {
  const { data, update } = useStore();
  const [editTarjeta, setEditTarjeta] = useState(false);
  const [compraForm, setCompraForm] = useState<{ open: boolean; compra?: Compra; fijo?: boolean }>({ open: false });
  const [verLiquidadas, setVerLiquidadas] = useState(false);

  const prox = proximoPagoYM(data, t);
  const anterior = ymAdd(prox, -1);
  const keyAnterior = `${t.id}|${anterior}`;
  const compras = comprasConPlazo(data, t.id);
  const fijos = cargosFijos(data, t.id);
  const activas = compras
    .filter((c) => restantes(c, prox) > 0)
    .sort((a, b) => restantes(a, prox) - restantes(b, prox));
  const liquidadas = compras.filter((c) => restantes(c, prox) === 0);

  const togglePagado = (key: string) =>
    update((d) => {
      const pagados = { ...d.pagados };
      if (pagados[key]) delete pagados[key];
      else pagados[key] = true;
      return { ...d, pagados };
    });

  return (
    <View>
      <Row style={{ justifyContent: 'space-between', marginBottom: 14 }}>
        <Pressable onPress={onBack} hitSlop={10}>
          <T style={{ color: C.accent }}>‹ Tarjetas</T>
        </Pressable>
        <Pressable onPress={() => setEditTarjeta(true)} hitSlop={10}>
          <T style={{ color: C.accent }}>Editar</T>
        </Pressable>
      </Row>

      <Card style={{ backgroundColor: t.color, borderColor: t.color }}>
        <H>{t.nombre}</H>
        <Sub style={{ color: '#ffffffcc' }}>
          Corte día {t.diaCorte} · Pago día {t.diaPago}
          {esPropia(t) ? '' : ` · Tarjeta de ${t.titular}`}
        </Sub>
        <Row style={{ justifyContent: 'space-between', marginTop: 14 }}>
          <View>
            <Sub style={{ color: '#ffffffcc' }}>Próximo pago · {fechaLabel(prox, t.diaPago)}</Sub>
            <T style={{ fontSize: 24, fontWeight: '800', color: '#fff' }}>{money(pagoTarjetaEnMes(data, t, prox))}</T>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Sub style={{ color: '#ffffffcc' }}>Saldo pendiente</Sub>
            <T style={{ fontWeight: '700', color: '#fff' }}>{money(saldoTarjeta(data, t))}</T>
          </View>
        </Row>
      </Card>

      <Row style={{ gap: 10, marginBottom: 14 }}>
        <Btn
          title={`Marcar ${fechaLabel(prox, t.diaPago)} pagado`}
          onPress={() => togglePagado(`${t.id}|${prox}`)}
          kind="ghost"
          small
          style={{ flex: 1 }}
        />
        {data.pagados[keyAnterior] && (
          <Btn
            title={`Deshacer ${ymLabel(anterior)}`}
            onPress={() => togglePagado(keyAnterior)}
            kind="ghost"
            small
            style={{ flex: 1 }}
          />
        )}
      </Row>

      <Row style={{ justifyContent: 'space-between', marginBottom: 10 }}>
        <H>Compras ({activas.length})</H>
        <Btn title="+ Compra" small onPress={() => setCompraForm({ open: true })} />
      </Row>

      {activas.length === 0 && <Empty>Sin compras pendientes en esta tarjeta.</Empty>}
      {activas.map((c) => {
        const r = restantes(c, prox);
        const n = numCuota(c, prox);
        return (
          <Pressable key={c.id} onPress={() => setCompraForm({ open: true, compra: c })}>
            <Card>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <T style={{ fontWeight: '700' }}>{c.descripcion}</T>
                  <Sub>
                    {c.meses === 1
                      ? 'Una sola exhibición'
                      : `${n > 0 ? `Mensualidad ${n} de ${c.meses}` : `Inicia ${ymLabel(c.primerPago)}`} · ${c.meses} MSI`}
                  </Sub>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <T style={{ fontWeight: '700' }}>{money(mensualidad(c))}</T>
                  <Sub>{c.meses === 1 ? '' : '/mes'}</Sub>
                </View>
              </Row>
              {c.meses > 1 && (
                <>
                  <Progress value={(c.meses - r) / c.meses} color={t.color} />
                  <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
                    <Sub>
                      Te faltan {r} {r === 1 ? 'mes' : 'meses'} · {money(r * mensualidad(c))}
                    </Sub>
                    <Sub>Termina {ymLabel(ultimoPago(c))}</Sub>
                  </Row>
                </>
              )}
            </Card>
          </Pressable>
        );
      })}

      <Row style={{ justifyContent: 'space-between', marginTop: 8, marginBottom: 10 }}>
        <H>Cargos fijos ({fijos.length})</H>
        <Btn title="+ Cargo fijo" small kind="ghost" onPress={() => setCompraForm({ open: true, fijo: true })} />
      </Row>
      {fijos.length === 0 && <Empty>Totalplay, gym, streaming… lo que se cobra cada mes sin fin.</Empty>}
      {fijos.map((c) => (
        <Pressable key={c.id} onPress={() => setCompraForm({ open: true, compra: c })}>
          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <View style={{ flex: 1 }}>
                <T style={{ fontWeight: '700' }}>{c.descripcion}</T>
                <Sub>
                  {c.porQuincena
                    ? `Varía · apartas ${money(c.montoTotal / 2)} por quincena`
                    : `Se cobra el día ${c.diaCargo} · cada mes`}
                </Sub>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <T style={{ fontWeight: '700' }}>{money(c.montoTotal)}</T>
                <Sub>/mes</Sub>
              </View>
            </Row>
          </Card>
        </Pressable>
      ))}

      {liquidadas.length > 0 && (
        <Pressable onPress={() => setVerLiquidadas((v) => !v)}>
          <Sub style={{ color: C.accent, marginVertical: 8 }}>
            {verLiquidadas ? 'Ocultar' : 'Ver'} liquidadas ({liquidadas.length})
          </Sub>
        </Pressable>
      )}
      {verLiquidadas &&
        liquidadas.map((c) => (
          <Pressable key={c.id} onPress={() => setCompraForm({ open: true, compra: c })}>
            <Card style={{ opacity: 0.6 }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <T>{c.descripcion}</T>
                <Sub>
                  {money(c.montoTotal)} · terminó {ymLabel(ultimoPago(c))}
                </Sub>
              </Row>
            </Card>
          </Pressable>
        ))}

      <TarjetaForm
        visible={editTarjeta}
        tarjeta={t}
        onClose={() => {
          setEditTarjeta(false);
          if (!data.tarjetas.some((x) => x.id === t.id)) onBack();
        }}
      />
      <CompraForm
        visible={compraForm.open}
        compra={compraForm.compra}
        fijo={compraForm.fijo}
        tarjetaId={t.id}
        onClose={() => setCompraForm({ open: false })}
      />
    </View>
  );
}

export default function Tarjetas() {
  const { data } = useStore();
  const [sel, setSel] = useState<string | null>(null);
  const [nueva, setNueva] = useState(false);

  const t = data.tarjetas.find((x) => x.id === sel);
  if (t) return <Detalle t={t} onBack={() => setSel(null)} />;

  return (
    <View>
      <Title right={<Btn title="+ Tarjeta" small onPress={() => setNueva(true)} />}>Tarjetas</Title>
      {data.tarjetas.length === 0 && (
        <Empty>
          Agrega tu primera tarjeta con su día de corte y de pago. Si es de alguien más (ej. tu mamá), pon su
          nombre como titular.
        </Empty>
      )}
      {data.tarjetas.map((x) => {
        const prox = proximoPagoYM(data, x);
        const activas = comprasConPlazo(data, x.id).filter((c) => restantes(c, prox) > 0).length;
        return (
          <Pressable key={x.id} onPress={() => setSel(x.id)}>
            <Card style={{ borderLeftWidth: 5, borderLeftColor: x.color }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <T style={{ fontWeight: '700', fontSize: 17 }}>{x.nombre}</T>
                  <Sub>
                    Corte {x.diaCorte} · Pago {x.diaPago} · {activas} {activas === 1 ? 'compra' : 'compras'}
                    {esPropia(x) ? '' : ` · de ${x.titular}`}
                  </Sub>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <T style={{ fontWeight: '700' }}>{money(pagoTarjetaEnMes(data, x, prox))}</T>
                  <Sub>{fechaLabel(prox, x.diaPago)}</Sub>
                </View>
              </Row>
              <Sub style={{ marginTop: 6 }}>Saldo pendiente: {money(saldoTarjeta(data, x))}</Sub>
            </Card>
          </Pressable>
        );
      })}
      <TarjetaForm visible={nueva} onClose={() => setNueva(false)} />
    </View>
  );
}
