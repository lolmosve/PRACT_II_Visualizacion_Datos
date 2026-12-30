# La penalización de la maternidad

Visualización web sobre empleo, ingresos, cuidados y trayectorias laborales a partir de una selección de la Encuesta de Fecundidad del INE de 2018.

## Estructura

```text
proyecto_penalizacion_maternidad/
├── index.html
├── css/
│   └── styles.css
├── js/
│   └── app.js
├── data/
│   └── encuesta_fecundidad_2018.csv
├── README.md
└── LICENSE
```

## Cómo ejecutarlo en local

No abras `index.html` directamente desde el explorador de archivos. La página carga el CSV mediante `fetch` (a través de `d3.csv`), por lo que hay que abrirla desde un servidor local.

Con Python, desde la carpeta del proyecto:

```bash
python -m http.server 8000
```

Después abre `http://localhost:8000` en el navegador.

La librería D3.js 7.9.0 se carga desde jsDelivr y las fuentes tipográficas desde Google Fonts. Por tanto, hace falta conexión a internet para cargar esas dependencias. El resto de los archivos de la visualización y el CSV están incluidos en esta carpeta.

## Publicación en GitHub Pages

1. Sube el contenido de esta carpeta a un repositorio público.
2. En GitHub, entra en **Settings → Pages**.
3. Selecciona la rama principal y la carpeta raíz (`/root`).
4. Guarda los cambios y utiliza la URL que genere GitHub Pages.

La página es estática; no necesita servidor de aplicaciones ni instalación de paquetes.

## Decisiones de análisis

- La muestra de trabajo contiene 5.000 registros: 2.500 mujeres y 2.500 hombres.
- Los porcentajes se calculan sin aplicar `factor_ponderacion`. El fichero está equilibrado por sexo y la aplicación no presupone que los factores originales se hayan recalibrado para esta muestra. Antes de presentar resultados como estimaciones de población habría que revisar el diseño muestral y el cálculo de los pesos.
- Se comparan cuatro grupos: mujeres sin hijos, mujeres con hijos, hombres sin hijos y hombres con hijos.
- `tipo_jornada` se calcula solo entre quienes tienen una respuesta válida de jornada; `tipo_contrato`, solo entre quienes tienen un contrato informado.
- Los gráficos de recursos de cuidado, gasto y satisfacción se restringen a personas que conviven con menores de 14 años y tienen una respuesta válida en la variable correspondiente.
- Los recursos de cuidado se extraen de respuestas que pueden incluir varias opciones. Por eso sus porcentajes pueden sumar más del 100 %.
- La mediana de ingresos se calcula sobre el orden de los tramos declarados; no representa un salario medio exacto.
- No se representan las variables de impacto (`impacto_hijos_empleo`, `impacto_hijos_carrera_profesional`, `impacto_hijos_economia` e `impacto_hijos_tiempo_libre`): en este CSV están vacías para todos los registros de personas con hijos y contienen respuestas en registros sin hijos. Hay que revisar la preparación o la codificación de esas columnas antes de utilizarlas.
- No se utiliza `comunidad_autonoma` para comparar territorios: en este CSV está vacía en los 2.500 registros de hombres.
- La encuesta es de 2018. La visualización describe diferencias y asociaciones en esta muestra; no permite establecer causalidad ni describir directamente la situación actual.

## Fuente

Instituto Nacional de Estadística (INE). *Encuesta de Fecundidad 2018*. Resultados definitivos: https://www.ine.es/prensa/ef_2018_d.pdf

El fichero CSV incluido es la selección de trabajo facilitada para el proyecto. El archivo de licencia incluido se aplica al código de esta visualización; no sustituye las condiciones de uso de los datos originales del INE.


