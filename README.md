# EDITOR-TACTICO
editor de video para futbol


Editor de vídeo para analizar partidos: corta clips por categorías, dibuja sobre la imagen, prepara jugadas en la pizarra táctica y exporta los clips o una presentación. Los vídeos no salen de tu dispositivo.

## Usarlo e instalarlo

1. En este repositorio, entra en **Settings > Pages**.
2. En **Source** elige **Deploy from a branch**, rama `main`, carpeta `/docs`, y pulsa **Save**.
3. Al cabo de un par de minutos la app estará en `https://serranus86.github.io/EDITOR-TACTICO/`.
4. Ábrela en el móvil o en el ordenador y pulsa **Instalar**. En iPhone: Safari > Compartir > Añadir a pantalla de inicio.

Con una cuenta gratuita de GitHub, Pages necesita que el repositorio sea público.

## App de la cantera

En `docs/cantera/` está la app de gestión de la cantera: jugadores, equipos, asistencia, planificación de sesiones, partidos del fin de semana con cámaras Veo, ropa, lesiones y pizarra táctica.

- Dirección: `https://serranus86.github.io/EDITOR-TACTICO/cantera/` (con Pages activado como se explica arriba).
- Para instalarla, ábrela y pulsa **Instalar app**. En iPhone: Safari > Compartir > Añadir a pantalla de inicio.
- Los datos se guardan en cada dispositivo. Para pasarlos de uno a otro: **Ajustes > Copia de seguridad > Exportar datos** y, en el otro, **Importar datos**.
- Al cambiar algo, sube el número de versión en `docs/cantera/sw.js`.

## Carpetas

- `docs/cantera/`: la app de gestión de la cantera (un solo HTML).
- `docs/`: la app (HTML, CSS y JavaScript, sin compilar). Al cambiar algo, sube el número de versión en `sw.js` para que se actualice en los dispositivos instalados.
- `android/`: el instalador para Android. `build.sh` crea el APK. La clave de firma no está en el repositorio.
- `herramientas/un-solo-html.py`: junta la app en un único archivo HTML que se abre con doble clic.

## Componentes de terceros

[Mediabunny](https://mediabunny.dev) (MPL-2.0), [PptxGenJS](https://github.com/gitbrent/PptxGenJS) (MIT) y la tipografía Barlow (OFL).
