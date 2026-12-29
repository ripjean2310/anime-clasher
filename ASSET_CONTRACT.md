# Anime Clash — contrato de assets 3D

El motor no fabrica personajes sustitutos. Gojo y Sukuna deben entregarse como modelos reales `.glb`.

## Ubicaciones exactas

- `assets/characters/gojo/gojo.glb`
- `assets/characters/sukuna/sukuna.glb`
- `assets/stages/shinjuku_arena.glb` (opcional; la escena actual tiene un entorno temporal de arquitectura)
- `assets/audio/` (SFX y música)

## Especificación de personaje

- Formato: glTF 2.0 binario `.glb`.
- Orientación: Y arriba, personaje mirando inicialmente hacia +Z.
- Unidad: 1 unidad Three.js = 1 metro.
- Origen: centro entre los pies en suelo, Y=0.
- Escala sugerida: altura 1.7–2.0 unidades.
- Skeleton: humanoide completo con pelvis, spine, chest, neck, head, clavículas, brazos, manos, dedos, piernas, pies.
- Skinning: pesos normalizados; sin huesos huérfanos.
- Materiales: materiales PBR con texturas BaseColor, Normal, ORM y Emissive; el shader anime se aplica en runtime o se exporta como material compatible.
- Texturas: BaseColor/Emissive en sRGB; mapas de datos en linear. Atlas preferido 2K para móvil; 4K solo si se justifica.
- LOD: LOD0 hasta 20k–45k triángulos; LOD1 12k–25k; LOD2 5k–12k. Hair cards y transparencias deben probarse en móvil.
- Puntos de anclaje recomendados: `Socket_Hand_R`, `Socket_Hand_L`, `Socket_Chest`, `Socket_Head`, `Socket_FX_Center`.
- Expresiones opcionales: morph targets `Face_Angry`, `Face_Grin`, `Face_Pain`, `Face_Activate`.

## Clips requeridos

`Idle`, `Walk`, `Run`, `Dash`, `Guard`, `HitLight`, `HitHeavy`, `Knockdown`, `GetUp`, `AttackLight_01`, `AttackLight_02`, `AttackLight_03`, `Skill_Blue`, `Skill_Red`, `Skill_Purple`, `Skill_Dismantle`, `Skill_Cleave`, `Domain_Activate`, `Domain_Loop`, `Finisher`, `Victory`.

Los clips que no correspondan a un personaje pueden omitirse, pero el motor reportará los faltantes. Para iniciar, cada GLB de personaje debe contener al menos una malla skinned con esqueleto y clips de animación. El motor valida estos requisitos y rechaza modelos estáticos o sin rig. El escenario puede ser una escena estática sin esqueleto.

**Clips específicos de Gojo:** `Skill_Blue`, `Skill_Red`, `Skill_Purple`, `Domain_Activate`, `Domain_Loop`, `Victory`.

**Clips específicos de Sukuna:** `Skill_Dismantle`, `Skill_Cleave`, `Domain_Activate`, `Domain_Loop`, `Victory`.

El motor exige además los clips base y los tres ataques ligeros numerados. El rig debe mantener nombres y jerarquía estables para permitir retargeting posterior.

## Material anime

- Ramp/Toon ramp de 3–5 bandas.
- Rim light controlable por personaje.
- Contorno selectivo (no engrosar ojos/cara).
- Emission independiente para ojos, marcas y energía.
- Evitar transparencias superpuestas excesivas en cabello.
- Sombras estables y legibles bajo luz dramática.

## Audio y voces

El motor usa Web Audio para efectos procedurales inmediatos. Los clips de voz opcionales se cargan desde estas rutas (formato OGG recomendado, mono o estéreo, 44.1/48 kHz):

- `assets/audio/voices/gojo_blue.ogg`
- `assets/audio/voices/gojo_red.ogg`
- `assets/audio/voices/gojo_purple.ogg`
- `assets/audio/voices/gojo_domain.ogg`
- `assets/audio/voices/gojo_hit.ogg`
- `assets/audio/voices/sukuna_dismantle.ogg`
- `assets/audio/voices/sukuna_cleave.ogg`
- `assets/audio/voices/sukuna_domain.ogg`
- `assets/audio/voices/sukuna_hit.ogg`

Usar únicamente grabaciones originales o con licencia/autorización para el juego. Cada clip debe ser una línea aislada, limpia, sin música de fondo y con margen al inicio/final. El audio se desbloquea tras pulsar ENTER THE BATTLE, conforme a las restricciones de reproducción automática de navegadores móviles.


## Contrato de integración y validación de animaciones (motor actual)

