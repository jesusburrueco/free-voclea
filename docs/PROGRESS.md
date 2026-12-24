# Historial

Formato por sesion (la mas reciente arriba, maximo 8 lineas):

## AAAA-MM-DD HH:MM
- Tarea:
- Hecho:
- Verificacion: build/test/e2e (ok o fallo), capturas en `artifacts/`
- Preview Vercel: URL o "no comprobada (motivo)"
- Siguiente:
- Bloqueos:

## 2026-12-24 09:15
- Tarea: Fase 3 "Seguidores de vocal aaa, ooo, eee (3/3)".
- Hecho: src/ui/output-panel.ts genera los cinco seguidores desde una tabla (`CC_UI`) y anade aaa, ooo y eee con interruptor, medidor y ajustes plegados, guardados en `salida` (perfil). src/main.ts pide al worklet centroide y vocales tambien cuando el panel de CC esta a la vista (IntersectionObserver), asi los medidores puenteados se mueven, incluido el de timbre, y fuera de el no se gasta CPU. 1 test jsdom nuevo y e2e/cc-vocales.spec.ts (micro falso con la fixture aaa, toque, >= 44 px, persiste tras recargar, sin scroll horizontal).
- Verificacion: build, test (259), lint y e2e (37, en dos mitades en paralelo) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Captura: artifacts/cc-vocales.png.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: backlog sin `[ ]`; la proxima sesion debe anadir tarea segun SPEC.md. Probar los seguidores de vocal con voz real: solo se han validado con vocales sinteticas.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-23 09:10
- Tarea: Fase 3 "Seguidores de vocal aaa, ooo, eee (2/3)".
- Hecho: capture-processor.ts calcula los niveles de vocal solo si algun seguidor de vocal esta activo (mensaje `vowels`, `engine.setVowels`, null en silencio). CcMapper con rutas aaa, ooo y eee (CC 1, 2 y 4, puenteadas por defecto); los perfiles antiguos no cambian y output-panel.ts conserva las rutas al leer la UI. 8 tests nuevos (test/capture-vowels.test.ts ejecuta el worklet real con las fixtures); perf.test.ts incluye centroide y vocales en el peor caso. Sin UI nueva, por eso sin e2e nuevo.
- Verificacion: build, test (258), lint y e2e (36, en dos mitades en paralelo) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Sin capturas nuevas.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: Seguidores de vocal (3/3): controles y medidores en la UI de CC, e2e 375x812. Con los tres seguidores puenteados el worklet no mide vocales y sus medidores quedarian a 0: decidir si se mide tambien con el panel de CC abierto.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-18 09:15
- Tarea: backlog sin `[ ]`; se anade en Fase 3 "Seguidores de vocal aaa, ooo, eee" (SPEC.md 5: tres seguidores de vocal mas el de amplitud; la app solo tenia volumen y timbre), partida en 3. Hecha la 1/3.
- Hecho: src/audio/vowel.ts con estimador propio (FFT de 1024, energia en tres bandas, rasgos de apertura y anterioridad en dB, rampas a 0..127) sin reservas de memoria por llamada. Generador `vowel` y fixtures vowel-aaa/ooo/eee.wav en test/fixtures. 8 tests en test/vowel.test.ts (fixtures, f0 de 110 a 300 Hz, silencio, determinismo). Sin UI nueva, por eso sin e2e nuevo.
- Verificacion: build, test (250), lint y e2e (36) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Sin capturas nuevas.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: Seguidores de vocal (2/3): niveles de vocal en el worklet y tres rutas de vocal en CcMapper, con tests.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-17 09:10
- Tarea: Fase 3 "Medidores de los seguidores de CC (2/2)".
- Hecho: src/ui/output-panel.ts con una barra `role="meter"` por seguidor dentro de su interruptor (pulsarla activa o puentea el seguidor, guardado en `salida`) y `setCcLevels`; src/main.ts la alimenta con `cc.levels()` en cada trama y la pone a 0 al parar el micro. Estilos en src/style.css. 3 tests jsdom en test/output-panel-medidor.test.ts y e2e/cc-medidor.spec.ts (toque, >= 44 px, persiste tras recargar, sin scroll horizontal).
- Verificacion: build, test (239), lint y e2e (36) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Capturas: artifacts/cc-medidor.png (y cc-rango, cc-umbral actualizadas).
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: Fase 3 sin `[ ]`; la siguiente sesion debe anadir tarea o pasar a la fase pendiente mas baja.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-16 09:10
- Tarea: Fase 3 "AUDIT: campos numericos de melodia y acordes leidos con Number(value)".
- Hecho: src/ui/output-panel.ts lee octava, transposicion, octava de acordes, rango, canales y octavas del bajo con `nOr` (valor anterior si el campo esta vacio o no es numerico); `nOr` ahora tambien ignora valores no finitos. 5 tests jsdom en test/output-panel-output.test.ts (4 fallaban sin el arreglo). Sin UI nueva, por eso sin e2e nuevo.
- Verificacion: build, test (236), lint y e2e (35) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Sin capturas nuevas.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: Medidores de los seguidores de CC (2/2): medidor pulsable por seguidor en la UI de CC, e2e 375x812.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-15 13:00
- Tarea: auditoria semanal (diff de 7 dias, 11 commits: rango de salida, suavizado, umbral de entrada y niveles de CC, test del slot armado).
- Hallazgos: CcMapper corre en el hilo principal pero solo mapea (sin deteccion), coste trivial por trama; sin cambios en el worklet ni en el AudioContext. `levels()` aun no tiene uso en src (lo usara la tarea 2/2 de medidores).
- Hallazgos: en la UI de CC un campo vacio o no numerico se leia como 0: vaciar "Salida maxima" invertia el control en silencio, vaciar "Suavizado" lo dejaba a 0. El mismo patron sigue en los campos de melodia y acordes (anterior a esta semana).
- Hallazgos: tests de cc.ts prueban valores concretos (no triviales); sin marcas ni rayas largas; e2e de CC comprueban >= 44 px y sin desborde a 375 px.
- Arreglados: `nOr` en src/ui/output-panel.ts, un campo de CC vacio conserva el valor anterior; test jsdom nuevo en test/output-panel-cc.test.ts que fallaba sin el arreglo. PROGRESS.md con 15 entradas: no hace falta resumir.
- Tareas creadas: AUDIT al principio de Fase 3 para los campos numericos de melodia y acordes.
- Verificacion: build, test (231), lint y e2e (35) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium.

