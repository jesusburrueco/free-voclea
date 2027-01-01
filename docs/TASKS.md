# Backlog

Estados: `[ ]` pendiente, `[~]` en curso, `[x]` hecha, `[!]` bloqueada (motivo en PROGRESS.md).
Regla: el agente coge la primera `[ ]` de la fase activa mas baja. Puede anadir tareas al final de la fase que toque, nunca reordenar las de otras fases.

## Fase 0. Base
- [x] Scaffold Vite + TS estricto, ESLint, Vitest, Playwright (viewport 375x812), scripts del CLAUDE.md
- [x] PWA: manifest, service worker, iconos propios
- [x] Pipeline de audio: getUserMedia + AudioWorklet con buffer circular, medidor de nivel en UI
- [x] Desbloqueo de AudioContext por gesto (requisito iOS) y pantalla de permisos de micro
- [x] Banco de pruebas: carpeta `test/fixtures` con audio sintetico generado por script (senos, barridos, ruido) para tests deterministas
- [x] Selector de dispositivo de entrada y restricciones de getUserMedia (sin AGC, sin supresion de ruido, sin cancelacion de eco)

## Fase 1. Pitch a notas
- [x] AUDIT: durante la preescucha de escalas (src/main.ts, `voicePaused`) la voz ya no suena ni sale por MIDI, pero la grabacion de "Sugerir acordes" (`chordSuggest.noteOn`) y la calibracion (`setup.feed`) siguen recibiendo lo que oye el micro, y los pads tactiles con destino interno callan porque `engine.preview` depende de `setSound`. Ignorar esas entradas en la pausa y separar el silencio de la voz del de los pads; tests y e2e 375x812
- [x] Detector de pitch (YIN o MPM) en el worklet, con test contra fixtures (error < 10 cents en senos)
- [x] Segmentacion de notas: note on/off con histeresis y umbral de nivel
- [x] Cuantizacion a escala y tonalidad (todas las escalas de SPEC.md)
- [x] Sinte interno basico (osciladores + envolvente) para oir el resultado
- [x] Salida Web MIDI con deteccion de soporte y selector de puerto
- [x] Pitch bend continuo con rango configurable
- [x] Medicion de latencia extremo a extremo y visualizacion en ajustes
- [x] Modos de pitch bend anclado y fiel (selector, nombres propios)
- [x] Bend activable por destino: melodia, acordes, ambos o ninguno
- [x] Teclado de salida con silenciado de notas (tactil, multitouch)
- [x] Visualizacion de afinacion en tiempo real (rueda de notas propia)
- [x] Sugerencia de tonalidad a partir de notas cantadas
- [x] Rueda de notas tactil: pulsar un sector silencia o activa esa nota, sincronizada con el teclado y con marca visual de silenciada (SPEC.md 2), con tests y e2e 375x812
- [x] Teclado de salida (1/2): marcar las teclas fuera de la tonalidad y escala elegidas (SPEC.md 2, restricciones de tonalidad), sincronizado al cambiar tonica o escala, con tests y e2e 375x812
- [x] Teclado de salida (2/2): marcar las notas extra del acorde que suena en modo acordes (SPEC.md 2), con tests y e2e 375x812
- [x] Pegajosidad completa: el control de pegajosidad tambien alarga el tiempo minimo antes de cambiar de nota (SPEC.md 2, histeresis y tiempo), sin cambiar el comportamiento por defecto, con tests
- [x] Sugerencia de tonalidad con lista (1/2): logica pura que ordena las escalas compatibles de SPEC.md 2 (14 escalas, no solo mayor y menor), con histograma ponderado por duracion y notas de preescucha de cada escala, con tests
- [x] Sugerencia de tonalidad con lista (2/2): lista en la pestana Tocar con las escalas sugeridas, boton para oir cada una con el sinte interno y boton para aplicarla (SPEC.md 2, previsualizar y confirmar), sustituyendo la sugerencia unica de `suggestKey`, e2e 375x812
- [x] Preescucha de escalas sin eco por MIDI: mientras suena la preescucha (SPEC.md 2) y durante su margen final, lo que oiga el micro (notas, bend, CC y golpes) no sale por MIDI y las notas vivas se cortan, con tests y e2e 375x812

