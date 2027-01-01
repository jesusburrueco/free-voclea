# Historial

Formato por sesion (la mas reciente arriba, maximo 8 lineas):

## AAAA-MM-DD HH:MM
- Tarea:
- Hecho:
- Verificacion: build/test/e2e (ok o fallo), capturas en `artifacts/`
- Preview Vercel: URL o "no comprobada (motivo)"
- Siguiente:
- Bloqueos:

## 2027-01-01 09:07
- Tarea: backlog sin `[ ]`; se anade en Fase 3 "Aperturas de acorde" (SPEC.md 4, voicings: solo habia Cerrada y Abierta) y se completa.
- Hecho: `VOICINGS` en src/audio/chords.ts con Muy abierta (`wide`: segunda nota una octava arriba y la mas grave una abajo) y Agrupada (`cluster`: anade la segunda de la escala junto a la raiz). Se combinan con inversion, variantes y bajo. Selector con pista en la pestana Acordes, saneado retrocompatible y guardado en perfil. Ayuda y SPEC.md actualizadas.
- Verificacion: build, test (286, 2 nuevos en test/chords.test.ts), lint y e2e (44, 1 nuevo con micro falso, en dos mitades en paralelo) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Captura: artifacts/apertura-acordes.png.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: backlog sin `[ ]`; la proxima sesion debe anadir tarea segun SPEC.md. Probar en movil real (iOS y Android) y escuchar las aperturas nuevas: el timbre no se ha valorado de oido.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-31 09:07
- Tarea: backlog sin `[ ]`; se anade en Fase 2 "Borrar todo el banco de triggers" (SPEC.md 3, candidata de la sesion anterior) y se completa.
- Hecho: boton "Borrar todos los ejemplos" al final de Beatbox, con confirmacion en la propia pagina (Si, borrar todo / Cancelar). Vacia los ejemplos de todos los sonidos, el clasificador y la grabacion en curso; conserva nombre, nota, voz, destino y velocidad. Desactivado si no hay ejemplos. `clearExamples` y `countExamples` en src/beat/slots.ts. Ayuda actualizada.
- Verificacion: build, test (284, 5 nuevos en test/triggers-borrar-todo.test.ts), lint y e2e (43, 1 nuevo, en dos mitades en paralelo) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Captura: artifacts/triggers-borrar-todo.png.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: backlog sin `[ ]`; la proxima sesion debe anadir tarea segun SPEC.md. Probar en movil real (iOS y Android).
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-30 09:12
- Tarea: Fase 1 "AUDIT: durante la preescucha de escalas" (grabacion de acordes, calibracion y pads internos).
- Hecho: `engine.setVoicePaused` calla notas y golpes del micro aparte de `setSound`, asi los pads internos suenan en la preescucha. En la pausa src/main.ts no graba notas en "Sugerir acordes" (la nota viva se cierra y la pausa cuenta como silencio) ni guarda ejemplos de triggers (anadido, mismo problema). `setup.setPaused` detiene la calibracion, avisa y al seguir repite entero el paso interrumpido. Ayuda actualizada.
- Verificacion: build, test (279, 3 nuevos en test/setup-pausa.test.ts), lint y e2e (42, 1 nuevo, en dos mitades en paralelo) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. El e2e nuevo falla si se quita el arreglo de los pads o el de la grabacion. El filtro de ejemplos de triggers no tiene test propio. Captura: artifacts/preescucha-pads.png.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: backlog sin `[ ]`; la proxima sesion debe anadir tarea segun SPEC.md. Candidata: borrar todo el banco de triggers de una vez (SPEC.md 3). Probar la preescucha en un iPhone real.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-29 13:00
- Tarea: auditoria semanal (diff de 7 dias, 10 commits: seguidores de vocal en CC, lista de escalas sugeridas, preescucha sin eco por MIDI).
- Hallazgos: activar el micro o pulsar "Sonido interno" con una preescucha sonando reactivaba el sinte de la voz, que sonaba con lo que oia el micro (posible realimentacion); al acabar volvia 0,4 s antes que el MIDI. Corregido.
- Hallazgos: `cancelAndHoldAtTime` no existe en Firefox (datos de MDN): `Synth.noteOff` lanzaba error, y con la preescucha nueva la voz se quedaba en pausa para siempre. Corregido; sin probar en Firefox real.
- Hallazgos: el analisis de vocales no reserva memoria propia, solo corre con su CC activo o el panel a la vista y no cambia ventana ni ritmo de informe: sin regresion de latencia. Tests de la semana con valores concretos; sin marcas ni rayas largas; botones nuevos >= 44 px y sin desborde a 375 px.
- Arreglados: `applySound` en src/main.ts como unico sitio que activa el sinte (2 e2e nuevos) y respaldo en src/audio/synth.ts (1 test); los tres fallaban sin el arreglo. PROGRESS.md resumido (17 entradas).
- Tareas creadas: 1 "AUDIT:" al principio de Fase 1 (que mas oye el micro durante la preescucha, y pads internos mudos).
- Verificacion: build, test (276), lint y e2e (41, en dos mitades en paralelo) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium.

