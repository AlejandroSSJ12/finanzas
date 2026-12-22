import React, { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import {
  esFechaValida,
  fechaLabel,
  hoyStr,
  money,
  parseNum,
  primerPagoDeCargo,
  primerPagoDeCompra,
  proximoPagoYM,
  restantes,
  saldoCredito,
  uid,
  ymAdd,
} from './logic';
import { useStore } from './store';
import { Compra, Credito, Deuda, Gasto, QuincenaSel, Tarjeta } from './types';
import { Btn, C, COLORES_TARJETA, Field, Row, s, Segmented, Sheet, Sub } from './ui';

const confirmar = (titulo: string, onOk: () => void) =>
  Alert.alert(titulo, 'No se puede deshacer.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: onOk },
  ]);

function Botones({ onGuardar, onEliminar }: { onGuardar: () => void; onEliminar?: () => void }) {
  return (
    <Row style={{ gap: 10, marginTop: 6 }}>
      {onEliminar && <Btn title="Eliminar" kind="danger" onPress={onEliminar} style={{ flex: 1 }} />}
      <Btn title="Guardar" onPress={onGuardar} style={{ flex: 2 }} />
    </Row>
  );
}

// ---------- Tarjeta ----------

// Cada formulario se monta solo mientras está abierto, así su estado arranca
// limpio desde las props cada vez que se abre.
function soloAbierto<P extends { visible: boolean }>(Form: (p: P) => React.ReactElement) {
  return function Abierto(p: P) {
    return p.visible ? <Form {...p} /> : null;
  };
}

