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

## Métricas de jugadores

Abre un clip, pulsa **Métricas** y marca 4 puntos del campo en un momento en que se vean bien las líneas. La cámara puede moverse. La app busca a los jugadores, los sigue y calcula distancia, velocidad máxima y media, sprints, metros por zona de velocidad, mapa de calor, distancia al rival más cercano y posición media. Los datos se pueden mostrar sobre el vídeo, exportar con el clip, bajar en una tabla o pasar a la pizarra.

- Son medidas aproximadas a partir de la imagen, no de GPS.
- Todo se calcula en el dispositivo. La primera vez se descargan 16 MB.
- Clips de hasta 2 minutos.
- El detector tiene licencia AGPL-3.0: lee `docs/ia/LICENCIAS.md` antes de vender la app o cerrar su código.

## Carpetas

- `docs/cantera/`: la app de gestión de la cantera (un solo HTML).
- `docs/`: la app (HTML, CSS y JavaScript, sin compilar). Al cambiar algo, ejecuta `python3 herramientas/version.py <versión>`: la app instalada se actualiza sola al abrirla y, si ya está abierta, muestra el botón **Actualizar**.
- **Versiones** (Releases): con cada versión nueva, GitHub crea solo el archivo para PC, que se abre con doble clic.
- `android/`: el instalador para Android. `build.sh` crea el APK. La clave de firma no está en el repositorio.
- `pruebas/`: comprueban la app en un navegador y los cálculos con resultados conocidos. Se pasan solas con cada cambio y cada lunes (pestaña **Actions**). A mano: `cd pruebas && npm install && npx playwright install chromium && npm test`.
- `herramientas/un-solo-html.py`: junta la app en un único archivo HTML que se abre con doble clic.

## Componentes de terceros

[Mediabunny](https://mediabunny.dev) (MPL-2.0), [PptxGenJS](https://github.com/gitbrent/PptxGenJS) (MIT) y la tipografía Barlow (OFL).
