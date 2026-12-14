# Historial

Formato por sesion (la mas reciente arriba, maximo 8 lineas):

## AAAA-MM-DD HH:MM
- Tarea:
- Hecho:
- Verificacion: build/test/e2e (ok o fallo), capturas en `artifacts/`
- Preview Vercel: URL o "no comprobada (motivo)"
- Siguiente:
- Bloqueos:

## 2026-12-14 09:30
- Tarea: Fase 3 "Controles de umbral de entrada por seguidor en la UI de CC".
- Hecho: src/ui/output-panel.ts con "Entrada minima" y "Entrada maxima" por seguidor (volumen y timbre), pista explicativa y guardado en `salida` (perfil). Un umbral invertido o vacio conserva el anterior en vez de volver a 0..127. 3 tests jsdom en test/output-panel-cc.test.ts y e2e nuevo e2e/cc-umbral.spec.ts (validacion, >= 44 px, persiste tras recargar, sin scroll horizontal).
- Verificacion: build, test (227), lint y e2e (35) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Captura `artifacts/cc-umbral.png`.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: backlog sin `[ ]`; la proxima sesion debe anadir tarea segun SPEC.md.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-11 09:15
- Tarea: Fase 3 "Umbral de entrada minimo y maximo por seguidor de CC" (SPEC.md 5).
- Hecho: src/audio/cc.ts con `inMin`/`inMax` (0..127, inMin < inMax; vacio o invertido vuelve a 0..127) por ruta y `applyInputThreshold`, aplicado antes del suavizado y del rango de salida; por defecto igual que antes. output-panel.ts conserva el umbral al leer la UI. 3 tests nuevos en test/cc.test.ts. Sin UI nueva, por eso sin e2e nuevo; se anade la tarea de controles.
- Verificacion: build, test (224), lint y e2e (34) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Sin capturas nuevas.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: Controles de umbral de entrada por seguidor en la UI de CC, e2e 375x812.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-10 09:15
- Tarea: Fase 3 "Rango de salida y suavizado de CC (2/2)": controles en la UI de CC y guardado en perfil.
- Hecho: src/ui/output-panel.ts con "Salida minima", "Salida maxima" (0..127, invertible) y "Suavizado (%)" (0..95) por seguidor (volumen y timbre), pista de inversion; se guardan en `salida` (parte del perfil). 3 tests jsdom en test/output-panel-cc.test.ts y e2e nuevo e2e/cc-rango.spec.ts (limites, >= 44 px, persiste tras recargar).
- Verificacion: build, test (221), lint y e2e (34) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Captura `artifacts/cc-rango.png`.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: Umbral de entrada minimo y maximo por seguidor de CC.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-09 09:10
- Tarea: backlog sin `[ ]`; se anade en Fase 3 "Rango de salida y suavizado de CC" (SPEC.md 5: rango de salida y respuesta por seguidor; la app solo tenia CC, canal y on/off), partida en 2. Hecha la 1/2. Tambien se anade "Umbral de entrada minimo y maximo por seguidor de CC".
- Hecho: src/audio/cc.ts con `outMin`, `outMax` (0..127, invertible) y `smoothing` (0..0.95, defecto 0.6 = coeficiente 0.4 de antes) por ruta, `scaleToRange`, y al callar se manda el minimo del rango. Saneado retrocompatible; output-panel.ts conserva los campos nuevos al leer la UI. 4 tests nuevos en test/cc.test.ts. Sin UI nueva, por eso sin e2e nuevo.
- Verificacion: build, test (218), lint y e2e (33) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Sin capturas nuevas.
- Preview Vercel: produccion no comprobada (red, curl sin respuesta).
- Siguiente: Rango de salida y suavizado de CC (2/2): controles en la UI de CC y guardado en perfil, e2e 375x812.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-08 13:00
- Tarea: auditoria semanal (diff de 7 dias, 8 commits: AudioContext dentro del gesto, calibracion ligada a la entrada del motor, hasta 8 triggers, 12 ejemplos con indicadores).
- Hallazgos: los dos AUDIT de la semana pasada estan bien resueltos; `openAudioContext` crea y reanuda de forma sincrona y `withOpenedContext` cierra el contexto si falla la carga. Sin asignaciones nuevas en el worklet.
- Hallazgos: Quitar o Borrar con un sonido armado no desincroniza el worklet (`syncEngine` reenvia `arm`), pero no habia test que lo cubriera. Un golpe ya en vuelo al quitar un slot puede llegar con el indice antiguo (ventana de milisegundos, impacto minimo).
- Hallazgos: sin marcas ni rayas largas; botones >= 44px, fila de 12 indicadores de unos 260px y sin desborde a 375px con 8 triggers.
- Arreglados: test/triggers-armed.test.ts (jsdom, 3 tests) fija que el worklet sigue al slot armado al quitar y borrar. PROGRESS.md con 14 entradas: no hace falta resumir.
- Tareas creadas: ninguna.
- Verificacion: build, test (214) y e2e (33) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium.

