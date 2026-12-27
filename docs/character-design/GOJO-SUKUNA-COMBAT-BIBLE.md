# ANIME CLASH — Gojo & Sukuna combat design bible

> Documento de diseño técnico para la primera plantilla jugable. Describe la intención de cada kit y cómo conectarla con los sistemas actuales. No afirma que existan modelos, animaciones, voces o efectos finales. Los valores marcados como **actuales** proceden de `config.js`; cualquier ajuste futuro debe probarse contra el motor y actualizar su validación.

## 1. Principios compartidos

- Los dos personajes usan el mismo contrato de combate: startup, active, recovery, coste de energía maldita, alcance, hitstop, knockback, cooldown y eventos.
- La identidad de cada personaje debe venir de sus decisiones, animaciones, silueta, VFX, audio original/licenciado y dominio; no de reglas especiales dispersas por el motor.
- Cada técnica debe tener lectura visual antes del impacto: pose de preparación, señal de peligro, ventana activa y recuperación castigable.
- Mantener legibilidad en pantalla pequeña: siluetas claras, un foco visual principal por técnica y partículas secundarias limitadas.
- El daño de dominio es por pulsos; debe existir telemetría clara para evitar impactos invisibles o acumulación accidental.
- Las animaciones deben respetar el frame data. Si un clip no existe, el loader debe seguir rechazando el GLB incompleto; nunca sustituir al personaje por geometría.

## 2. Gojo Satoru — control del espacio

**Fantasía de combate:** un luchador técnico que controla distancia, fuerza errores del rival y convierte una apertura confirmada en una técnica de alto impacto. Debe sentirse preciso y dominante, no simplemente rápido.

| Técnica | Frame data actual | Coste actual | Función de diseño |
|---|---:|---:|---|
| Golpe ligero | 7 / 4 / 14; 45 daño; 2.25 alcance | 0 | Confirmación cercana y entrada a cadena de tres golpes. |
| Blue | 22 / 12 / 30; 105 daño; 10 alcance | 18 | Proyectil de control que atrae al rival y modifica el posicionamiento. |
| Red | 28 / 10 / 36; 145 daño; 8 alcance | 25 | Castigo con fuerte empuje; su recuperación debe permitir respuesta si se esquiva. |
| Hollow Purple | 55 / 20 / 65; 320 daño; 16 alcance | 55 | Finisher de alto compromiso. Debe anunciarse con claridad y poder castigarse durante la preparación. |
| Unlimited Void | 80 / 180 / 55; 18 daño por pulso; 14 alcance | 65 | Control de zona prolongado con transición cinematográfica y pulsos legibles. |

### Lenguaje de animación

- **Neutral / locomoción:** postura relajada y segura; desplazamiento ligero, sin deslizamiento de pies.
- **Blue:** mano guía hacia el punto de atracción; carga compacta y esfera estable junto a la mano. La animación debe vender la atracción, no un lanzamiento explosivo.
- **Red:** preparación más abierta y contraria a Blue; liberación con extensión corporal y retroceso visual del entorno.
- **Hollow Purple:** preparación larga con convergencia de energía, pausa de lectura y liberación lineal. El proyectil y su estela deben permanecer visibles durante el trayecto.
- **Unlimited Void:** activación inequívoca, transición de cámara/escenario y pose sostenida durante el loop. El fin del dominio debe devolver iluminación, niebla y cámara suavemente.

### Reglas de VFX y audio

- Blue: núcleo cian, anillos de convergencia y partículas que se mueven hacia el centro; evitar ruido visual alrededor del objetivo.
- Red: núcleo rojo cálido, onda de presión y fragmentos que se alejan del punto de impacto.
- Purple: contraste azul/violeta y una silueta horizontal brillante; la estela debe comunicar dirección y velocidad.
- Unlimited Void: paleta índigo/cian, espacio profundo y pulsos azul-blancos diferenciados de los cortes de Sukuna.
- Audio: capas originales separadas para carga, liberación, impacto y voz opcional con licencia. No incluir grabaciones extraídas del anime.

## 3. Ryomen Sukuna — presión y cortes

**Fantasía de combate:** un agresor que amenaza a media distancia con cortes rápidos y gana prioridad al forzar al rival a respetar el espacio cercano. Sus ataques deben sentirse precisos, crueles y deliberados.

| Técnica | Frame data actual | Coste actual | Función de diseño |
|---|---:|---:|---|
| Golpe ligero | 7 / 4 / 14; 45 daño; 2.25 alcance | 0 | Cadena cercana compartida, con animación y ritmo propios. |
| Dismantle | 10 / 6 / 19; 62 daño; 9 alcance | 10 | Corte rápido a distancia para comprobar movimiento y castigar recuperación. |
| Cleave | 18 / 8 / 27; 115 daño; 3.2 alcance | 18 | Corte cercano de mayor compromiso y recompensa. |
| Malevolent Shrine | 80 / 180 / 55; 18 daño por pulso; 14 alcance | 65 | Dominio de presión persistente con señal de peligro radial. |