## 2026-12-15 09:20
- Tarea: backlog sin `[ ]`; se anade en Fase 3 "Medidores de los seguidores de CC" (SPEC.md 5: cada seguidor se activa o puentea pulsando su medidor; la app no tenia medidores), partida en 2. Hecha la 1/2.
- Hecho: src/audio/cc.ts con `CcMapper.levels()` (volumen y timbre 0..127 tras umbral, suavizado y rango), calculado tambien con el seguidor puenteado; los mensajes enviados no cambian. Al activar un seguidor su suavizado ya parte del nivel actual y no de 0. 3 tests nuevos en test/cc.test.ts (uno con fixture de seno). Sin UI nueva, por eso sin e2e nuevo.
- Verificacion: build, test (230), lint y e2e (35) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Sin capturas nuevas.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: Medidores de los seguidores de CC (2/2): medidor pulsable por seguidor en la UI de CC, e2e 375x812.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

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

## Resumen hasta 2026-11-27
- Fase 0: Vite 8 + TS 6 estricto, ESLint 10, Vitest 5, Playwright 1.64 a 375x812 (aqui hace falta CHROMIUM_PATH=/opt/pw-browsers/chromium). PWA propia, getUserMedia + AudioWorklet.
- Fase 1: YIN con diezmado, segmentacion con histeresis, cuantizacion a escala, sinte interno, Web MIDI, pitch bend, latencia, teclado de silenciado, rueda de afinacion tactil (silencia con click, sincronizada con el teclado), sugerencia de tonalidad, teclado marca notas fuera de escala y notas extra del acorde, pegajosidad escala histeresis y tiempo de cambio.
- Fase 2: onsets, MFCC en el worklet, k-NN entrenado por el usuario, kit interno, velocidad por energia; e2e/triggers.spec.ts estabilizado (espera a "5 ejemplos").
- Fase 3: acordes diatonicos con variantes, bajo e inversiones, CC por volumen y timbre, octava, rango, canales, presets de sinte, mapeos Pop y Pop avanzado, sugerencia de acordes para una melodia (con silencios).
- Fase 4: perfiles en IndexedDB con exportar/importar, duplicar y `storage.persist()`, calibracion guiada, opciones en UI movil.
- Fase 5: CPU del worklet estimada ~21%, accesibilidad, tema claro/oscuro, ayuda propia, barra de pestanas inferior, aviso "Listo." de grabacion de triggers se mantiene 2,5 s.
- Auditorias 10-27 a 11-24: worklet sin reservas por informe (buffers de modulo), AudioContext iOS interrumpido gestionado (statechange, visibilitychange, boton Reanudar 44px), marcas retiradas de SPEC.md, silencios en sugerencia de acordes.
- Limites: e2e con micro falso de Chromium; precision con voz real solo con fixtures; sin medicion de GC ni CPU en Android real.
- Preview Vercel nunca comprobada (red, proxy 403); PR claude/dev -> main lo abre el usuario.
- Pendiente global: probar en movil real (iOS y Android), medir CPU y latencia, afinar umbrales con voz real.

Cuando haya mas de 15 entradas, resume las antiguas en un bloque "Resumen hasta AAAA-MM-DD" de 10 lineas.
