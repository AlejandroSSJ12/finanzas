# Finanzas

App móvil de uso personal para llevar el control de mis pagos: tarjetas de crédito, compras a meses, créditos, deudas y cuánto me sobra cada quincena.

Hecha con Expo (React Native + TypeScript) para Android. Todo vive en el teléfono; no hay servidor ni cuentas.

## Qué hace

- **Tarjetas**: cada tarjeta tiene su día de corte y día de pago. Las compras se asignan solas al corte que les toca y la app calcula en qué mes se paga cada mensualidad.
  - Compras de contado o a MSI, nuevas (por fecha) o que ya venía pagando (por meses restantes).
  - **Cargos fijos** sin fin (Totalplay, gym, streaming) con día de cobro.
  - Cargos que **varían** (casetas/TAG): se aparta un monto fijo cada quincena.
  - Tarjetas de otra persona (ej. de mi mamá): lo que debo en ellas se suma a lo que le debo.
- **Créditos** (carro, préstamos): mensualidad fija con día de pago, avance, meses restantes y fecha de término. Se pueden registrar pagos de otra cantidad; lo extra reduce el saldo y acorta el plazo.
- **Deudas con personas**: monto, abonos y abono fijo opcional por quincena.
- **Quincenas**: el resumen muestra la quincena actual y la siguiente con el ingreso, todo lo que hay que apartar y cuánto sobra.
  - Cobro el 15 y el último día del mes. Lo que vence del 15 a fin de mes sale de la quincena del 15; lo que vence del 1 al 14 sale de la quincena de fin del mes anterior.
  - Tarjetas y créditos pueden apartarse **mitad y mitad** entre las dos quincenas antes del pago.
- **Por mes**: proyección de 12 meses con lo que se paga de tarjetas y créditos y el libre estimado.
- **Lista**: todo lo que debo en un solo lugar, ordenable por fecha de término, saldo o pago mensual.
- **Marcar pagado / deshacer** por tarjeta y crédito.
- **Respaldo**: exportar e importar todos los datos como texto JSON (Ajustes).

## Estructura

```
App.tsx              navegación por pestañas
src/types.ts         modelo de datos
src/logic.ts         cálculos: cortes, mensualidades, quincenas, proyección
src/store.tsx        estado global + persistencia en AsyncStorage
src/forms.tsx        formularios (tarjeta, compra, crédito, gasto, deuda, abono)
src/ui.tsx           componentes y tema
src/screens/         Resumen, Lista, Tarjetas, Por mes, Deudas, Ajustes
```

## Desarrollo

```bash
npm install
npx expo start        # abrir con Expo Go en el teléfono
npx tsc --noEmit      # typecheck
npx expo lint         # lint
```

## Generar el APK

Se compila en la nube con EAS (perfil `preview` en `eas.json`, genera un `.apk` instalable):

```bash
npx eas-cli@latest build -p android --profile preview
```

Al terminar da un link para descargar el APK. Para actualizar, se instala encima de la versión anterior; **no desinstalar**, porque eso borra los datos.

## Datos

Los datos se guardan solo en el teléfono (AsyncStorage). Este repo no contiene información financiera. Para no perder nada, exportar el respaldo desde Ajustes de vez en cuando.
