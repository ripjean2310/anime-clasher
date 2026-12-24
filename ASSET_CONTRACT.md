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