## 2026-12-08 09:15
- Tarea: backlog sin `[ ]`; se anade y hace en Fase 2 "Ejemplos por trigger" (SPEC.md 3: hasta 12 ejemplos por trigger y un indicador que se ilumina por ejemplo; la app guardaba 20 y solo mostraba texto).
- Hecho: `MAX_EXAMPLES_PER_SLOT` pasa a 12 (el saneado conserva los 12 mas recientes) y `exampleLights` en src/beat/slots.ts; src/ui/triggers.ts muestra "N de 12 ejemplos" y una fila de 12 indicadores (`.luces`, rol img con etiqueta). 2 tests en test/slots.test.ts y e2e/triggers.spec.ts comprueba 5 de 12 encendidos.
- Verificacion: build, test (211), lint y e2e (33) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Capturas `artifacts/triggers-listo.png` y `artifacts/pestana-beatbox.png`.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: no quedan tareas `[ ]`; probar en movil real (iOS y Android) con 8 triggers entrenados.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-07 09:15
- Tarea: Fase 2 "Hasta 8 triggers (2/2)": botones Anadir y Quitar en la pestana Triggers.
- Hecho: src/ui/triggers.ts con boton "Anadir trigger" (desactivado con 8), "Quitar" por sonido (desactivado con 4), contador "N de 8 triggers"; pads, motor (ejemplos y voces) y guardado en `triggers` (parte del perfil) siguen el numero de slots. `armedAfterRemove` en src/beat/slots.ts ajusta el slot armado al quitar. El boton Borrar pasa a etiquetarse "Borrar ejemplos del sonido N". 1 test nuevo y e2e/triggers-numero.spec.ts.
- Verificacion: build, test (209), lint y e2e (33) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Captura `artifacts/triggers-numero.png`.
- Preview Vercel: produccion no comprobada (red, curl sin respuesta).
- Siguiente: no quedan tareas `[ ]`; probar en movil real (iOS y Android) con 8 triggers entrenados.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-04 09:15
- Tarea: backlog sin `[ ]`; se anade en Fase 2 "Hasta 8 triggers" (SPEC.md 3 admite hasta 8 por perfil, la app tenia 4 fijos), partida en 2. Hecha la 1/2.
- Hecho: src/beat/slots.ts con `MIN_SLOTS` (4), `MAX_SLOTS` (8), `slotDefault` (valores propios: Palmada, Charles abierto, Aro, Tom agudo), `addSlot` y `removeSlot` (no baja de 4; los ejemplos se reindexan); `sanitizeSlots` conserva perfiles de 4 a 8 slots y recorta el resto. 3 tests en test/slots.test.ts. Sin cambios de UI, por eso sin e2e nuevo.
- Verificacion: build, test (208), lint y e2e (32) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Sin capturas nuevas.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: Hasta 8 triggers (2/2): botones Anadir y Quitar en la pestana Triggers, motor y kit con numero variable de slots, guardado en perfil, e2e.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-03 09:15
- Tarea: Fase 5 "AUDIT: calibracion ligada a la entrada que usa el motor".
- Hecho: src/calibration.ts con `calibrationInput` (con micro activo, la entrada del motor) y `calibrationOnSelect` (no aplica con micro activo); main.ts guarda la entrada con la que arranca el motor, calibra sobre ella y aplica la calibracion de la nueva entrada al reactivar el micro si se cambio con el micro activo. 4 tests en test/calibration-input.test.ts; e2e/calibracion-dispositivo.spec.ts ampliado (fallaba sin el arreglo).
- Verificacion: build, test (205), lint y e2e (32) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Captura `artifacts/calibracion-dispositivo.png`.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: no quedan tareas `[ ]`; probar en movil real (iOS y Android). Nota: Chromium expone el id `default`, que comparte clave con "Predeterminada" (mismo dispositivo del sistema).
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-02 09:15
- Tarea: Fase 5 "AUDIT: import previo al AudioContext en iOS".
- Hecho: src/audio/open-context.ts con `openAudioContext` (crea y pide resume de forma sincrona) y `withOpenedContext` (cierra el contexto si falla la carga); main.ts abre el contexto en el click antes de `import('./audio/engine')` y lo pasa a `startEngine` (nuevo parametro opcional). 4 tests en test/open-context.test.ts y e2e/contexto-gesto.spec.ts, que fallaba sin el arreglo.
- Verificacion: build, test (201), lint y e2e (32) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Captura `artifacts/contexto-gesto.png`.
- Preview Vercel: produccion no comprobada (red, curl sin respuesta).
- Siguiente: AUDIT de Fase 5: calibracion ligada al deviceId real de la pista en uso.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-01 12:00
- Tarea: auditoria semanal (diff de 7 dias, 10 commits: teclado con escala y acorde, pegajosidad con tiempo de cambio, calibracion por dispositivo).
- Hallazgos: al pulsar "Detener" el worklet deja de informar y el teclado se quedaba con la nota (`suena`) y el acorde (`acorde`) marcados, y el texto del acorde visible. Corregido.
- Hallazgos: main.ts hace `await import('./audio/engine')` antes de crear el AudioContext, contra el comentario de engine.ts: en iOS la carga en frio puede perder el gesto (previo, desde 10-27).
- Hallazgos: la calibracion se guarda y aplica segun `select.value`, no segun la entrada que usa el motor; con el micro activo, cambiar de entrada aplica un umbral de otro dispositivo.
- Hallazgos: `changeTimeMs` es aritmetica pura en el worklet (sin reservas); con la pegajosidad por defecto el tiempo de cambio sigue en 50 ms. Sin marcas ni rayas largas; teclas >= 44px y sin desborde a 375px.
- Arreglados: limpieza de teclado y acorde al detener el micro (src/main.ts), e2e nuevo en e2e/teclado-acorde.spec.ts que fallaba sin el arreglo. PROGRESS.md resumido (17 entradas).
- Tareas creadas: 2 "AUDIT:" al principio de Fase 5 (import previo al AudioContext en iOS, calibracion ligada al dispositivo en uso).
- Verificacion: build, test (197), lint y e2e (31) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium.

