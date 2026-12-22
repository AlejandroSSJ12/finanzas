import { StatusBar } from 'expo-status-bar';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import Ajustes from './src/screens/Ajustes';
import Deudas from './src/screens/Deudas';
import Lista from './src/screens/Lista';
import Meses from './src/screens/Meses';
import Resumen from './src/screens/Resumen';
import Tarjetas from './src/screens/Tarjetas';
import { StoreProvider, useStore } from './src/store';
import { C } from './src/ui';

const TABS = [
  { key: 'resumen', label: 'Resumen', icon: '◉', Screen: Resumen },
  { key: 'lista', label: 'Lista', icon: '☰', Screen: Lista },
  { key: 'tarjetas', label: 'Tarjetas', icon: '▭', Screen: Tarjetas },
  { key: 'meses', label: 'Por mes', icon: '▦', Screen: Meses },
  { key: 'deudas', label: 'Deudas', icon: '⇄', Screen: Deudas },
  { key: 'ajustes', label: 'Ajustes', icon: '⚙', Screen: Ajustes },
] as const;

function Main() {
  const insets = useSafeAreaInsets();
  const { listo } = useStore();
  const [tab, setTab] = useState<(typeof TABS)[number]['key']>('resumen');
  const Screen = TABS.find((t) => t.key === tab)!.Screen;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style="light" />
      {listo ? (
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingTop: insets.top + 12, paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
        >
          <Screen />
        </ScrollView>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={C.accent} />
        </View>
      )}
      <View
        style={{
          flexDirection: 'row',
          backgroundColor: C.card,
          borderTopWidth: 1,
          borderTopColor: C.border,
          paddingBottom: insets.bottom + 6,
          paddingTop: 8,
        }}
      >
        {TABS.map((t) => {
          const active = t.key === tab;
          return (
            <Pressable key={t.key} onPress={() => setTab(t.key)} style={{ flex: 1, alignItems: 'center' }}>
              <Text style={{ fontSize: 18, color: active ? C.accent : C.sub }}>{t.icon}</Text>
              <Text style={{ fontSize: 11, marginTop: 2, color: active ? C.accent : C.sub, fontWeight: '600' }}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Main />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
