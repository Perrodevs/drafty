# Drafty

**Claude escribe el post. Tú lo publicas en X.**

[Página web](https://perrodevs.github.io/drafty/) | [English](README.md)

![Drafty: Claude escribe, tú publicas. Un borrador en una hoja de papel con el botón Abrir en X.](docs/cover-es.png)

Le dices a Claude "hazme un post en Drafty sobre lo que construí hoy" y el borrador aparece en un panel de Chrome, junto a X. Lo editas, abres X con el texto ya puesto y le das publicar tú.

Drafty es gratis: no usa la API de X, ni servidores, ni llaves. Funciona con Claude, con Codex y con cualquier agente compatible con MCP o que pueda escribir archivos.

## Instalar con tu agente

Pégale esto a tu agente:

```text
Descarga https://github.com/Perrodevs/drafty en una carpeta permanente, lee AGENTS.md y ayúdame a instalar Drafty en Chrome y a conectarlo contigo. Antes de instalarlo, dime qué permisos pide.
```

## Instalar a mano

Necesitas Chrome 123 o posterior.

1. [Descarga el ZIP](https://github.com/Perrodevs/drafty/archive/refs/heads/main.zip) y descomprímelo en una carpeta que no vayas a mover ni borrar. Chrome usa la extensión desde ahí.
2. Abre `chrome://extensions`, activa **Modo de desarrollador**, elige **Cargar descomprimida** y selecciona la carpeta que tiene `manifest.json`.
3. Abre `drafty.mcpb` con doble clic. La app de Claude te pide confirmar y elegir la carpeta de Drafty.

Haz clic en el icono de Drafty en Chrome. Cuando el panel diga **Claude conectado**, pide un post en un chat nuevo.

### Claude Code y Codex

Sáltate el paso 3 y ejecuta uno de estos con la ruta de tu carpeta. Necesitan Node 18 o posterior.

```sh
claude mcp add --scope user drafty -- node "/ruta/a/drafty/mcp/server.js"
codex mcp add drafty -- node "/ruta/a/drafty/mcp/server.js"
```

## Usar

1. Pídele a tu agente un post en Drafty. Si quieres imagen o video, dile cuál archivo de tu computadora.
2. Edita el borrador en el panel.
3. Elige **Abrir en X**. Si escribiste tu usuario en el panel, tu perfil se abre detrás del post.
4. Agrega la imagen o el video. **Copiar imagen** la deja lista para pegar. **Guardar video** te lo muestra en su carpeta para que lo arrastres. Espera a que X diga **Ready**.
5. Dale Post en X y luego elige **Ya lo publiqué** en Drafty.

## Qué puede ver

La extensión pide tres permisos: panel lateral, almacenamiento local y descargas. No puede leer páginas web, ni X, ni tu cuenta.

El conector escribe en la carpeta `drafts` de Drafty y copia ahí las imágenes o videos que tu agente le indique. No se conecta a internet. Lo que escribes en un chat sí pasa por el agente que uses.

Drafty nunca publica por ti. X prohíbe manejar su página con programas, así que Drafty abre el [enlace oficial de X para escribir un post](https://docs.x.com/x-for-websites/post-button/guides/web-intent) y ahí se detiene.

## Si algo falla

| Qué ves | Qué hacer |
| --- | --- |
| El panel no dice **Claude conectado** | Mantén abierta la app de Claude. En los ajustes del conector, revisa que la carpeta elegida sea la de Drafty. Si acabas de instalarlo, cierra la app por completo y ábrela otra vez. |
| Claude no conoce Drafty | Usa un chat nuevo en la app de Claude de la misma computadora. El conector vive ahí. |
| **Post** sale apagado en X | Espera a que termine de subir el video. |
| Tu agente no sabe qué publicaste | Drafty no le avisa. Solo el panel lo sabe. |

Drafty se ha probado en Mac. Está hecho para funcionar también en Windows y Linux, pero falta confirmarlo. [Cuéntanos cómo te va](https://github.com/Perrodevs/drafty/issues).

## Licencia

[MIT](LICENSE). La letra es Familjen Grotesk, con licencia [OFL](fonts/OFL.txt).

Un proyecto independiente de [poshoDEV](https://github.com/Perrodevs), sin relación con Anthropic ni con X.
