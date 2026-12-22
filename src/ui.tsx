import React, { useEffect, useState } from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const C = {
  bg: '#0f1115',
  card: '#181b22',
  card2: '#20242d',
  border: '#2a2f3a',
  text: '#eef0f4',
  sub: '#9aa1ae',
  accent: '#4f8cff',
  green: '#3ecf8e',
  red: '#ff6b6b',
  yellow: '#f5c451',
};

export const COLORES_TARJETA = ['#1d4ed8', '#0ea5e9', '#16a34a', '#dc2626', '#9333ea', '#ea580c', '#db2777', '#64748b'];

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Title({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <View style={s.titleRow}>
      <Text style={s.title}>{children}</Text>
      {right}
    </View>
  );
}

export function H({ children }: { children: React.ReactNode }) {
  return <Text style={s.h}>{children}</Text>;
}

export function Sub({ children, style }: { children: React.ReactNode; style?: any }) {
  return <Text style={[s.sub, style]}>{children}</Text>;
}

export function T({ children, style }: { children: React.ReactNode; style?: any }) {
  return <Text style={[s.t, style]}>{children}</Text>;
}

export function Row({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[s.row, style]}>{children}</View>;
}

export function Btn({
  title,
  onPress,
  kind = 'primary',
  small,
  style,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'ghost' | 'danger';
  small?: boolean;
  style?: ViewStyle;
}) {
  const bg = kind === 'primary' ? C.accent : kind === 'danger' ? '#3a1d22' : C.card2;
  const color = kind === 'danger' ? C.red : '#fff';
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        s.btn,
        { backgroundColor: bg, opacity: pressed ? 0.7 : 1 },
        small && { paddingVertical: 6, paddingHorizontal: 10 },
        style,
      ]}
    >
      <Text style={[s.btnText, { color }, small && { fontSize: 13 }]}>{title}</Text>
    </Pressable>
  );
}

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput placeholderTextColor="#5d6472" style={s.input} {...props} />
    </View>
  );
}

export function Segmented<V extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label?: string;
  options: { label: string; value: V }[];
  value: V;
  onChange: (v: V) => void;
}) {
  return (
    <View style={{ marginBottom: 12 }}>
      {label && <Text style={s.label}>{label}</Text>}
      <View style={s.seg}>
        {options.map((o) => (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            style={[s.segItem, value === o.value && { backgroundColor: C.accent }]}
          >
            <Text style={[s.segText, value === o.value && { color: '#fff' }]}>{o.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function Progress({ value, color = C.accent }: { value: number; color?: string }) {
  return (
    <View style={s.progBg}>
      <View style={[s.progFill, { width: `${Math.max(0, Math.min(1, value)) * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

export function Sheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const [teclado, setTeclado] = useState(0);

  // Pantalla completa en lugar de hoja transparente: en Android el Modal transparente
  // se queda en blanco al abrir el teclado. El espacio del teclado se agrega al final
  // del scroll para poder llegar a los últimos campos.
  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const a = Keyboard.addListener(showEvt, (e) => setTeclado(e.endCoordinates.height));
    const b = Keyboard.addListener(hideEvt, () => setTeclado(0));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);

  return (
    <Modal visible={visible} animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={[s.page, { paddingTop: insets.top + 8 }]}>
        <Row style={s.pageHeader}>
          <Text style={s.h}>{title}</Text>
          <Pressable onPress={onClose} hitSlop={12}>
            <Text style={{ color: C.sub, fontSize: 22 }}>✕</Text>
          </Pressable>
        </Row>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 18, paddingBottom: (teclado || insets.bottom) + 24 }}
        >
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <Card style={{ alignItems: 'center', paddingVertical: 28 }}>
      <Sub style={{ textAlign: 'center' }}>{children}</Sub>
    </Card>
  );
}

export function Dot({ color }: { color: string }) {
  return <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color, marginRight: 8 }} />;
}

export const s = StyleSheet.create({
  card: {
    backgroundColor: C.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: C.border,
  },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
  title: { color: C.text, fontSize: 26, fontWeight: '800' },
  h: { color: C.text, fontSize: 17, fontWeight: '700' },
  sub: { color: C.sub, fontSize: 13 },
  t: { color: C.text, fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center' },
  btn: { borderRadius: 10, paddingVertical: 11, paddingHorizontal: 16, alignItems: 'center' },
  btnText: { fontWeight: '700', fontSize: 15 },
  label: { color: C.sub, fontSize: 13, marginBottom: 6 },
  input: {
    backgroundColor: C.card2,
    color: C.text,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    borderWidth: 1,
    borderColor: C.border,
  },
  seg: { flexDirection: 'row', backgroundColor: C.card2, borderRadius: 10, padding: 3 },
  segItem: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  segText: { color: C.sub, fontWeight: '600', fontSize: 13 },
  progBg: { height: 6, backgroundColor: C.card2, borderRadius: 3, overflow: 'hidden', marginTop: 8 },
  progFill: { height: 6, borderRadius: 3 },
  page: { flex: 1, backgroundColor: C.bg },
  pageHeader: {
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.border,
  },
  divider: { height: 1, backgroundColor: C.border, marginVertical: 10 },
});