export const TarjetaForm = soloAbierto(function TarjetaForm({
  visible,
  tarjeta,
  onClose,
}: {
  visible: boolean;
  tarjeta?: Tarjeta;
  onClose: () => void;
}) {
  const { update } = useStore();
  const [nombre, setNombre] = useState(tarjeta?.nombre ?? '');
  const [corte, setCorte] = useState(tarjeta ? String(tarjeta.diaCorte) : '');
  const [pago, setPago] = useState(tarjeta ? String(tarjeta.diaPago) : '');
  const [titular, setTitular] = useState(tarjeta?.titular ?? 'Yo');
  const [color, setColor] = useState(
    () => tarjeta?.color ?? COLORES_TARJETA[Math.floor(Math.random() * COLORES_TARJETA.length)],
  );
  const [dividir, setDividir] = useState(!!tarjeta?.dividir);

  const guardar = () => {
    const dc = parseInt(corte, 10);
    const dp = parseInt(pago, 10);
    if (!nombre.trim()) return Alert.alert('Falta el nombre');
    if (!(dc >= 1 && dc <= 31) || !(dp >= 1 && dp <= 31)) return Alert.alert('Los días deben ir de 1 a 31');
    const t: Tarjeta = {
      id: tarjeta?.id ?? uid(),
      nombre: nombre.trim(),
      diaCorte: dc,
      diaPago: dp,
      titular: titular.trim() || 'Yo',
      color,
      dividir,
    };
    update((d) => ({
      ...d,
      tarjetas: tarjeta ? d.tarjetas.map((x) => (x.id === t.id ? t : x)) : [...d.tarjetas, t],
    }));
    onClose();
  };

  const eliminar = () =>
    confirmar(`¿Eliminar ${tarjeta!.nombre} y todas sus compras?`, () => {
      update((d) => ({
        ...d,
        tarjetas: d.tarjetas.filter((x) => x.id !== tarjeta!.id),
        compras: d.compras.filter((c) => c.tarjetaId !== tarjeta!.id),
      }));
      onClose();
    });

  return (
    <Sheet visible={visible} title={tarjeta ? 'Editar tarjeta' : 'Nueva tarjeta'} onClose={onClose}>
      <Field label="Nombre" value={nombre} onChangeText={setNombre} placeholder="BBVA Azul" />
      <Row style={{ gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="Día de corte" value={corte} onChangeText={setCorte} keyboardType="number-pad" placeholder="22" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Día límite de pago" value={pago} onChangeText={setPago} keyboardType="number-pad" placeholder="8" />
        </View>
      </Row>
      <Field label='Titular ("Yo" o de quién es, ej. "Mamá")' value={titular} onChangeText={setTitular} />
      <Segmented
        label="¿Cómo apartas el pago de tus quincenas?"
        options={[
          { label: 'Todo en una', value: 'una' },
          { label: 'Mitad y mitad', value: 'dos' },
        ]}
        value={dividir ? 'dos' : 'una'}
        onChange={(v) => setDividir(v === 'dos')}
      />
      <Text style={s.label}>Color</Text>
      <Row style={{ gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        {COLORES_TARJETA.map((c) => (
          <Pressable
            key={c}
            onPress={() => setColor(c)}
            style={{
              width: 32,
              height: 32,
              borderRadius: 16,
              backgroundColor: c,
              borderWidth: 3,
              borderColor: color === c ? '#fff' : 'transparent',
            }}
          />
        ))}
      </Row>
      <Botones onGuardar={guardar} onEliminar={tarjeta ? eliminar : undefined} />
    </Sheet>
  );
});

// ---------- Compra ----------

export const CompraForm = soloAbierto(function CompraForm({
  visible,
  compra,
  tarjetaId,
  fijo,
  onClose,
}: {
  visible: boolean;
  compra?: Compra;
  tarjetaId?: string;
  fijo?: boolean; // abrir directo como cargo fijo mensual
  onClose: () => void;
}) {
  const { data, update } = useStore();
  const [recurrente, setRecurrente] = useState(compra ? !!compra.recurrente : !!fijo);
  const [diaCargo, setDiaCargo] = useState(compra?.diaCargo ? String(compra.diaCargo) : '');
  const [porQuincena, setPorQuincena] = useState(!!compra?.porQuincena);
  const [tid, setTid] = useState(compra?.tarjetaId ?? tarjetaId ?? data.tarjetas[0]?.id ?? '');
  const [desc, setDesc] = useState(compra?.descripcion ?? '');
  const [tipoMonto, setTipoMonto] = useState<'total' | 'mensual'>('total');
  // En cargos por quincena se captura lo que apartas cada quincena (la mitad del mes)
  const [monto, setMonto] = useState(
    compra ? String(Math.round((compra.porQuincena ? compra.montoTotal / 2 : compra.montoTotal) * 100) / 100) : '',
  );
  const [meses, setMeses] = useState(compra ? String(compra.meses) : '1');
  const [modo, setModo] = useState<'nueva' | 'existente'>(compra && !compra.fecha ? 'existente' : 'nueva');
  const [fecha, setFecha] = useState(compra?.fecha ?? hoyStr());
  const [rest, setRest] = useState(() => {
    if (!compra) return '';
    const t0 = data.tarjetas.find((x) => x.id === compra.tarjetaId);
    return t0 ? String(restantes(compra, proximoPagoYM(data, t0))) : String(compra.meses);
  });

  const t = data.tarjetas.find((x) => x.id === tid);
  const nMeses = parseInt(meses, 10);
  const nRest = parseInt(rest, 10);
  const nMonto = parseNum(monto);
  const total = tipoMonto === 'total' ? nMonto : nMonto * nMeses;

  const calcPrimerPago = () => {
    if (!t || !(nMeses >= 1)) return null;
    if (modo === 'nueva') return esFechaValida(fecha) ? primerPagoDeCompra(t, fecha) : null;
    if (!(nRest >= 0 && nRest <= nMeses)) return null;
    return ymAdd(proximoPagoYM(data, t), -(nMeses - nRest));
  };
  const pp = calcPrimerPago();

  const nDiaCargo = parseInt(diaCargo, 10);
  const diaCargoOk = nDiaCargo >= 1 && nDiaCargo <= 31;
  // Al editar sin cambiar tarjeta ni día se conserva desde cuándo cuenta
  const mismoTipo = compra?.recurrente && compra.tarjetaId === t?.id && !!compra.porQuincena === porQuincena;
  const ppFijo = !t
    ? null
    : porQuincena
      ? mismoTipo
        ? compra!.primerPago
        : proximoPagoYM(data, t)
      : !diaCargoOk
        ? null
        : mismoTipo && compra!.diaCargo === nDiaCargo
          ? compra!.primerPago
          : primerPagoDeCargo(t, nDiaCargo);

  const guardarFijo = () => {
    if (!t) return Alert.alert('Elige una tarjeta');
    if (!desc.trim()) return Alert.alert('Falta el nombre');
    if (!(nMonto > 0)) return Alert.alert('Monto inválido');
    if (!porQuincena && !diaCargoOk) return Alert.alert('El día de cargo debe ir de 1 a 31');
    const c: Compra = {
      id: compra?.id ?? uid(),
      tarjetaId: t.id,
      descripcion: desc.trim(),
      montoTotal: porQuincena ? nMonto * 2 : nMonto,
      meses: 1,
      primerPago: ppFijo!,
      recurrente: true,
      ...(porQuincena ? { porQuincena: true } : { diaCargo: nDiaCargo }),
    };
    update((d) => ({
      ...d,
      compras: compra ? d.compras.map((x) => (x.id === c.id ? c : x)) : [...d.compras, c],
    }));
    onClose();
  };

  const guardar = () => {
    if (recurrente) return guardarFijo();
    if (!t) return Alert.alert('Elige una tarjeta');
    if (!desc.trim()) return Alert.alert('Falta la descripción');
    if (!(total > 0)) return Alert.alert('Monto inválido');
    if (!(nMeses >= 1 && nMeses <= 72)) return Alert.alert('Meses inválidos (1 a 72)');
    if (modo === 'nueva' && !esFechaValida(fecha)) return Alert.alert('Fecha inválida, usa AAAA-MM-DD');
    if (modo === 'existente' && !(nRest >= 0 && nRest <= nMeses))
      return Alert.alert('Los meses restantes deben ir de 0 a ' + nMeses);
    const c: Compra = {
      id: compra?.id ?? uid(),
      tarjetaId: t.id,
      descripcion: desc.trim(),
      montoTotal: total,
      meses: nMeses,
      primerPago: pp!,
      fecha: modo === 'nueva' ? fecha : undefined,
    };
    update((d) => ({
      ...d,
      compras: compra ? d.compras.map((x) => (x.id === c.id ? c : x)) : [...d.compras, c],
    }));
    onClose();
  };

  const eliminar = () =>
    confirmar(`¿Eliminar "${compra!.descripcion}"?`, () => {
      update((d) => ({ ...d, compras: d.compras.filter((x) => x.id !== compra!.id) }));
      onClose();
    });

  return (
    <Sheet
      visible={visible}
      title={compra ? (recurrente ? 'Editar cargo fijo' : 'Editar compra') : recurrente ? 'Nuevo cargo fijo' : 'Nueva compra'}
      onClose={onClose}
    >
      <Segmented
        options={[
          { label: 'Compra / MSI', value: 'compra' },
          { label: 'Cargo fijo mensual', value: 'fijo' },
        ]}
        value={recurrente ? 'fijo' : 'compra'}
        onChange={(v) => setRecurrente(v === 'fijo')}
      />
      <Text style={s.label}>Tarjeta</Text>
      <Row style={{ flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        {data.tarjetas.map((x) => (
          <Pressable
            key={x.id}
            onPress={() => setTid(x.id)}
            style={{
              paddingVertical: 7,
              paddingHorizontal: 12,
              borderRadius: 20,
              backgroundColor: tid === x.id ? x.color : C.card2,
              borderWidth: 1,
              borderColor: tid === x.id ? x.color : C.border,
            }}
          >
            <Text style={{ color: '#fff', fontWeight: '600' }}>{x.nombre}</Text>
          </Pressable>
        ))}
      </Row>
      {recurrente ? (
        <>
          <Field label="Nombre" value={desc} onChangeText={setDesc} placeholder="Totalplay, gym, casetas…" />
          <Segmented
            label="¿Cuándo se cobra?"
            options={[
              { label: 'Día fijo', value: 'dia' },
              { label: 'Varía (aparto por quincena)', value: 'quincena' },
            ]}
            value={porQuincena ? 'quincena' : 'dia'}
            onChange={(v) => setPorQuincena(v === 'quincena')}
          />
          {porQuincena ? (
            <Field label="Apartas por quincena" value={monto} onChangeText={setMonto} keyboardType="decimal-pad" placeholder="300" />
          ) : (
            <Row style={{ gap: 10 }}>
              <View style={{ flex: 3 }}>
                <Field label="Monto mensual" value={monto} onChangeText={setMonto} keyboardType="decimal-pad" placeholder="0" />
              </View>
              <View style={{ flex: 2 }}>
                <Field label="Día que se cobra" value={diaCargo} onChangeText={setDiaCargo} keyboardType="number-pad" placeholder="5" />
              </View>
            </Row>
          )}
          {t && ppFijo && nMonto > 0 && (
            <View style={{ backgroundColor: C.card2, borderRadius: 10, padding: 12, marginBottom: 12 }}>
              {porQuincena ? (
                <Sub>
                  Apartas {money(nMonto)} cada quincena y se suman {money(nMonto * 2)} al mes al pago de {t.nombre}.
                </Sub>
              ) : (
                <Sub>
                  Se suma {money(nMonto)} cada mes al pago de {t.nombre}, sin fin.
                </Sub>
              )}
              <Sub>
                Desde el pago del {fechaLabel(ppFijo, t.diaPago)} {ppFijo.slice(0, 4)}. Para quitarlo, elimínalo.
              </Sub>
            </View>
          )}
          <Botones onGuardar={guardar} onEliminar={compra ? eliminar : undefined} />
        </>
      ) : (
        <>
      <Field label="Descripción" value={desc} onChangeText={setDesc} placeholder="Celular, Amazon, etc." />
      <Segmented
        label="Lo que capturas"
        options={[
          { label: 'Monto total', value: 'total' },
          { label: 'Mensualidad', value: 'mensual' },
        ]}
        value={tipoMonto}
        onChange={setTipoMonto}
      />
      <Row style={{ gap: 10 }}>
        <View style={{ flex: 3 }}>
          <Field
            label={tipoMonto === 'total' ? 'Monto total' : 'Pago mensual'}
            value={monto}
            onChangeText={setMonto}
            keyboardType="decimal-pad"
            placeholder="0"
          />
        </View>
        <View style={{ flex: 2 }}>
          <Field label="Meses (1 = contado)" value={meses} onChangeText={setMeses} keyboardType="number-pad" />
        </View>
      </Row>
      <Segmented
        options={[
          { label: 'Compra nueva', value: 'nueva' },
          { label: 'Ya la venía pagando', value: 'existente' },
        ]}
        value={modo}
        onChange={setModo}
      />
      {modo === 'nueva' ? (
        <Field label="Fecha de compra (AAAA-MM-DD)" value={fecha} onChangeText={setFecha} />
      ) : (
        <Field
          label={`¿Cuántas mensualidades te faltan, contando la próxima?`}
          value={rest}
          onChangeText={setRest}
          keyboardType="number-pad"
          placeholder="3"
        />
      )}
      {t && pp && total > 0 && nMeses >= 1 && (
        <View style={{ backgroundColor: C.card2, borderRadius: 10, padding: 12, marginBottom: 12 }}>
          <Sub>
            {money(total / nMeses)} × {nMeses} {nMeses === 1 ? 'pago' : 'meses'} = {money(total)}
          </Sub>
          <Sub>
            Primer pago: {fechaLabel(pp, t.diaPago)} {pp.slice(0, 4)} · Último: {fechaLabel(ymAdd(pp, nMeses - 1), t.diaPago)}{' '}
            {ymAdd(pp, nMeses - 1).slice(0, 4)}
          </Sub>
        </View>
      )}
      <Botones onGuardar={guardar} onEliminar={compra ? eliminar : undefined} />
        </>
      )}
    </Sheet>
  );
});

// ---------- Gasto fijo ----------

export const GastoForm = soloAbierto(function GastoForm({
  visible,
  gasto,
  onClose,
}: {
  visible: boolean;
  gasto?: Gasto;
  onClose: () => void;
}) {
  const { update } = useStore();
  const [nombre, setNombre] = useState(gasto?.nombre ?? '');
  const [monto, setMonto] = useState(gasto ? String(gasto.monto) : '');
  const [q, setQ] = useState<QuincenaSel>(gasto?.quincena ?? 'ambas');

  const guardar = () => {
    const m = parseNum(monto);
    if (!nombre.trim()) return Alert.alert('Falta el nombre');
    if (!(m > 0)) return Alert.alert('Monto inválido');
    const g: Gasto = { id: gasto?.id ?? uid(), nombre: nombre.trim(), monto: m, quincena: q };
    update((d) => ({ ...d, gastos: gasto ? d.gastos.map((x) => (x.id === g.id ? g : x)) : [...d.gastos, g] }));
    onClose();
  };

  const eliminar = () =>
    confirmar(`¿Eliminar "${gasto!.nombre}"?`, () => {
      update((d) => ({ ...d, gastos: d.gastos.filter((x) => x.id !== gasto!.id) }));
      onClose();
    });

  return (
    <Sheet visible={visible} title={gasto ? 'Editar gasto fijo' : 'Nuevo gasto fijo / apartado'} onClose={onClose}>
      <Field label="Nombre" value={nombre} onChangeText={setNombre} placeholder="Renta, ahorro, gasolina…" />
      <Field label="Monto por quincena" value={monto} onChangeText={setMonto} keyboardType="decimal-pad" />
      <Segmented
        label="¿En qué quincena?"
        options={[
          { label: 'Ambas', value: 'ambas' },
          { label: 'Día 15', value: 1 },
          { label: 'Fin de mes', value: 2 },
        ]}
        value={q}
        onChange={setQ}
      />
      <Botones onGuardar={guardar} onEliminar={gasto ? eliminar : undefined} />
    </Sheet>
  );
});

// ---------- Deuda ----------

export const DeudaForm = soloAbierto(function DeudaForm({
  visible,
  deuda,
  onClose,
}: {
  visible: boolean;
  deuda?: Deuda;
  onClose: () => void;
}) {
  const { update } = useStore();
  const [persona, setPersona] = useState(deuda?.persona ?? 'Mamá');
  const [desc, setDesc] = useState(deuda?.descripcion ?? '');
  const [monto, setMonto] = useState(deuda ? String(deuda.monto) : '');
  const [abonoQ, setAbonoQ] = useState(deuda?.abonoQuincenal ? String(deuda.abonoQuincenal) : '');

  const guardar = () => {
    const m = parseNum(monto);
    const a = abonoQ.trim() ? parseNum(abonoQ) : 0;
    if (!persona.trim()) return Alert.alert('¿A quién le debes?');
    if (!(m > 0)) return Alert.alert('Monto inválido');
    if (!(a >= 0)) return Alert.alert('Abono quincenal inválido');
    const nd: Deuda = {
      id: deuda?.id ?? uid(),
      persona: persona.trim(),
      descripcion: desc.trim(),
      monto: m,
      abonoQuincenal: a,
      abonos: deuda?.abonos ?? [],
    };
    update((d) => ({ ...d, deudas: deuda ? d.deudas.map((x) => (x.id === nd.id ? nd : x)) : [...d.deudas, nd] }));
    onClose();
  };

  const eliminar = () =>
    confirmar('¿Eliminar esta deuda y sus abonos?', () => {
      update((d) => ({ ...d, deudas: d.deudas.filter((x) => x.id !== deuda!.id) }));
      onClose();
    });

  return (
    <Sheet visible={visible} title={deuda ? 'Editar deuda' : 'Nueva deuda'} onClose={onClose}>
      <Field label="¿A quién le debes?" value={persona} onChangeText={setPersona} />
      <Field label="Concepto" value={desc} onChangeText={setDesc} placeholder="Préstamo, viaje…" />
      <Field label="Monto total" value={monto} onChangeText={setMonto} keyboardType="decimal-pad" />
      <Field
        label="Abono fijo por quincena (opcional, se resta en tus quincenas)"
        value={abonoQ}
        onChangeText={setAbonoQ}
        keyboardType="decimal-pad"
        placeholder="0"
      />
      <Botones onGuardar={guardar} onEliminar={deuda ? eliminar : undefined} />
    </Sheet>
  );
});

export const AbonoForm = soloAbierto(function AbonoForm({
  visible,
  deuda,
  onClose,
}: {
  visible: boolean;
  deuda?: Deuda;
  onClose: () => void;
}) {
  const { update } = useStore();
  const [monto, setMonto] = useState(deuda?.abonoQuincenal ? String(deuda.abonoQuincenal) : '');
  const [fecha, setFecha] = useState(hoyStr());

  const guardar = () => {
    const m = parseNum(monto);
    if (!(m > 0)) return Alert.alert('Monto inválido');
    if (!esFechaValida(fecha)) return Alert.alert('Fecha inválida, usa AAAA-MM-DD');
    update((d) => ({
      ...d,
      deudas: d.deudas.map((x) =>
        x.id === deuda!.id ? { ...x, abonos: [...x.abonos, { id: uid(), fecha, monto: m }] } : x,
      ),
    }));
    onClose();
  };

  return (
    <Sheet visible={visible} title={`Abono a ${deuda?.persona ?? ''}`} onClose={onClose}>
      <Field label="Monto" value={monto} onChangeText={setMonto} keyboardType="decimal-pad" />
      <Field label="Fecha (AAAA-MM-DD)" value={fecha} onChangeText={setFecha} />
      <Botones onGuardar={guardar} />
    </Sheet>
  );
});

// ---------- Crédito (carro, préstamo con mensualidad fija) ----------

export const CreditoForm = soloAbierto(function CreditoForm({
  visible,
  credito,
  onClose,
}: {
  visible: boolean;
  credito?: Credito;
  onClose: () => void;
}) {
  const { data, update } = useStore();
  const totalAntes = credito ? (credito.total ?? credito.mensualidad * credito.meses) : 0;
  const [nombre, setNombre] = useState(credito?.nombre ?? '');
  const [total, setTotal] = useState(credito ? String(totalAntes) : '');
  // Lo pagado ya incluye los pagos de más registrados
  const [pagado, setPagado] = useState(
    credito ? String(Math.round((totalAntes - saldoCredito(data, credito)) * 100) / 100) : '',
  );
  const [mens, setMens] = useState(credito ? String(credito.mensualidad) : '');
  const [dia, setDia] = useState(credito ? String(credito.diaPago) : '');
  const [dividir, setDividir] = useState(!!credito?.dividir);

  const nTotal = parseNum(total);
  const nPagado = pagado.trim() ? parseNum(pagado) : 0;
  const nMens = parseNum(mens);
  const nDia = parseInt(dia, 10);
  const valido = nTotal > 0 && nMens > 0 && nPagado >= 0 && nPagado < nTotal && nDia >= 1 && nDia <= 31;
  // El plan se arma con mensualidades completas; la diferencia contra el saldo real
  // se guarda como ajuste para que el último pago salga exacto.
  const saldoReal = valido ? nTotal - nPagado : 0;
  const faltan = valido ? Math.ceil(saldoReal / nMens - 1e-9) : 0;
  const meses = valido ? Math.max(Math.ceil(nTotal / nMens - 1e-9), faltan) : 0;
  const pagadas = meses - faltan;
  const ajuste = Math.round((faltan * nMens - saldoReal) * 100) / 100;
  const ultimo = saldoReal - (faltan - 1) * nMens;
  const id = credito?.id ?? '';
  const primerPago = valido ? ymAdd(proximoPagoYM(data, { id, diaPago: nDia }), -pagadas) : '';

  const guardar = () => {
    if (!nombre.trim()) return Alert.alert('Falta el nombre');
    if (!valido)
      return Alert.alert('Revisa los datos', 'Total y mensualidad mayores a 0, lo pagado menor al total y día de 1 a 31.');
    const c: Credito = {
      id: credito?.id ?? uid(),
      nombre: nombre.trim(),
      mensualidad: nMens,
      meses,
      primerPago,
      diaPago: nDia,
      dividir,
      color: credito?.color ?? COLORES_TARJETA[Math.floor(Math.random() * COLORES_TARJETA.length)],
      total: nTotal,
      // Los pagos de más anteriores ya quedaron dentro de "lo que ya pagaste"
      extras: ajuste > 0 ? [{ id: uid(), ym: '', monto: ajuste }] : [],
    };
    update((d) => ({
      ...d,
      creditos: credito ? d.creditos.map((x) => (x.id === c.id ? c : x)) : [...d.creditos, c],
    }));
    onClose();
  };

  const eliminar = () =>
    confirmar(`¿Eliminar "${credito!.nombre}"?`, () => {
      update((d) => ({ ...d, creditos: d.creditos.filter((x) => x.id !== credito!.id) }));
      onClose();
    });

  return (
    <Sheet visible={visible} title={credito ? 'Editar crédito' : 'Nuevo crédito'} onClose={onClose}>
      <Field label="Nombre" value={nombre} onChangeText={setNombre} placeholder="Carro" />
      <Row style={{ gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="Costo total" value={total} onChangeText={setTotal} keyboardType="decimal-pad" placeholder="200000" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Lo que ya pagaste" value={pagado} onChangeText={setPagado} keyboardType="decimal-pad" placeholder="100000" />
        </View>
      </Row>
      <Row style={{ gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Field label="Mensualidad" value={mens} onChangeText={setMens} keyboardType="decimal-pad" placeholder="5000" />
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Día de pago" value={dia} onChangeText={setDia} keyboardType="number-pad" placeholder="10" />
        </View>
      </Row>
      <Segmented
        label="¿Cómo lo apartas de tus quincenas?"
        options={[
          { label: 'Todo en una', value: 'una' },
          { label: 'Mitad y mitad', value: 'dos' },
        ]}
        value={dividir ? 'dos' : 'una'}
        onChange={(v) => setDividir(v === 'dos')}
      />
      {valido && dividir && (
        <Sub style={{ marginTop: -4, marginBottom: 12 }}>
          {money(nMens / 2)} en cada una de las dos quincenas antes del día {nDia}.
        </Sub>
      )}
      {valido && (
        <View style={{ backgroundColor: C.card2, borderRadius: 10, padding: 12, marginBottom: 12 }}>
          <Sub>
            Te faltan {faltan} {faltan === 1 ? 'pago' : 'pagos'} ({money(saldoReal)})
            {ultimo < nMens - 0.005 ? ` · el último de ${money(ultimo)}` : ''}
          </Sub>
          <Sub>
            Próximo pago: {fechaLabel(ymAdd(primerPago, pagadas), nDia)} · Último: {fechaLabel(ymAdd(primerPago, meses - 1), nDia)}{' '}
            {ymAdd(primerPago, meses - 1).slice(0, 4)}
          </Sub>
        </View>
      )}
      <Botones onGuardar={guardar} onEliminar={credito ? eliminar : undefined} />
    </Sheet>
  );
});