## Fase 2. Triggers (beatbox)
- [x] Detector de onsets
- [x] Extraccion de features (MFCC o similares) en Worker (corre en el worklet)
- [x] Entrenamiento por el usuario: grabar N ejemplos por slot, clasificador k-NN
- [x] Mapeo slot a nota MIDI y a sample interno
- [x] Velocidad a partir de la energia del golpe
- [x] Sensibilidad de triggers, canal MIDI de triggers, nombre por trigger y borrado individual
- [x] Kit de percusion interno sintetizado (propio)
- [x] Hasta 8 triggers (1/2): logica pura para anadir y quitar slots (minimo 4, maximo 8, SPEC.md 3) con valores por defecto propios para los nuevos y saneado de perfiles con mas de 4 slots, con tests
- [x] Hasta 8 triggers (2/2): botones Anadir trigger y Quitar en la pestana Triggers, motor y kit con el numero variable de slots y guardado en perfil, e2e 375x812
- [x] Ejemplos por trigger (SPEC.md 3): maximo 12 ejemplos por sonido (antes 20, se conservan los 12 mas recientes) y fila de 12 indicadores por sonido que se iluminan con cada ejemplo, con tests y e2e 375x812
- [x] Borrar todo el banco de triggers (SPEC.md 3): boton que borra de una vez los ejemplos de todos los sonidos tras confirmar, conservando nombre, nota, voz y destino, con tests y e2e 375x812

## Fase 3. Acordes y control expresivo
- [x] AUDIT: src/ui/output-panel.ts lee los campos numericos de melodia y acordes (octava, transposicion, rango, canales, octavas del bajo) con `Number(value)`: un campo vacio o no numerico se lee como 0 (canal 0 pasa a 1, rango 0 recorta casi todo). Conservar el valor anterior como ya hacen los de CC (`nOr`); test jsdom
- [x] Modo acordes: generar acordes diatonicos a partir de la nota cantada, voicings e inversiones
- [x] CC por envolvente de volumen y por timbre/vocal (mapeo configurable)
- [x] Octava, transposicion, rango de notas permitido
- [x] Mapeo de acordes personalizado por grado y variantes (triada, maj7, sus2, sus4)
- [x] Bajo de raiz y octava de acordes (seguir octava cantada o fija)
- [x] Canales MIDI separados para melodia, acordes y CC
- [x] Presets de sinte internos propios para melodia y acordes
- [x] Sugerencia de acordes para una melodia (1/2): logica pura, un acorde diatonico por tramo, con tests
- [x] Sugerencia de acordes para una melodia (2/2): UI que graba la melodia cantada y muestra los acordes sugeridos, e2e 375x812
- [x] Presets de mapeo de acordes Pop y Pop avanzado (1/2): tablas propias para mayor y menor en buildChord y saneado del ajuste, con tests
- [x] Presets de mapeo de acordes Pop y Pop avanzado (2/2): selector de preset en la pestana Acordes y guardado en perfil, e2e 375x812
- [x] Rango de salida y suavizado de CC (1/2): por seguidor, rango de salida min/max 0..127 (invertible) y suavizado 0..0.95 (SPEC.md 5) en CcMapper, saneado retrocompatible (por defecto igual que antes), con tests
- [x] Rango de salida y suavizado de CC (2/2): controles de rango de salida y suavizado por seguidor en la UI de CC y guardado en perfil, e2e 375x812
- [x] Umbral de entrada minimo y maximo por seguidor de CC (SPEC.md 5): la entrada por debajo del minimo da el minimo de salida y por encima del maximo el maximo, con tests
- [x] Controles de umbral de entrada por seguidor en la UI de CC (minimo y maximo, guardado en perfil), e2e 375x812
- [x] Medidores de los seguidores de CC (1/2): CcMapper expone el nivel actual 0..127 de cada seguidor (tras umbral, suavizado y rango) aunque este puenteado, sin cambiar los mensajes enviados, con tests
- [x] Medidores de los seguidores de CC (2/2): un medidor por seguidor en la UI de CC que se ilumina con su nivel y que al pulsarlo activa o puentea el seguidor (SPEC.md 5), guardado en perfil, e2e 375x812
- [x] Seguidores de vocal aaa, ooo, eee (1/3): estimador propio en src/audio/vowel.ts (energia por bandas tras FFT, sin reservas de memoria) que da un nivel 0..127 por vocal, con tests contra fixtures de vocales sinteticas
- [x] Seguidores de vocal aaa, ooo, eee (2/3): el worklet calcula los niveles de vocal cuando algun seguidor de vocal esta activo y CcMapper anade tres rutas de vocal (CC por defecto 1, 2, 4 segun SPEC.md 5) con saneado retrocompatible, con tests
- [x] Seguidores de vocal aaa, ooo, eee (3/3): controles y medidores de los tres seguidores de vocal en la UI de CC, guardado en perfil, e2e 375x812
- [x] Aperturas de acorde (SPEC.md 4, voicings): anadir Muy abierta (varias octavas) y Agrupada (con la segunda junto a la raiz) a Cerrada y Abierta, guardado en perfil, con tests y e2e 375x812

