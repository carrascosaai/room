# Taimo: plan de pruebas

*20 de diciembre de 2026*

Las pruebas automáticas comprueban la lógica. **No sustituyen a probar en móviles de verdad con bancos de verdad.** Este plan separa lo que ya se comprueba solo y lo que tiene que comprobar una persona.

---

## 1. Lo que ya se comprueba solo, en cada envío a GitHub

| Qué | Cómo | Resultado hoy |
|---|---|---|
| Tipos (TypeScript) | `npx tsc --noEmit` | Sin errores |
| Lógica | `npx vitest run`: 75 archivos y 2384 pruebas | 2383 pasan y 1 se salta (`sync.integration`, que necesita un Supabase local) |
| Reglas de avisos en Android | `java scripts/CheckRules.java …` | Todas compilan (nuevo) |
| Compilación Android | `gradlew assembleRelease` (arm64) | Verde (84120e1) |
| De principio a fin en Android | `scripts/android-e2e.sh`: emulador Android 14, APK x86_64, aviso de banco simulado → gasto apuntado | Verde |
| Permisos del APK | El manifiesto tiene el lector de avisos y no tiene `SYSTEM_ALERT_WINDOW` | Nuevo |

**A mano, en local (no en CI):** recorrido de 49 pantallas en la web con datos y vacía (Playwright). Hoy: 0 errores.

### Casos límite que ya cubren las pruebas

| Caso | Archivo de pruebas |
|---|---|
| Importe 0, negativos, «1.234», «0,001», «1.000.000», símbolos y códigos de 155 monedas | `notices-amounts`, `domain`, `round8` |
| Importes enormes o comercios muy largos en enlaces y capturas | `security`, `table-fuzz`, `paylink` |
| Duplicados: mismo pago en el banco y en Wallet; a mano y luego aviso; aviso repetido | `dup-crossapp`, `capture-notice` |
| Avisos incompletos, publicidad, devoluciones, denegados | `bank-ads`, `notices-*`, `refund` |
| Fecha del aviso distinta de la de llegada; fin de mes; días 29–31 | `notice-date`, `groups2` |
| Repartos con céntimos (10 € / 3), pesos, varias monedas | `groups-fuzz`, `groups2`, `features*` |
| Datos guardados rotos o a medias; JSON corrupto | `persist`, `hydrate-junk` |
| Copias de seguridad: leer, archivos falsos, restaurar, nube sin ingresos | `security`, `import-fuzz` |
| Extractos de banco (CSV, OFX, QIF, CAMT, MT940) rotos o raros | `bankfiles`, `import-fuzz` |
| Traducciones: todas las claves en los 20 idiomas, `{marcadores}` iguales | `i18n`, `i18n-placeholders` |

**No cubierto automáticamente:** cambio de zona horaria con el móvil en marcha, pérdida de conexión en mitad de una sincronización real (no hay servidor), y compilación de iOS.

---

## 2. Pruebas en móviles reales (las tiene que hacer una persona)

Apunta cada resultado en una hoja con estas columnas:

| Móvil y Android/iOS | Banco | Prueba | ¿Bien? | Captura del aviso (tapando datos) | Notas |
|---|---|---|---|---|---|

### 2.1 Móviles Android mínimos

| Marca | Por qué |
|---|---|
| Samsung (One UI 6 o 7) | La marca más usada en España. El socio ya tiene uno. |
| Xiaomi o Redmi (HyperOS o MIUI) | Cierra apps en segundo plano de forma agresiva. |
| Google Pixel o Motorola (Android casi puro) | Comportamiento «de referencia». |
| Oppo o Realme | Restricciones de batería propias. |
| Un móvil con Android 8 o 9 | Para comprobar que funciona en versiones antiguas (el mínimo es Android 7). |

### 2.2 Prueba de captura en Android

Hazla con cada banco que tengas: BBVA, Santander, CaixaBank, ING, Revolut, N26, Openbank, imagin…

| # | Prueba | Resultado esperado |
|---|---|---|
| 1 | Instalar, abrir y activar el acceso a notificaciones | Taimo sale en la lista y el interruptor se queda activado. Si el APK está instalado a mano, en Android 13+ hay que «Permitir ajustes restringidos» y la app lo explica. |
| 2 | Pagar con la tarjeta **física** en una tienda | El gasto aparece en menos de 1 minuto al abrir Taimo, con importe, comercio y carpeta correctos. |
| 3 | Pagar con el **móvil** (Google Wallet) | Aparece **una sola vez**, aunque avisen el banco y Wallet. |
| 4 | Compra **online** | Se apunta si el banco avisa. |
| 5 | Pagar con la **app cerrada** (deslizada fuera de recientes) | Al abrir Taimo, el gasto está. |
| 6 | **Reiniciar el móvil**, sin abrir Taimo, y pagar | Al abrir Taimo, el gasto está. |
| 7 | Dejar el móvil **2 días sin abrir Taimo** y pagar | Se apunta. Si no, poner la batería en «Sin restricciones» y repetir. |
| 8 | Recibir un **Bizum** | **No** es gasto. Aparece en «dinero recibido». |
| 9 | Recibir **publicidad** del banco con un importe | **No** se apunta. |
| 10 | Sacar del **cajero** | **No** es gasto. Va al monedero; la comisión sí es gasto. |
| 11 | Pasar dinero a **Revolut** desde otro banco | **No** es gasto. Taimo pregunta una vez «¿apunta lo que pagas con Revolut?». |
| 12 | **Devolución** de una tienda | Pregunta si resta el gasto. |
| 13 | Compra **denegada** | **No** se apunta. |
| 14 | Avisos del banco **ocultos en la pantalla de bloqueo** | Se apuntan igual (el lector recibe el texto completo). |
| 15 | Notificaciones del banco **desactivadas** | **No** se apunta (esperado). La app no debe fallar. |
| 16 | Usar la app con **200 o más gastos** | Se abre en menos de 2 segundos y la lista va fluida. |