## 2026-12-29 09:11
- Tarea: backlog sin `[ ]`; se anade en Fase 1 "Preescucha de escalas sin eco por MIDI" (pendiente anotado en la sesion anterior, SPEC.md 2) y se completa.
- Hecho: `MidiOutput.setVoicePaused` corta las notas vivas y descarta notas, bend y CC de la voz; src/main.ts la activa al empezar la preescucha y la quita `PREVIEW_GUARD` (0,4 s) despues de acabar, reenviando los CC actuales. src/ui/triggers.ts no manda los golpes del micro en la pausa; los pads tactiles si. Ayuda actualizada. 1 test nuevo y 1 e2e con puerto MIDI falso y micro falso cantando (sin la pausa se escapan 3 notas y falla).
- Verificacion: build, test (275), lint y e2e (39, en dos mitades en paralelo) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Capturas: artifacts/preescucha-midi.png y ayuda.png.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: backlog sin `[ ]`; la proxima sesion debe anadir tarea segun SPEC.md. Candidatas: borrar todo el banco de triggers de una vez (SPEC.md 3, solo hay borrado por sonido); si se activa el micro con una preescucha ya sonando, el sinte interno de la voz no calla. Probar la preescucha en un iPhone real.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-28 09:10
- Tarea: Fase 1 "Sugerencia de tonalidad con lista (2/2)".
- Hecho: src/ui/key-suggest-panel.ts muestra en Tocar hasta 5 escalas (desde 5 notas cantadas) con Oir, Aplicar y Empezar de nuevo, alimentada por `KeyHistogram`. src/audio/scale-player.ts toca la preescucha en un contexto propio, asi funciona con el micro parado y aunque "Sonido interno" este apagado; mientras suena se ignoran las notas del micro para la lista y calla el sinte de la voz. Se elimina `suggestKey` con sus 3 tests, ya sin uso. Ayuda actualizada. 8 tests nuevos y e2e/sugerir-tonalidad.spec.ts (escala de Re mayor por el micro falso).
- Verificacion: build, test (274), lint y e2e (38, en dos mitades en paralelo) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Captura: artifacts/sugerir-tonalidad.png.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: backlog sin `[ ]`; la proxima sesion debe anadir tarea segun SPEC.md. Con MIDI activo, el micro aun puede enviar notas por MIDI si oye la preescucha por el altavoz. Probar la preescucha en un iPhone real (segundo AudioContext con el micro activo).
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