## Fase 4. Configuracion y perfiles
- [x] Perfiles guardados (IndexedDB), exportar/importar JSON
- [x] Calibracion guiada del micro y del rango vocal
- [x] Todas las opciones de SPEC.md accesibles desde UI movil
- [x] Perfiles: duplicar un perfil guardado con nombre libre (sin pisar otro) y pedir `navigator.storage.persist()` al guardar (SPEC.md 7), con tests y e2e 375x812
- [x] Calibracion por dispositivo (1/2): logica pura que guarda el resultado de la calibracion por `deviceId` (SPEC.md 1, recordar que dispositivos ya estan calibrados), con saneado y tests
- [x] Calibracion por dispositivo (2/2): guardar al terminar la calibracion, marcar como calibrados los dispositivos del selector y aplicar su calibracion al cambiar de entrada, e2e 375x812

## Fase 5. Pulido
- [x] AUDIT: src/main.ts hace `await import('./audio/engine')` dentro del click antes de que startEngine cree y reanude el AudioContext; en iOS, con el modulo sin cachear, el gesto puede perderse y el contexto quedar suspendido. Crear y reanudar el AudioContext de forma sincrona en el manejador y pasarlo a startEngine (o importar el motor de forma estatica); test unitario del orden y e2e
- [x] AUDIT: la calibracion por dispositivo usa `select.value` al guardar (onCalibrated) y al cambiar de entrada, pero cambiar el selector no reinicia el motor: con el micro activo se guarda o aplica la calibracion de otro dispositivo. Usar el deviceId real de la pista (`getSettings().deviceId`) o reiniciar el motor al cambiar de entrada; tests
- [x] AUDIT: MelodyRecorder (src/ui/chord-suggest-panel.ts) descarta los silencios, asi que los tramos de "Duracion de cada acorde" se miden sobre tiempo cantado y no sobre tiempo real: con pausas los acordes se desplazan respecto a la melodia. Registrar los silencios como tramos sin nota (que no cuenten en el encaje y repitan el acorde anterior) y probarlo en chord-suggest y en el panel
- [x] AUDIT: el worklet reserva memoria en cada informe (pitch.ts decima con `new Float32Array` y crea `d`; features.ts crea arrays y `Array.from` por golpe). Prealocar buffers reutilizables y medir GC
- [x] AUDIT: iOS puede dejar el AudioContext en estado `interrupted`/`suspended` (llamada, segundo plano). Escuchar `statechange` y `visibilitychange`, reanudar con un gesto y avisar en la UI; test e2e
- [x] AUDIT: SPEC.md cita las marcas del producto original en las URLs de fuentes. Decidir si se admite como bibliografia o se sustituye por descripciones neutras (regla de marca de CLAUDE.md)
- [x] Auditoria de rendimiento en gama media Android (CPU del worklet < 30%)
- [x] Accesibilidad y modo oscuro
- [x] Pagina de ayuda propia
- [x] Estabilizar e2e/triggers.spec.ts:32 (intermitente): esperar al estado duradero del slot (5 ejemplos, boton Grabar) en vez del aviso "Listo.", que el siguiente golpe sobrescribe
- [x] Aviso "Listo." de grabacion de triggers: mantenerlo unos segundos (READY_HOLD_MS) aunque lleguen golpes, con test y e2e 375x812
