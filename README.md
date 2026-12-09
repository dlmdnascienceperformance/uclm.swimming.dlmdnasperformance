# UCLM Swimming Performance · FMS Movement Lab

**Cribado de movimiento funcional (FMS), asimetrías y prevención de lesiones** para el equipo UCLM · FNCLM Swimming Performance.
Creado por **Sport Scientist DanilMedina** (creador e investigador).

App web 100 % estática (HTML + CSS + JS, sin servidor) con dos perfiles:

| Perfil | Usuario | Qué ve |
|---|---|---|
| **Atleta** (18) | `UCLM_SW_01` … `UCLM_SW_18` | Solo su perfil: resumen, gráfico de araña, barras D/I, mapa corporal con semáforo, compensaciones (lesiones a vigilar y adaptaciones), rutina preventiva personalizada, evolución |
| **Entrenador** | `ARD_UCLM` | Panel de equipo, **informe técnico imprimible** (correlaciones, ecuaciones de la recta, lateralidad, hallazgos), todos los atletas, calidad de datos y, por atleta, secciones **editables**: reevaluación FMS, lactato, competición (tiempo, lugar, dolor), CMJ/SJ y otras métricas, seguimiento y molestias |

## Estructura

```
index.html            Portada + app
css/styles.css        Tema negro/rojo (+ hoja "papel" para el informe)
js/engine.js          Reglas FMS (lado más bajo, dolor = 0), IPI, estadística (Spearman, OLS, test del signo)
js/content.js         Criterios del manual FMS v3.0, semáforo de ejercicios, biblioteca de ejercicios, estilos de nado
js/routine.js         Mapa corporal, perfil y rutina personalizada (algoritmo FMS: movilidad → control motor → patrón)
js/core.js · athlete.js · forms.js · coach.js · main.js   Interfaz
js/vault.js           Datos CIFRADOS (AES-256-GCM) — lo único que contiene datos
js/vendor/            Chart.js (local, sin CDN)
assets/               Escudo y tipografías (Barlow Condensed, Inter)
tools/                parse_excel.py · build_vault.py (regenerar datos)
```

## Publicar en GitHub Pages

1. Crea el repositorio y sube **el contenido de esta carpeta** (el `.gitignore` ya excluye lo privado).
2. *Settings → Pages → Deploy from a branch → `main` / `(root)`*.
3. La app quedará en `https://<usuario>.github.io/<repo>/`.

Para probar en local: `python -m http.server 8000` y abre `http://localhost:8000` (el cifrado del navegador requiere HTTPS o localhost; abrir `index.html` con doble clic también funciona en Chrome/Edge/Firefox actuales).

## Seguridad de los datos (importante)

Una web estática **no puede** tener un login "de servidor". Por eso los datos **no están en claro**: `js/vault.js` contiene un bloque cifrado por usuario (AES-256-GCM, clave derivada de la contraseña con PBKDF2-SHA256, 300 000 iteraciones). Sin la contraseña correcta, nadie puede leer los datos aunque abra el código fuente. Cada atleta solo puede descifrar **su** bloque (más medias de equipo anónimas); el entrenador descifra todo.

- Las contraseñas (código de 12 caracteres, ~60 bits) están en el archivo privado `credenciales.csv`. **No lo subas a GitHub.** Entrega a cada atleta solo la suya.
- Si una contraseña se filtra, regenera: `python tools/build_vault.py --data data.json --make-credentials credenciales.csv` y vuelve a construir el vault.
- Las ediciones del entrenador se guardan **en su navegador** (localStorage). Los atletas solo ven lo que esté publicado en el vault.
- Los nombres reales **no** se incluyen en ningún archivo: solo códigos `UCLM_SW_xx`.

## Repetir el test (mitad / final de temporada)

1. Entra como `ARD_UCLM` → atleta → **✎ FMS / reevaluación → Nueva evaluación**. El informe, la araña comparativa, los cambios por patrón y las correlaciones se recalculan solos con la última evaluación.
2. Para que los atletas vean lo nuevo: **Datos y exportación → JSON completo** → guárdalo como `data.json` → 
   ```bash
   pip install -r tools/requirements.txt
   python tools/build_vault.py --data data.json --credentials credenciales.csv --out js/vault.js
   ```
   → sube el nuevo `js/vault.js`.
3. **CSV para pandas**: una fila por atleta y evaluación (puntuaciones D/I, finales, total, asimetrías, dolor, IPI), listo para `pandas.read_csv()`.

Para empezar desde otro Excel con el mismo formato: `python tools/parse_excel.py FMS.xlsx data.json`.

## Metodología resumida

- **Puntuación final** = lado más bajo; **total** = suma de 7 finales (0–21). **Dolor = 0** y se deriva a un profesional sanitario (manual FMS v3.0).
- **Descartes**: tobillo y hombro `(+)` = dolor. En el Excel del equipo, extensión y flexión usan `(+)` = *sin* dolor; la app lo respeta y el editor usa Sí/No explícito.
- **Eslabón débil** (algoritmo FMS): ASLR → movilidad de hombro → estabilidad rotatoria → flexión de tronco → zancada → paso de valla → sentadilla; primer patrón con 1 o asimetría.
- **Semáforo de ejercicio** (rojo/ámbar/verde): traducción de la lista del manual (B. Jones).
- **IPI** (Índice de Prioridad de Intervención, 0–100): indicador interno orientativo, **no validado**.
- **Estadística**: ρ de Spearman (datos ordinales) con p bilateral por t, recta OLS, corrección de Bonferroni señalada, test del signo exacto para la lateralidad de asimetrías. Validado contra SciPy (0 discrepancias en 42 correlaciones).

## Límites

El FMS es un cribado: **no diagnostica ni predice lesiones individuales**, y su relación con lesiones en natación no está establecida. Con n = 18, datos ordinales y múltiples comparaciones, los hallazgos son exploratorios. Las asociaciones con lesiones y la relevancia por estilo son hipótesis de trabajo. Los ejercicios "sin dolor" solo deben usarse con el visto bueno de un profesional sanitario.

## Referencias

- Functional Movement Systems. *FMS Nivel 1 – Manual v3.0*.
- Cook G, Burton L, Hoogenboom BJ, Voight M. *Int J Sports Phys Ther* 2014;9(3):396-409 y 9(4):549-563.
- Kiesel K, Plisky PJ, Voight ML. *N Am J Sports Phys Ther* 2007;2(3):147-158.

© Sport Scientist DanilMedina. FMS® es marca de Functional Movement Systems; el manual no se incluye en este repositorio.
