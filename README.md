# ANIME CLASH — 3D Web Combat Foundation

Esta entrega es una base modular WebGL/Three.js. Está preparada para cargar modelos y animaciones GLB reales de Gojo y Sukuna. No incluye modelos comerciales ni assets oficiales del anime.

## Ejecutar

1. Descomprime el proyecto.
2. Sirve la carpeta desde un servidor HTTP/HTTPS (por ejemplo, GitHub Pages, Netlify o un servidor local).
3. Abre `index.html`.
4. Coloca los modelos en las rutas indicadas en `ASSET_CONTRACT.md`.

No abras directamente `index.html` como `file://`: los módulos ES y el cargador GLB requieren servidor.

Three.js se importa desde jsDelivr, por lo que hace falta conexión a internet.

## Estado honesto de esta entrega

- Motor Three.js, escena 3D, iluminación, cámara de seguimiento y lock-on: implementados.
- Pipeline GLB y AnimationMixer: implementados.
- Control táctil y teclado: implementados.
- Estructura de combate con frame data, hitstop, estados, recursos y eventos: implementada como primera base.
- VFX shader de Blue, Red, Purple, cortes e Infinity: implementados como sistemas iniciales.
- Audio procedural de combate: implementado como primera capa; voces opcionales preparadas para clips con licencia.
- Modelos reales, rig, clips, escenario final, grabaciones de voz y pruebas reales de Safari: NO incluidos / pendientes.
- El botón de combate permanece deshabilitado si faltan los dos GLB. No hay personajes geométricos de reemplazo.

## Importante

No se ha compilado en Safari/iPhone desde este entorno ni se han validado los GLB, porque todavía no se han proporcionado. La primera prueba de ejecución debe hacerse después de incorporar modelos que cumplan el contrato.


## Estado de esta revisión

Esta revisión refuerza el hitstop global (incluye pausa de movimiento y mixers), estados de guardia y stun, daño/knockback, animaciones de impacto, órbita de cámara con arrastre y lectura inmediata de acciones de teclado. Sigue siendo una base de desarrollo: no contiene los GLB reales de Gojo/Sukuna ni se ha validado todavía en Safari iOS.

## Sistemas añadidos en esta iteración

- Selección previa entre Gojo y Sukuna; el personaje no elegido pasa a ser controlado por la IA.
- Mapeo de técnicas por personaje: Blue/Red/Purple/Unlimited Void para Gojo y Dismantle/Cleave/Malevolent Shrine para Sukuna.
- Expansiones de dominio diferenciadas visualmente y con pulsos de daño repetidos durante la ventana activa.
- Medidor de guardia, regeneración, daño reducido al bloquear y ruptura de guardia.
- Indicadores de cooldown y energía en los botones táctiles.
- Simulación de combate a paso fijo de 60 Hz para reducir variaciones por caídas de FPS.
- Tratamiento toon/cel-shading y rim light aplicado a materiales GLTF compatibles.
- Carga opcional del escenario GLB de Shinjuku; el entorno temporal solo se usa como fallback.
- Ambiente sonoro procedural, botón de silencio y señal de ruptura de guardia.

La sintaxis de los módulos JavaScript se ha comprobado después de estos cambios. Esto no sustituye una prueba de ejecución WebGL en Safari: los GLB reales siguen siendo necesarios para iniciar el combate y validar animaciones/materiales en el dispositivo.

## Mejoras de combate y validación recientes

