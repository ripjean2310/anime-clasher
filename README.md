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