## 2026-12-01 09:15
- Tarea: Fase 4 "Calibracion por dispositivo (2/2)": guardar, marcar y aplicar por entrada.
- Hecho: main.ts guarda el resultado de la calibracion para la entrada elegida (`rememberCalibration`), el selector muestra "(calibrado)" en los dispositivos con calibracion (`deviceOptionLabel` en src/calibration.ts) y al cambiar de entrada aplica su umbral y rango. 1 test nuevo y e2e/calibracion-dispositivo.spec.ts.
- Verificacion: build, test (197), lint y e2e (30) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Captura `artifacts/calibracion-dispositivo.png`.
- Preview Vercel: produccion no comprobada (red, curl sin respuesta).
- Siguiente: no quedan tareas `[ ]`; probar en movil real (iOS y Android) y afinar umbrales con voz real.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-11-30 09:15
- Tarea: backlog sin `[ ]`; se anade en Fase 4 "Calibracion por dispositivo" (SPEC.md 1: recordar que dispositivos ya estan calibrados, guardado por `deviceId`; faltaba), partida en 2. Hecha la 1/2.
- Hecho: en src/calibration.ts almacen de calibraciones por dispositivo (`rememberCalibration`, `calibrationFor`, `isCalibrated`, `sanitizeCalibrations`, `loadCalibrations`/`saveCalibrations` en localStorage `calibraciones`); sin deviceId usa `default`; maximo 16 dispositivos, olvida el mas antiguo. 7 tests en test/calibration-store.test.ts. Sin cambios de UI, por eso sin e2e nuevo.
- Verificacion: build, test (196), lint y e2e (29) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Sin capturas nuevas.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: Calibracion por dispositivo (2/2): guardar al terminar, marcar dispositivos calibrados en el selector y aplicar al cambiar de entrada, e2e.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-11-27 09:15
- Tarea: backlog sin `[ ]`; se anade y hace en Fase 1 "Pegajosidad completa" (SPEC.md 2 pide histeresis y tiempo minimo; el control solo movia la histeresis).
- Hecho: `changeTimeMs` en src/audio/segmenter.ts escala el tiempo de cambio con la pegajosidad (0: 25 ms, 0,25 por defecto: 50 ms sin cambios, 1: 125 ms); el segmentador lo usa y `setOptions` lo aplica en caliente. 4 tests nuevos en test/segmenter.test.ts. Sin cambios de UI, por eso sin e2e nuevo.
- Verificacion: build, test (189), lint y e2e (29) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Sin capturas nuevas.
- Preview Vercel: produccion no comprobada (red, curl sin respuesta).
- Siguiente: no quedan tareas `[ ]`; probar en movil real (iOS y Android) y afinar umbrales con voz real.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-11-26 09:15
- Tarea: Fase 1 "Teclado de salida (2/2)": marcar las notas extra del acorde que suena en modo acordes (SPEC.md 2).
- Hecho: `MuteKeyboard.setChord` en src/ui/keyboard.ts marca con clase `acorde` (barra inferior de acento) las clases de nota del acorde distintas de la cantada y lo anade a la etiqueta accesible; main.ts lo llama con cada evento de acordes (on marca, off limpia). No cambia el silenciado. 2 tests en test/wheel.test.ts y e2e nuevo e2e/teclado-acorde.spec.ts (Do sostenido por micro falso en Do mayor: marca E y G, no C, >= 44 px, se limpia en el silencio).
- Verificacion: build, test (185), lint y e2e (29) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium, dos pasadas completas. Captura `artifacts/teclado-acorde.png`.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: no quedan tareas `[ ]`; probar en movil real (iOS y Android) y afinar umbrales con voz real.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-11-25 09:15
- Tarea: backlog sin `[ ]`; se anade en Fase 1 "Teclado de salida" (SPEC.md 2: el teclado debe mostrar las restricciones de tonalidad y las notas extra de acordes, faltaba), partida en 2. Hecha la 1/2.
- Hecho: `MuteKeyboard.setScale` en src/ui/keyboard.ts marca con clase `fuera` (borde discontinuo, texto atenuado) las teclas fuera de tonica y escala, y lo anade a la etiqueta accesible; se llama desde refreshWheelScale en main.ts (cambio de tonica, escala, sugerencia aplicada y carga). No cambia el silenciado. 3 tests en test/wheel.test.ts y e2e nuevo en e2e/teclado.spec.ts (Sol mayor, 5 teclas fuera, >= 44 px, persiste tras recargar).
- Verificacion: build, test (183), lint y e2e (28) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Captura `artifacts/teclado-escala.png`.
- Preview Vercel: produccion no comprobada (red, curl sin respuesta).
- Siguiente: Teclado de salida (2/2): marcar las notas extra del acorde que suena en modo acordes.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-11-24 12:00
- Tarea: auditoria semanal (diff de 7 dias, 11 commits: silencios en acordes, duplicar perfiles, rueda tactil, aviso Listo. de triggers).
- Hallazgos: la rueda silenciaba en `pointerdown`: en movil, empezar a desplazar la pagina con el dedo sobre la rueda silenciaba una nota sin querer. Corregido.
- Hallazgos: sin cambios en worklet ni motor; `wheel.update` repinta 12 sectores por informe en el hilo principal (coste minimo). Sin marcas nuevas ni rayas largas.
- Hallazgos: sectores de la rueda >= 44px (ancho maximo 280px, anillo de ~51px); `PitchWheel.mutedSet` solo se usa en tests. Tests nuevos prueban comportamiento real.
- Arreglados: rueda usa `click` en vez de `pointerdown` (src/ui/wheel.ts), test de que un pointerdown suelto no silencia. PROGRESS.md resumido (16 entradas).
- Tareas creadas: ninguna.
- Verificacion: build, test (180), lint y e2e (27) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium.