**Si un pago no se apunta:**
1. Activa «Modo comprobación» en la pantalla «Automático».
2. Repite el pago.
3. Manda desde «Danos tu opinión» el aviso que no se entendió. **Tapa los datos personales.**

### 2.3 Prueba en iPhone

Necesita TestFlight, y por tanto la cuenta de Apple. **Nada de esta parte se ha probado aún en un iPhone real con la app firmada.**

| # | Prueba | Resultado esperado |
|---|---|---|
| 1 | Instalar desde TestFlight y ver en qué iOS funciona | Anotar la versión mínima real. |
| 2 | Crear el atajo «Transacción» siguiendo la guía de la app | Se puede hacer sin ayuda en menos de 3 minutos. Si no, mejorar la guía. |
| 3 | Pagar con **Apple Pay** (móvil y reloj) | Se apunta solo, sin tocar nada. |
| 4 | Pagar con Apple Pay con **Taimo cerrada** | Se apunta. Anotar si Atajos abre la app o lo hace en segundo plano. |
| 5 | iOS 27: atajo «Al recibir una notificación de BBVA» → acción de Taimo | Se apunta un pago con tarjeta física. |
| 6 | Mismo pago por Apple Pay y aviso del banco | Cuenta **una vez**. |
| 7 | Siri: «Apunta 5 euros en café en Taimo» | Se apunta. |
| 8 | Widget en la pantalla de inicio (iOS 17+) | Muestra lo que queda del mes. Con el modo discreto, oculta las cantidades. |
| 9 | Face ID | Pide la cara al abrir. Si fallas, ofrece el código del iPhone. |
| 10 | Foto de un ticket | Lee el total y los productos. |

### 2.4 Resto de funciones (en un Android y un iPhone)

| Función | Prueba |
|---|---|
| Gasto a mano | Crear, editar, cambiar la carpeta (se recuerda para ese comercio), borrar, deshacer. |
| Presupuesto | Poner un límite y comprobar que «hoy puedes gastar» cambia al apuntar. |
| «Paga tu parte» | Foto del ticket → QR → abrir con otro móvil **sin Taimo** → marcar lo suyo → «Pagar con Bizum» → volver por WhatsApp → abrir en el móvil de quien pagó → sale «dice que ha pagado». |
| Enlace de pago | Abrirlo en un navegador sin Taimo. Copiar el IBAN y el número de Bizum. |
| Grupo de piso | Gastos fijos, reparto por pesos, saldar cuentas. |
| Copia en archivo | Exportar → borrar todo → importar → está todo. |
| Exportar CSV | Abrirlo en Excel en español: columnas bien separadas. |
| Importar extracto | El CSV del banco real de cada probador. |
| Modo discreto | Las cantidades se ocultan en el inicio, el widget y los avisos. |
| Borrar todos mis datos | Tras borrar y volver a entrar, no aparece ningún pago viejo (tampoco los pendientes de Android). |
| Modo sencillo | La letra es más grande y la app sigue siendo usable. |
| Idiomas | Cambiar a catalán, inglés y alemán; ningún texto cortado. |
| Accesibilidad | TalkBack (Android) y VoiceOver (iPhone): los botones de solo icono se leen con nombre. |

### 2.5 Cuando exista el servidor Supabase

| Prueba | Resultado esperado |
|---|---|
| Crear un grupo y compartirlo | Llega el enlace. Otro móvil se une con él. |
| Apuntar en un móvil | Aparece en el otro (tirar hacia abajo para refrescar). |
| Editar el mismo gasto en dos móviles sin conexión y conectar | Gana el último cambio. No se duplica. |
| Unirse con un código inventado | «Grupo no encontrado». |
| Iniciar sesión con Apple y con Google | Funciona. La copia se sube. |
| Copia en la nube | Restaurar en otro móvil. En la copia **no** están la nómina, los Bizum recibidos, los saldos ni lo que ganas. Comprobarlo en la tabla `taimo_backups`. |
| Borrar cuenta | Desaparece la fila de `taimo_backups` y el usuario de Auth. |
| Seguridad | Con la clave pública (anon), intentar leer las tablas directamente (`select * from taimo_expenses`): **debe fallar**. |

---

## 3. Cuándo se da por buena la beta

- **≥ 90 %** de los pagos con tarjeta de los probadores Android se apuntan solos, sin duplicados.
- **0** avisos de publicidad o Bizum recibidos apuntados como gasto.
- **0** pérdidas de datos y **0** cierres inesperados repetidos (mirar en Play Console → Android vitals).
- **≥ 70 %** de los probadores de iPhone consiguen crear el atajo solos.
