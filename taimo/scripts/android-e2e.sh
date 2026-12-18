#!/usr/bin/env bash
# Prueba de punta a punta en un emulador Android (la lanza GitHub Actions):
# instala el APK, da el permiso de notificaciones, abre la app, simula avisos
# de pago y comprueba que Taimo los apunta, que ignora lo que no es un pago y
# que la app no se cierra en ningún momento.
# Uso: android-e2e.sh ruta/al/taimo.apk carpeta-de-resultados
set -uo pipefail
APK="$1"
OUT="${2:-e2e-out}"
PKG=app.taimo
LISTENER="$PKG/app.taimo.capture.TaimoNotificationListener"
mkdir -p "$OUT"
fail=0
ok() { echo "✅ $1"; }
ko() { echo "::error::❌ $1"; fail=1; }
# Guarda lo que hay en pantalla (reintenta: con animaciones, uiautomator a veces falla) y lo escribe en el registro.
dump_ui() {
  local i
  for i in 1 2 3 4 5; do
    adb shell rm -f /sdcard/ui.xml
    adb shell uiautomator dump /sdcard/ui.xml 2>&1 | tail -1
    adb exec-out cat /sdcard/ui.xml > "$1" 2>/dev/null
    grep -q "<node" "$1" && break
    sleep 2
  done
  echo "   En pantalla: $(grep -o 'text="[^"]\+"' "$1" | sed 's/text=//' | head -25 | tr '\n' ' ')"
}
# Desliza la pantalla hacia arriba según el tamaño real de la pantalla del emulador.
swipe_up() {
  local size w h
  size=$(adb shell wm size | grep -o '[0-9]\+x[0-9]\+' | tail -1)
  w=${size%x*}; h=${size#*x}
  [ -n "$w" ] && [ -n "$h" ] || { w=1080; h=1920; }
  adb shell input swipe $((w / 2)) $((h * 3 / 4)) $((w / 2)) $((h / 4)) 400
}
# Toca el elemento de la pantalla cuyo texto (o pista, o descripción) es exactamente $1. Devuelve 1 si no está.
tap_text() {
  dump_ui "$OUT/ui-tmp.xml"
  local xy
  xy=$(python3 - "$OUT/ui-tmp.xml" "$1" <<'PY'
import re, sys, xml.etree.ElementTree as ET
want = sys.argv[2]
try:
    root = ET.parse(sys.argv[1]).getroot()
except Exception:
    sys.exit(0)
for n in root.iter('node'):
    if want in (n.get('text'), n.get('hint'), n.get('content-desc')):
        a, b, c, d = map(int, re.findall(r'\d+', n.get('bounds')))
        print((a + c) // 2, (b + d) // 2)
        break
PY
)
  if [ -z "$xy" ] && [ "${2:-}" != "noscroll" ]; then
    # Puede estar más abajo: se desliza hacia arriba y se vuelve a mirar.
    swipe_up
    sleep 1
    tap_text "$1" noscroll
    return $?
  fi
  [ -n "$xy" ] || { echo "   No encuentro «$1» en pantalla"; return 1; }
  adb shell input tap $xy
  sleep 2
}

adb install -r "$APK" || { echo "::error::No se pudo instalar el APK"; exit 1; }
adb shell pm grant "$PKG" android.permission.POST_NOTIFICATIONS 2>/dev/null || true
adb shell cmd notification allow_listener "$LISTENER" || ko "No se pudo dar el acceso a notificaciones"
adb logcat -c

# 1) La app arranca y sigue viva.
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null
sleep 25
adb exec-out screencap -p > "$OUT/1-arranque.png"
if adb shell pidof "$PKG" >/dev/null; then ok "La app arranca"; else ko "La app no sigue abierta tras arrancar"; fi
echo "Arranque:"
dump_ui "$OUT/ui-arranque.xml"

# 2) El lector de avisos está conectado.
if adb shell dumpsys notification | grep -q "app.taimo.capture.TaimoNotificationListener"; then
  ok "El lector de avisos está activo"
else
  ko "El lector de avisos no aparece en dumpsys notification"
fi

# adb shell junta los argumentos en una sola línea: hay que entrecomillar para el móvil.
post() { adb shell "cmd notification post -S bigtext -t '$2' '$1' '$3'" >/dev/null; }
# Avisos propios de Taimo: «⚡ 12,40 EUR logged in Taimo» (inglés en el emulador) o «apuntados en Taimo».
TAIMO_SAYS="logged in Taimo\|apuntados en Taimo"
taimo_says() { adb shell dumpsys notification --noredact | grep -c "$TAIMO_SAYS" || true; }

# 3) Un aviso de pago se apunta (Taimo publica «⚡ … apuntados/logged in Taimo»).
before=$(taimo_says)
post pago1 "BBVA" "Pago con tarjeta ****1234 de 12,40 EUR en MERCADONA"
sleep 6
after=$(taimo_says)
if [ "$after" -gt "$before" ]; then ok "Un pago con tarjeta se detecta al instante"; else ko "El pago de prueba no se ha detectado"; fi

# 4) Un SMS del banco con saldo: coge el importe del pago, no el saldo.
post pago2 "Santander" "Compra con tarjeta *5678 de 8,90 EUR en BURGER KING. Saldo disponible 1.234,56 EUR"
sleep 6
if adb shell dumpsys notification --noredact | grep -q "8,90 EUR \(logged\|apuntados\)"; then ok "Coge el importe del pago y no el saldo"; else ko "No se ha detectado el SMS del banco con saldo"; fi

# 5) Lo que no es un pago no se apunta (dinero recibido, códigos).
before=$(taimo_says)
post nopago1 "Bizum" "Has recibido 20,00 EUR de Ana"
post nopago2 "BBVA" "Tu código de verificación es 123456"
post nopago3 "BBVA" "Se ha anulado la compra con tarjeta ****1234 de 12,00 EUR en ZARA"
post nopago4 "Santander" "Retirada de efectivo de 50,00 EUR en cajero con tu tarjeta *5678"
post nopago5 "BBVA" "Código para confirmar tu compra con tarjeta ****1234 de 12,40 EUR en AMAZON: 123456"
# Un amigo que habla de pagar (SMS) y el mismo aviso del banco repetido (el banco lo actualiza).
post nopago6 "Ana" "He pagado 30 EUR de la cena con la tarjeta"
post pago1 "BBVA" "Pago con tarjeta ****1234 de 12,40 EUR en MERCADONA"
sleep 6
after=$(taimo_says)
if [ "$after" -eq "$before" ]; then ok "Ignora dinero recibido, códigos, compras anuladas, cajero, el código de compra online, el SMS de un amigo y el aviso repetido"; else ko "Ha apuntado algo que no era un pago"; fi

# 6) Al volver a la app, los pagos se convierten en gastos sin cerrarse.
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null
sleep 10
adb exec-out screencap -p > "$OUT/2-con-pagos.png"
if adb shell pidof "$PKG" >/dev/null; then ok "La app sigue abierta tras recibir los pagos"; else ko "La app se ha cerrado al procesar los pagos"; fi
# 6b) Y salen en la lista de pagos de la app, con su comercio (antes, la bienvenida: nombre y listo).
echo "Bienvenida:"
if tap_text "Get started"; then
  tap_text "Your name" && adb shell input text "Fernando"
  sleep 1
  # Cerrar el teclado para que no tape el botón.
  adb shell dumpsys input_method | grep -q "mInputShown=true" && adb shell input keyevent 4 && sleep 1
  tap_text "Done" || ko "No se pudo terminar la bienvenida"
  sleep 4
fi
adb shell am start -W -a android.intent.action.VIEW -d "taimo:///" "$PKG" >/dev/null 2>&1
sleep 6
adb exec-out screencap -p > "$OUT/3-lista-de-pagos.png"
dump_ui "$OUT/pantalla.xml"
# Con la tarjeta del mes arriba, la lista empieza más abajo: se desliza y se junta lo que se ve.
if ! { grep -qi "mercadona" "$OUT/pantalla.xml" && grep -qi "burger king" "$OUT/pantalla.xml"; }; then
  echo "   Tamaño de pantalla: $(adb shell wm size | tail -1)"
  swipe_up
  sleep 2
  adb exec-out screencap -p > "$OUT/3b-lista-de-pagos.png"
  dump_ui "$OUT/pantalla-abajo.xml"
  cat "$OUT/pantalla-abajo.xml" >> "$OUT/pantalla.xml"
fi
if grep -qi "mercadona" "$OUT/pantalla.xml" && grep -qi "burger king" "$OUT/pantalla.xml"; then ok "Los pagos aparecen en la lista de la app"; else ko "Los pagos no aparecen en la lista de la app"; fi
if grep -qi "zara\|cajero\|amazon" "$OUT/pantalla.xml"; then ko "Aparece en la lista algo que no era un pago"; else ok "En la lista no hay nada que no sea un pago"; fi

# 6c) Cada pantalla se abre sin el aviso «Something went wrong» (fallos que solo salen en Android de verdad).
for route in gasto carpetas carpeta ajustes dividir suscripciones devuelve recap mesa-nueva automation settings language opinion add stats; do
  adb shell am start -W -a android.intent.action.VIEW -d "taimo:///$route" "$PKG" >/dev/null 2>&1
  sleep 4
  dump_ui "$OUT/pantalla-$route.xml" >/dev/null
  if grep -q "Something went wrong\|Algo ha fallado" "$OUT/pantalla-$route.xml"; then
    ko "La pantalla /$route muestra un error"
    adb exec-out screencap -p > "$OUT/error-$route.png"
    adb logcat -d | grep -E "ReactNativeJS|Error" | tail -15
    # Volver a empezar para seguir probando las demás.
    adb shell am force-stop "$PKG"; adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null; sleep 8
  else
    ok "La pantalla /$route se abre bien"
  fi
done

# 7) Ningún cierre inesperado en todo el rato.
adb logcat -d > "$OUT/logcat.txt"
if grep -E "FATAL EXCEPTION|AndroidRuntime: (FATAL|Process: $PKG)" "$OUT/logcat.txt" | grep -q .; then
  ko "La app se ha cerrado sola (ver logcat.txt)"
  grep -A30 "FATAL EXCEPTION" "$OUT/logcat.txt" | head -60
else
  ok "Sin cierres inesperados"
fi
adb shell dumpsys notification --noredact > "$OUT/notificaciones.txt"

exit $fail