## 2026-11-24 09:15
- Tarea: backlog sin `[ ]`; se anade y hace en Fase 5 "Aviso Listo. de grabacion de triggers" (sugerido en la sesion anterior).
- Hecho: src/beat/slots.ts con `READY_HOLD_MS` (2,5 s) y `hitMayOverwriteStatus`; en src/ui/triggers.ts los golpes no sustituyen "Listo." durante ese tiempo (se anula al grabar de nuevo o parar el motor). Test unitario y e2e/triggers.spec.ts comprueba que "Listo." sigue visible 0,8 s despues.
- Verificacion: build, test (179), lint y e2e (27) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium; triggers.spec.ts:32 6 de 6 repeticiones ok. Captura `artifacts/triggers-listo.png`.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: no quedan tareas `[ ]`; probar en movil real (iOS y Android) y afinar umbrales con voz real.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## Resumen hasta 2026-11-23
- Fase 0: Vite 8 + TS 6 estricto, ESLint 10, Vitest 5, Playwright 1.64 a 375x812 (aqui hace falta CHROMIUM_PATH=/opt/pw-browsers/chromium). PWA propia, getUserMedia + AudioWorklet.
- Fase 1: YIN con diezmado, segmentacion con histeresis, cuantizacion a escala, sinte interno, Web MIDI, pitch bend, latencia, teclado de silenciado, rueda de afinacion tactil (silencia por sector, sincronizada con el teclado), sugerencia de tonalidad.
- Fase 2: onsets, MFCC en el worklet, k-NN entrenado por el usuario, kit interno, velocidad por energia; e2e/triggers.spec.ts estabilizado (espera a "5 ejemplos").
- Fase 3: acordes diatonicos con variantes, bajo e inversiones, CC por volumen y timbre, octava, rango, canales, presets de sinte, mapeos Pop y Pop avanzado, sugerencia de acordes para una melodia (con silencios).
- Fase 4: perfiles en IndexedDB con exportar/importar, duplicar y `storage.persist()`, calibracion guiada, opciones en UI movil.
- Fase 5: CPU del worklet estimada ~21%, accesibilidad, tema claro/oscuro, ayuda propia, barra de pestanas inferior.
- Auditorias 10-27 a 11-17: worklet sin reservas por informe (buffers de modulo), AudioContext iOS interrumpido gestionado (statechange, visibilitychange, boton Reanudar 44px), marcas retiradas de SPEC.md, silencios en sugerencia de acordes.
- Limites: e2e con micro falso de Chromium; precision con voz real solo con fixtures; sin medicion de GC ni CPU en Android real.
- Preview Vercel nunca comprobada (red, proxy 403); PR claude/dev -> main lo abre el usuario.
- Pendiente global: probar en movil real (iOS y Android), medir CPU y latencia, afinar umbrales con voz real.

Cuando haya mas de 15 entradas, resume las antiguas en un bloque "Resumen hasta AAAA-MM-DD" de 10 lineas.
