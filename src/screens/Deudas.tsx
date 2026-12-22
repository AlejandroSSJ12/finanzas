import React, { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';
import { AbonoForm, CreditoForm, DeudaForm } from '../forms';
import {
  abonado,
  avanceCredito,
  esPropia,
  fechaLabel,
  finCredito,
  mesesFaltanCredito,
  money,
  pagoCreditoEnMes,
  pagoTarjetaEnMes,
  parseNum,
  proximoPagoYM,
  saldoCredito,
  saldoDeuda,
  saldoTarjeta,
  uid,
  ymAdd,
  ymLabel,
} from '../logic';
import { useStore } from '../store';
import { Credito, Deuda } from '../types';
import { Btn, C, Card, Dot, Empty, Field, H, Progress, Row, s, Sheet, Sub, T, Title } from '../ui';

export default function Deudas() {
  const { data, update } = useStore();
  const [form, setForm] = useState<{ open: boolean; deuda?: Deuda }>({ open: false });
  const [abono, setAbono] = useState<Deuda | undefined>();
  const [verAbonos, setVerAbonos] = useState<string | null>(null);
  const [creditoForm, setCreditoForm] = useState<{ open: boolean; credito?: Credito }>({ open: false });

  const togglePagado = (key: string) =>
    update((d) => {
      const pagados = { ...d.pagados };
      if (pagados[key]) delete pagados[key];
      else pagados[key] = true;
      return { ...d, pagados };
    });

  const [pagoOtro, setPagoOtro] = useState<Credito | undefined>();
  const [montoOtro, setMontoOtro] = useState('');

  // Marca el próximo pago como hecho y guarda la diferencia contra lo que tocaba pagar
  const guardarPagoOtro = () => {
    const c = pagoOtro!;
    const m = parseNum(montoOtro);
    if (!(m > 0)) return Alert.alert('Monto inválido');
    const prox = proximoPagoYM(data, c);
    const diferencia = m - pagoCreditoEnMes(data, c, prox);
    update((d) => ({
      ...d,
      pagados: { ...d.pagados, [`${c.id}|${prox}`]: true },
      creditos: d.creditos.map((x) =>
        x.id === c.id && diferencia !== 0
          ? { ...x, extras: [...(x.extras ?? []), { id: uid(), ym: prox, monto: diferencia }] }
          : x,
      ),
    }));
    setPagoOtro(undefined);
    setMontoOtro('');
  };

  const deshacerCredito = (c: Credito, ym: string) =>
    update((d) => {
      const pagados = { ...d.pagados };
      delete pagados[`${c.id}|${ym}`];
      return {
        ...d,
        pagados,
        creditos: d.creditos.map((x) =>
          x.id === c.id ? { ...x, extras: (x.extras ?? []).filter((e) => e.ym !== ym) } : x,
        ),
      };
    });

  // Agrupa por persona: tarjetas ajenas + deudas manuales
  const personas = new Set<string>();
  data.tarjetas.filter((t) => !esPropia(t)).forEach((t) => personas.add(t.titular.trim()));
  data.deudas.forEach((d) => personas.add(d.persona.trim()));

  const borrarAbono = (deudaId: string, abonoId: string) =>
    Alert.alert('¿Eliminar abono?', '', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Eliminar',
        style: 'destructive',
        onPress: () =>
          update((d) => ({
            ...d,
            deudas: d.deudas.map((x) =>
              x.id === deudaId ? { ...x, abonos: x.abonos.filter((a) => a.id !== abonoId) } : x,
            ),
          })),
      },
    ]);

  return (
    <View>
      <Title right={<Btn title="+ Deuda" small onPress={() => setForm({ open: true })} />}>Deudas</Title>

      <Row style={{ justifyContent: 'space-between', marginBottom: 10 }}>
        <H>Créditos</H>
        <Btn title="+ Crédito" small kind="ghost" onPress={() => setCreditoForm({ open: true })} />
      </Row>
      {data.creditos.length === 0 && <Empty>Carro, préstamos con mensualidad fija…</Empty>}
      {data.creditos.map((c) => {
        const prox = proximoPagoYM(data, c);
        const r = mesesFaltanCredito(data, c);
        const fin = finCredito(data, c);
        const pagoProx = pagoCreditoEnMes(data, c, prox);
        const anteriorYm = ymAdd(prox, -1);
        return (
          <Pressable key={c.id} onPress={() => setCreditoForm({ open: true, credito: c })}>
            <Card style={{ borderLeftWidth: 5, borderLeftColor: c.color }}>
              <Row style={{ justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <T style={{ fontWeight: '700', fontSize: 17 }}>{c.nombre}</T>
                  <Sub>
                    {r > 0 ? `Próximo: ${fechaLabel(prox, c.diaPago)} · ${money(pagoProx)}` : 'Liquidado ✓'}
                  </Sub>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <T style={{ fontWeight: '700' }}>{money(c.mensualidad)}</T>
                  <Sub>/mes</Sub>
                </View>
              </Row>
              <Progress value={avanceCredito(data, c)} color={c.color} />
              <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
                <Sub>
                  Te faltan {r} {r === 1 ? 'mes' : 'meses'} · {money(saldoCredito(data, c))}
                </Sub>
                {fin && <Sub>Termina {ymLabel(fin)}</Sub>}
              </Row>
              <Row style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                {r > 0 && (
                  <Btn
                    title={`Marcar ${fechaLabel(prox, c.diaPago)} pagado`}
                    small
                    kind="ghost"
                    onPress={() => togglePagado(`${c.id}|${prox}`)}
                  />
                )}
                {r > 0 && <Btn title="Pagué otra cantidad" small kind="ghost" onPress={() => setPagoOtro(c)} />}
                {data.pagados[`${c.id}|${anteriorYm}`] && (
                  <Btn title="Deshacer último" small kind="ghost" onPress={() => deshacerCredito(c, anteriorYm)} />
                )}
              </Row>
            </Card>
          </Pressable>
        );
      })}

      <H>Personas</H>
      <View style={{ height: 10 }} />
      {personas.size === 0 && (
        <Empty>
          Aquí ves lo que le debes a otros. Las tarjetas con titular distinto a “Yo” aparecen solas; también puedes
          agregar préstamos con “+ Deuda”.
        </Empty>
      )}
      {[...personas].map((p) => {
        const tarjetas = data.tarjetas.filter((t) => !esPropia(t) && t.titular.trim() === p);
        const deudas = data.deudas.filter((d) => d.persona.trim() === p);
        const total =
          tarjetas.reduce((s, t) => s + saldoTarjeta(data, t), 0) + deudas.reduce((s, d) => s + saldoDeuda(d), 0);
        return (
          <Card key={p}>
            <Row style={{ justifyContent: 'space-between' }}>
              <H>{p}</H>
              <H>{money(total)}</H>
            </Row>
            {tarjetas.length > 0 && <View style={s.divider} />}
            {tarjetas.map((t) => {
              const ym = proximoPagoYM(data, t);
              return (
                <Row key={t.id} style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                  <Row style={{ flex: 1 }}>
                    <Dot color={t.color} />
                    <View>
                      <T>{t.nombre}</T>
                      <Sub>
                        Próximo: {money(pagoTarjetaEnMes(data, t, ym))} el {fechaLabel(ym, t.diaPago)}
                      </Sub>
                    </View>
                  </Row>
                  <T>{money(saldoTarjeta(data, t))}</T>
                </Row>
              );
            })}
            {deudas.map((d) => {
              const saldo = saldoDeuda(d);
              return (
                <View key={d.id}>
                  <View style={s.divider} />
                  <Pressable onPress={() => setForm({ open: true, deuda: d })}>
                    <Row style={{ justifyContent: 'space-between' }}>
                      <View style={{ flex: 1 }}>
                        <T>{d.descripcion || 'Préstamo'}</T>
                        <Sub>
                          {money(abonado(d))} de {money(d.monto)} pagado
                          {d.abonoQuincenal > 0 ? ` · ${money(d.abonoQuincenal)}/quincena` : ''}
                        </Sub>
                      </View>
                      <T style={{ color: saldo === 0 ? C.green : C.text }}>{saldo === 0 ? 'Liquidada ✓' : money(saldo)}</T>
                    </Row>
                  </Pressable>
                  <Progress value={abonado(d) / d.monto} color={C.yellow} />
                  <Row style={{ gap: 10, marginTop: 10 }}>
                    {saldo > 0 && <Btn title="Abonar" small onPress={() => setAbono(d)} />}
                    {d.abonos.length > 0 && (
                      <Btn
                        title={verAbonos === d.id ? 'Ocultar abonos' : `Abonos (${d.abonos.length})`}
                        kind="ghost"
                        small
                        onPress={() => setVerAbonos(verAbonos === d.id ? null : d.id)}
                      />
                    )}
                  </Row>
                  {verAbonos === d.id &&
                    [...d.abonos]
                      .sort((a, b) => b.fecha.localeCompare(a.fecha))
                      .map((a) => (
                        <Pressable key={a.id} onLongPress={() => borrarAbono(d.id, a.id)}>
                          <Row style={{ justifyContent: 'space-between', marginTop: 6 }}>
                            <Sub>{a.fecha}</Sub>
                            <Sub>{money(a.monto)}</Sub>
                          </Row>
                        </Pressable>
                      ))}
                  {verAbonos === d.id && <Sub style={{ marginTop: 6, fontSize: 11 }}>Mantén presionado un abono para borrarlo.</Sub>}
                </View>
              );
            })}
          </Card>
        );
      })}
      <DeudaForm visible={form.open} deuda={form.deuda} onClose={() => setForm({ open: false })} />
      <AbonoForm visible={!!abono} deuda={abono} onClose={() => setAbono(undefined)} />
      <Sheet
        visible={!!pagoOtro}
        title={`Pago de ${pagoOtro?.nombre ?? ''}`}
        onClose={() => {
          setPagoOtro(undefined);
          setMontoOtro('');
        }}
      >
        {pagoOtro && (
          <>
            <Field
              label={`¿Cuánto pagaste en el pago del ${fechaLabel(proximoPagoYM(data, pagoOtro), pagoOtro.diaPago)}?`}
              value={montoOtro}
              onChangeText={setMontoOtro}
              keyboardType="decimal-pad"
              placeholder={String(pagoCreditoEnMes(data, pagoOtro, proximoPagoYM(data, pagoOtro)))}
            />
            <Sub style={{ marginBottom: 12 }}>
              Lo que pagues de más se resta del saldo y te quedan menos meses. La mensualidad sigue igual.
            </Sub>
            <Btn title="Guardar" onPress={guardarPagoOtro} />
          </>
        )}
      </Sheet>
      <CreditoForm
        visible={creditoForm.open}
        credito={creditoForm.credito}
        onClose={() => setCreditoForm({ open: false })}
      />
    </View>
  );
}