- Combo ligero de tres etapas con clips `AttackLight_01/02/03`, daño y empuje escalonados.
- Dash direccional animado con breve ventana de invulnerabilidad, en lugar de teletransporte instantáneo.
- IA con lectura de ataques, probabilidad de guardia y movimiento de aproximación/repliegue.
- Bloqueo de guardia durante el dash y transición de animación de guardia al terminar acciones.
- Transición de `Domain_Activate` a `Domain_Loop`.
- Lock-on mantenido mientras el jugador se desplaza; dirección lateral corregida.
- Las animaciones ya no se reinician cada frame: el mixer conserva la acción actual hasta que debe cambiar.
- Los GLB de personajes se validan para exigir mallas skinned, esqueleto y clips; el escenario estático no exige rig.
- Las ondas de impacto y los campos de dominio conservan la orientación horizontal.
- Audio suspendido al ocultar la página para ahorrar recursos móviles.
- Validación automatizada de sintaxis, selectores DOM y controles táctiles en GitHub Actions.

La validación automática de GitHub Actions se ejecuta en cada cambio. Una ejecución correcta comprueba sintaxis, selectores y controles; no sustituye las pruebas de juego real en Safari/iPhone.

## Escenario Shinjuku

El entorno de respaldo ya no es un círculo con pilares: `StageBuilder.js` construye una intersección urbana destruida con edificios perimetrales, ventanas instanciadas, escombros, barreras, farolas, marcas de carretera y grietas. El escenario GLB de producción sigue teniendo prioridad y oculta el entorno de respaldo cuando carga correctamente.


## Combate direccional y reacciones

- Los ataques ahora usan volúmenes direccionales con alcance frontal, anchura lateral y tolerancia vertical; los dominios mantienen su área radial.
- Los impactos distinguen reacciones ligeras, pesadas y bloqueo.
- Los golpes finales de combo y técnicas pesadas pueden derribar al rival.
- Se añadieron los estados de derribo y levantamiento, con clips dedicados y una ventana de recuperación antes de volver a actuar.
- Se corrigió un error de inicialización de sombras que podía detener el arranque del renderer.

### Cinematic domain environments
- Gojo's domain shifts the arena into a deep indigo spatial-void atmosphere with orbital geometry, star particles and cold lighting.
- Sukuna's domain shifts the arena into a crimson ritual space with a layered open shrine, four torii gates, bronze details, floating sutra banners, ground sigils and ember-like particles.
- Environment, fog and lighting blend in and restore over time when the domain move begins and ends. Solid materials recover their original depth-writing behavior after the transition to prevent transparent-sorting artifacts. Effects are updated alongside the render loop and kept lightweight for mobile devices.

### Mobile combat polish
- Fighters use a small separation constraint to prevent character rigs overlapping during close-range movement.
- The VFX manager limits simultaneously active effects and caches spinning objects, reducing per-frame traversal and runaway effect buildup on mobile hardware.
- Domain environment materials are blended during activation and restoration; initialization captures the original scene and light state before transitions begin.

## Combat fidelity pass

- Gojo's Infinity now automatically nullifies eligible incoming techniques while consuming cursed energy and entering a short recharge window. Domain sure-hit effects and Hollow Purple bypass this passive defense; manual guard remains separate.
- Gojo's Unlimited Void uses its own blue-white sure-hit pulse instead of Sukuna's slash impact visual. The arena transition is restored when the caster is interrupted or the round ends.
- Hollow Purple and Sukuna's Dismantle travel through the arena as projectiles and resolve collision against the moving opponent rather than applying a full-range instant hit.
- Confirmed hits interrupt the defender's current action, clear stale buffered inputs, apply recovery and technique cooldowns, and trigger a distinct gold guard-break burst when defense is exhausted.
- Combat simulation stops immediately on round end while victory animation continues to render.
- Gojo's Infinity state is surfaced in the HUD; blocked hits and nullified techniques have distinct combat feedback and audio.
- The domain environment caches its animated objects instead of traversing the full shrine scene every frame.


## Character selection roadmap

- The launch selection screen is designed around a 12-slot crossover roster.
- Gojo and Sukuna are the only initially playable fighters; the remaining ten slots are visibly reserved with disabled question-mark placeholders.
- Future anime fighters will replace reserved slots as their licensed or original character assets, animation contracts, and movesets are completed.
- Locked slots are presentation only and cannot be selected or started until a fighter is implemented and registered.
