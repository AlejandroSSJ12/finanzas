import React, { useState } from 'react';
import { Alert, Pressable, Share, View } from 'react-native';
import { GastoForm } from '../forms';
import { gastosFijosMes, money, parseNum } from '../logic';
import { normalizar, useStore } from '../store';
import { DATA_VACIA, Gasto } from '../types';
import { Btn, Card, Empty, Field, H, Row, Sheet, Sub, T, Title } from '../ui';

export default function Ajustes() {
  const { data, update, reemplazar } = useStore();
  const [salario, setSalario] = useState(String(data.salario));
  const [gastoForm, setGastoForm] = useState<{ open: boolean; gasto?: Gasto }>({ open: false });
  const [importar, setImportar] = useState(false);
  const [json, setJson] = useState('');

  // Si el salario cambia por fuera (importar / borrar todo), refresca el campo
  const [salarioPrevio, setSalarioPrevio] = useState(data.salario);
  if (salarioPrevio !== data.salario) {
    setSalarioPrevio(data.salario);
    setSalario(String(data.salario));
  }

  const guardarSalario = () => {
    const n = parseNum(salario);
    if (!(n >= 0)) return Alert.alert('Salario inválido');
    update((d) => ({ ...d, salario: n }));
  };

  const exportar = () => Share.share({ message: JSON.stringify(data) });

  const hacerImport = () => {
    try {
      const d = normalizar(JSON.parse(json));
      Alert.alert('¿Reemplazar todos tus datos?', 'Lo que tienes ahora se pierde.', [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Reemplazar',
          style: 'destructive',
          onPress: () => {
            reemplazar(d);
            setImportar(false);
            setJson('');
          },
        },
      ]);
    } catch {
      Alert.alert('El texto no es un respaldo válido');
    }
  };

  const borrarTodo = () =>
    Alert.alert('¿Borrar TODO?', 'Se eliminan tarjetas, compras, gastos y deudas. Exporta un respaldo antes.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Borrar todo', style: 'destructive', onPress: () => reemplazar({ ...DATA_VACIA }) },
    ]);

  const etiquetaQ = (g: Gasto) => (g.quincena === 'ambas' ? 'cada quincena' : g.quincena === 1 ? 'quincena del 15' : 'quincena de fin de mes');

  return (
    <View>
      <Title>Ajustes</Title>

      <Card>
        <H>Salario mensual</H>
        <View style={{ height: 10 }} />
        <Field label="Neto al mes" value={salario} onChangeText={setSalario} keyboardType="decimal-pad" onBlur={guardarSalario} onSubmitEditing={guardarSalario} />
        <Sub>Por quincena: {money(data.salario / 2)}. Cobras el 15 y el último día del mes.</Sub>
      </Card>

      <Row style={{ justifyContent: 'space-between', marginBottom: 10 }}>
        <H>Gastos fijos / apartados</H>
        <Btn title="+ Gasto" small onPress={() => setGastoForm({ open: true })} />
      </Row>
      {data.gastos.length === 0 && <Empty>Renta, ahorro, servicios, comida… lo que apartas cada quincena.</Empty>}
      {data.gastos.map((g) => (
        <Pressable key={g.id} onPress={() => setGastoForm({ open: true, gasto: g })}>
          <Card>
            <Row style={{ justifyContent: 'space-between' }}>
              <View>
                <T>{g.nombre}</T>
                <Sub>{etiquetaQ(g)}</Sub>
              </View>
              <T>{money(g.monto)}</T>
            </Row>
          </Card>
        </Pressable>
      ))}
      {data.gastos.length > 0 && <Sub style={{ marginBottom: 16 }}>Total al mes: {money(gastosFijosMes(data.gastos))}</Sub>}

      <Card>
        <H>Respaldo</H>
        <Sub style={{ marginVertical: 8 }}>
          Tus datos solo viven en este cel. Exporta seguido y guarda el texto (WhatsApp a ti mismo, notas, correo).
        </Sub>
        <Row style={{ gap: 10 }}>
          <Btn title="Exportar" onPress={exportar} style={{ flex: 1 }} />
          <Btn title="Importar" kind="ghost" onPress={() => setImportar(true)} style={{ flex: 1 }} />
        </Row>
      </Card>

      <Btn title="Borrar todos los datos" kind="danger" onPress={borrarTodo} />

      <GastoForm visible={gastoForm.open} gasto={gastoForm.gasto} onClose={() => setGastoForm({ open: false })} />
      <Sheet visible={importar} title="Importar respaldo" onClose={() => setImportar(false)}>
        <Field
          label="Pega aquí el texto del respaldo"
          value={json}
          onChangeText={setJson}
          multiline
          style={{ minHeight: 140, textAlignVertical: 'top', backgroundColor: '#20242d', color: '#eef0f4', borderRadius: 10, padding: 12 }}
        />
        <Btn title="Importar" onPress={hacerImport} />
      </Sheet>
    </View>
  );
}