## 2026-12-25 09:10
- Tarea: backlog sin `[ ]`; se anade en Fase 1 "Sugerencia de tonalidad con lista" (SPEC.md 2 pide una lista de escalas compatibles, preescucha y confirmacion; la app solo propone una, mayor o menor), partida en 2. Hecha la 1/2.
- Hecho: src/key.ts con `suggestScales` (14 escalas, ajuste minimo 0,8, desempate por grados cantados y peso de la tonica), `scalePreview` (notas para oir la escala) y `KeyHistogram` (peso por duracion). 10 tests nuevos en test/key.test.ts con histogramas sinteticos, no con los WAV de fixtures. Aun sin uso en la app: la UI sigue con `suggestKey`. Sin UI nueva, por eso sin e2e nuevo.
- Verificacion: build, test (269), lint y e2e (37, en dos mitades en paralelo) ok con CHROMIUM_PATH=/opt/pw-browsers/chromium. Sin capturas nuevas.
- Preview Vercel: produccion no comprobada (red, proxy 403).
- Siguiente: Sugerencia de tonalidad con lista (2/2): lista en la pestana Tocar con oir y aplicar, alimentada por `KeyHistogram`, e2e 375x812.
- Bloqueos: ninguno. Se trabajo en claude/dev segun la tarea programada.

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

## Resumen hasta 2026-12-14
- Fase 0: Vite 8 + TS 6 estricto, ESLint 10, Vitest 5, Playwright 1.64 a 375x812 (aqui hace falta CHROMIUM_PATH=/opt/pw-browsers/chromium). PWA propia, getUserMedia + AudioWorklet.
- Fase 1: YIN con diezmado, segmentacion con histeresis, cuantizacion a escala, sinte interno, Web MIDI, pitch bend, latencia, teclado de silenciado, rueda de afinacion tactil (silencia con click, sincronizada con el teclado), sugerencia de tonalidad, teclado marca notas fuera de escala y notas extra del acorde, pegajosidad escala histeresis y tiempo de cambio.
- Fase 2: onsets, MFCC en el worklet, k-NN entrenado por el usuario, kit interno, velocidad por energia; e2e/triggers.spec.ts estabilizado (espera a "5 ejemplos"); de 4 a 8 triggers con Anadir y Quitar (src/beat/slots.ts, src/ui/triggers.ts), maximo 12 ejemplos por sonido con fila de indicadores.
- Fase 3: acordes diatonicos con variantes, bajo e inversiones, CC por volumen y timbre con umbral de entrada, rango de salida invertible y suavizado por seguidor (src/audio/cc.ts, controles en src/ui/output-panel.ts), octava, rango, canales, presets de sinte, mapeos Pop y Pop avanzado, sugerencia de acordes para una melodia (con silencios).
- Fase 4: perfiles en IndexedDB con exportar/importar, duplicar y `storage.persist()`, calibracion guiada y guardada por dispositivo (localStorage `calibraciones`, maximo 16, ligada a la entrada que usa el motor; el id `default` de Chromium comparte clave con "Predeterminada"), opciones en UI movil.
- Fase 5: CPU del worklet estimada ~21%, accesibilidad, tema claro/oscuro, ayuda propia, barra de pestanas inferior, aviso "Listo." de grabacion de triggers se mantiene 2,5 s.
- Auditorias 10-27 a 12-08: AudioContext creado y reanudado de forma sincrona en el click (src/audio/open-context.ts), teclado y acorde limpios al detener el micro, worklet sin reservas por informe (buffers de modulo), AudioContext iOS interrumpido gestionado (statechange, visibilitychange, boton Reanudar 44px), marcas retiradas de SPEC.md, silencios en sugerencia de acordes, test de que el worklet sigue al slot armado al quitar y borrar.
- Limites: e2e con micro falso de Chromium; precision con voz real solo con fixtures; sin medicion de GC ni CPU en Android real.
- Preview Vercel nunca comprobada (red, proxy 403); PR claude/dev -> main lo abre el usuario.
- Pendiente global: probar en movil real (iOS y Android), medir CPU y latencia, afinar umbrales con voz real.

Cuando haya mas de 15 entradas, resume las antiguas en un bloque "Resumen hasta AAAA-MM-DD" de 10 lineas.