Esta sección describe el comportamiento que implementa actualmente `CharacterLoader.js`; no convierte recomendaciones en requisitos del cargador.

### Requisitos que bloquean la carga del personaje

1. El archivo debe poder abrirse con Three.js `GLTFLoader` como glTF 2.0 binario.
2. Debe contener al menos una malla (`Mesh`) y, con `requireRig=true` (modo usado por los luchadores), al menos una `SkinnedMesh`.
3. Debe incluir al menos un clip de animación.
4. Debe incluir **todos** los clips base de la lista siguiente y todos los clips específicos del personaje. Un clip ausente provoca rechazo del GLB; no es un aviso opcional.

| Grupo | Nombres exactos |
|---|---|
| Base | `Idle`, `Walk`, `Run`, `Dash`, `Guard`, `HitLight`, `HitHeavy`, `Knockdown`, `GetUp`, `AttackLight_01`, `AttackLight_02`, `AttackLight_03` |
| Gojo | `Skill_Blue`, `Skill_Red`, `Skill_Purple`, `Domain_Activate`, `Domain_Loop`, `Victory` |
| Sukuna | `Skill_Dismantle`, `Skill_Cleave`, `Domain_Activate`, `Domain_Loop`, `Victory` |

`Finisher` figura en la lista general de clips de `config.js`, pero no está en los arrays obligatorios de `CharacterLoader.js` ni se debe considerar requisito de carga hasta que el flujo de combate lo consuma explícitamente.

### Convenciones de exportación recomendadas

Estas convenciones evitan problemas de integración; son recomendaciones de producción, no validaciones que el loader ya garantice:

- Exportar cada acción como un clip independiente con el nombre exacto, sin espacios ni sufijos de software DCC.
- Mantener una jerarquía de huesos humanoide estable entre versiones del mismo personaje. Animar el esqueleto deformador, no reemplazarlo entre clips.
- Usar locomoción en sitio (`Idle`, `Walk`, `Run`, `Dash`): el motor dirige el desplazamiento del actor. Evitar traslación global acumulativa del root que duplique el movimiento del gameplay.
- Para ataques y técnicas, dejar el root estable y concentrar la actuación en pelvis/torso/brazos/manos. Reservar el desplazamiento del actor y el alcance del impacto al sistema de combate.
- Exportar ciclos locomotores cerrados sin salto visible entre el último y primer fotograma. Para `Domain_Loop`, mantener un ciclo continuo; `Domain_Activate`, ataques y reacciones son acciones de una sola ejecución cuando el sistema las reproduce así.
- Mantener orientación inicial hacia +Z y escala física coherente antes de la normalización automática del loader.
- No hornear cámaras, luces, escenarios ni efectos de técnica dentro del GLB del luchador. Los VFX y el audio pertenecen a sus sistemas independientes.

### Sockets y anclajes de efectos

El loader recoge, si existen, los nodos con estos nombres: `Socket_Hand_R`, `Socket_Hand_L`, `Socket_Chest`, `Socket_Head` y `Socket_FX_Center`.

Actualmente **no son obligatorios** y su ausencia no rechaza el modelo. Para efectos adheridos al cuerpo, añadirlos como nodos vacíos/huesos hijos de la articulación correspondiente, con transform local neutro y escala 1. No duplicar nombres. Antes de usar un socket en gameplay, comprobar su existencia y fallback explícito; no asumir que el mapa contiene todas las claves.

### Escala, suelo y límites geométricos

El loader mide la caja envolvente de la escena, rechaza alturas inferiores a 0.6 o superiores a 4.5 unidades, normaliza la altura a 1.8 unidades y calcula `groundOffset` para apoyar el modelo. Por eso:

- Entregar el personaje con pies apoyados en Y=0 y origen entre ambos pies, como convención preferida.
- No aplicar una segunda escala o corrección de suelo en el código de selección.
- Evitar accesorios sueltos que amplíen artificialmente la caja envolvente.
- Revisar el resultado de `meta.validation` (dimensiones, cantidad de mallas, mallas skinned y cantidad de clips) al integrar cada exportación.

### Revisión de cada entrega

Antes de aceptar un GLB, registrar para cada personaje: procedencia/licencia, versión del archivo, nombre y conteo de clips, existencia de malla skinned, altura fuente, sockets presentes y captura de una prueba de locomoción/ataque en el juego. Probar por separado los ataques ligeros encadenados, la técnica propia, activación y bucle de dominio, daño/reacción, caída y recuperación.

No se deben crear rutas vacías ni archivos GLB ficticios para satisfacer el contrato. Si no hay un modelo real con permiso de uso, el personaje permanece bloqueado por el cargador estricto.
