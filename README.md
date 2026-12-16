# Muelle 9 — Shooter 3D

Shooter multijugador en primera persona, en 3D, estilo CS, que se juega en el
navegador **sin instalar nada**. Personajes seleccionables, muchas armas,
movimiento con inercia, construcción tipo Fortnite, cofres con botín, bots con
IA y **online por código de sala**.

## 🎮 Jugar

- **En línea (recomendado):** https://alvarow82.github.io/muelle9/
- **Local:** descarga [`dist/Muelle9.html`](dist/Muelle9.html) y ábrelo con doble clic.

Ambas opciones son un único archivo autocontenido: no requiere servidor ni instalación.

## 🕹️ Controles

- **WASD** moverse · **Ratón** apuntar · **Clic** disparar · **Clic derecho** apuntar (mira)
- **R** recargar · **1-6** cambiar arma · **G** granada · **Q** habilidad
- **Espacio** saltar · **Ctrl** agacharse · **Shift** andar en silencio
- **F** picar (árboles, rocas, muros → material ▣) · **E** abrir cofre
- **V** construir (1 muro · 2 rampa · 3 suelo · clic coloca · clic derecho edita/pica)

## 👥 Online con un amigo

1. Uno pulsa **Crear sala** y comparte el código (empieza por `M9-`).
2. El otro escribe el código y pulsa **Unirse**.
3. Cuando aparece el **✓**, quien creó la sala pulsa **JUGAR**.

Conexión P2P (WebRTC) con STUN + TURN de relé, así que funciona también entre
redes distintas. Si una red bloquea WebRTC por completo, probad en la misma red
o con datos del móvil.

## 🧩 Modos

- **Solo + bots** · **Por equipos** (TDM) · **Todos contra todos** (FFA) · **1 vs 1**
- Nº de bots ajustable (0 = ninguno) y dificultad Fácil / Normal / Difícil.

## 🛠️ Estructura y build

- `src/` — código fuente: `index.html`, `style.css`, `game.js` y las librerías
  (`three.min.js`, `peerjs.min.js`).
- `build-single.js` — genera el archivo único `dist/Muelle9.html` incrustando
  todo en línea.
- `index.html` (raíz) — copia del archivo único, que es lo que sirve GitHub Pages.

Para reconstruir el archivo único:

```bash
node build-single.js
```

## 🧱 Tecnología

Three.js (render 3D) y PeerJS (WebRTC para el online). Sin frameworks ni
dependencias de compilación.