### Lenguaje de animación

- **Neutral / locomoción:** postura depredadora y controlada; movimientos cortos, con aceleración decidida.
- **Dismantle:** gesto mínimo y rápido; el corte debe leerse por la línea de impacto y el efecto, no por un gran movimiento de cuerpo.
- **Cleave:** preparación visible a corta distancia, trayectoria amplia y recuperación suficiente para que un fallo tenga consecuencias.
- **Malevolent Shrine:** activación ritual y dominante; el loop debe mantener una postura estable mientras el santuario y los sellos comunican el área activa.

### Reglas de VFX y audio

- Dismantle: línea de corte clara, breve y de alto contraste; impacto con fragmentos finos.
- Cleave: varias capas de corte más anchas y una onda roja de impacto, sin saturar toda la pantalla.
- Malevolent Shrine: geometría ritual carmesí, sigilos en suelo y brasas; los pulsos de daño deben tener una señal visual y sonora consistente.
- Audio: ataques con transitorios secos y definidos; dominio con ambiente ritual original. Voces solo originales o autorizadas.

## 4. Reglas de implementación y balance

1. Mantener los valores actuales como baseline; este documento no cambia daño ni frame data por sí solo.
2. Al cambiar un valor, actualizar el test de regresión correspondiente en `scripts/validate.mjs` y revisar el comportamiento de ambos kits.
3. Los proyectiles deben conservar colisión barrida entre posición anterior y actual, y eliminar su objeto persistente en impacto, interrupción, fin de movimiento y fin de ronda.
4. El dominio debe cerrar el estado ambiental y cancelar la cámara cinematográfica al terminar, interrumpirse o finalizar la ronda.
5. La guardia manual requiere orientación correcta hacia el atacante. Infinity es una defensa pasiva distinta y debe respetar coste y enfriamiento.
6. La IA debe valorar alcance, recuperación del jugador, guardia, salud, energía, cooldown y riesgo de whiff; no elegir técnicas solo por disponibilidad.
7. Los efectos cosméticos pueden limitarse por presupuesto móvil, pero nunca expulsar un proyectil activo ni un efecto que determine el estado del combate.
8. Mantener un límite de partículas, transparencias y luces dinámicas por técnica. Medir draw calls y coste GPU antes de añadir capas.
9. Cualquier clip de dominio debe cubrir activación y loop; cualquier clip de técnica debe poder sincronizarse con startup/active/recovery. Ajustar velocidad de clip con límites razonables y revisar visualmente en un GLB real.
10. Los sockets de mano y centro de FX son recomendados para anclar cargas y técnicas; el fallback de posición del motor no sustituye una revisión de rig.

## 5. Contrato de animación por personaje

### Clips base obligatorios

`Idle`, `Walk`, `Run`, `Dash`, `Guard`, `HitLight`, `HitHeavy`, `Knockdown`, `GetUp`, `AttackLight_01`, `AttackLight_02`, `AttackLight_03`.

### Clips de Gojo

`Skill_Blue`, `Skill_Red`, `Skill_Purple`, `Domain_Activate`, `Domain_Loop`, `Victory`.

### Clips de Sukuna

`Skill_Dismantle`, `Skill_Cleave`, `Domain_Activate`, `Domain_Loop`, `Victory`.

El contrato de rutas, rig, materiales, escala y audio permanece en `ASSET_CONTRACT.md`. Este documento complementa ese contrato; no lo reemplaza.

## 6. Lista de aceptación para la primera integración real

- [ ] Cada GLB contiene un esqueleto humanoide y mallas skinned válidas.
- [ ] Todos los clips base y específicos requeridos existen y tienen nombres exactos.
- [ ] Los pies permanecen apoyados y la orientación coincide con el contrato.
- [ ] Blue, Red, Purple, Dismantle y Cleave nacen desde sockets coherentes y no atraviesan al rival por saltos de frame.
- [ ] Los dos dominios activan, mantienen y restauran correctamente el entorno.
- [ ] Las animaciones se sincronizan con el frame data a 60 Hz sin aceleraciones bruscas.
- [ ] Los VFX se limpian al impactar, interrumpirse y terminar la ronda.
- [ ] El HUD táctil y el teclado muestran las mismas acciones disponibles y costes.
- [ ] La escena se prueba en Safari iOS real; la validación automatizada no cuenta como sustituto.
- [ ] Los assets y audios tienen licencia/autorización documentada.

## 7. Fuentes internas de verdad

- `config.js`: frame data, costes, alcance y rutas de GLB.
- `CombatSystem.js`: estados, buffers, resolución de impactos, guardia, Infinity y proyectiles.
- `VFXSystem.js`: efectos, partículas, persistencia y límites.
- `DomainEnvironment.js`: transiciones de escenario de los dominios.
- `ASSET_CONTRACT.md`: formato, rig, sockets, clips y requisitos de audio.

Si este documento y el código difieren, el código describe el comportamiento actual; cualquier cambio de diseño debe convertirse en una modificación de código y pruebas en un PR separado.
