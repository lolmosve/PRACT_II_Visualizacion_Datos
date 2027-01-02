# La penalización de la maternidad

Visualización narrativa sobre empleo, ingresos, cuidados y trayectorias laborales a partir de la Encuesta de Fecundidad 2018 del INE. Desarrollada con HTML, CSS, JavaScript y D3.js.

## Estructura

```text
.
- index.html
- css/styles.css
- js/app.js
- data/encuesta_fecundidad_2018.csv
- README.md
```

## Ejecución local

Desde la carpeta del proyecto, ejecuta `python -m http.server 8000` y abre `http://localhost:8000`.

## GitHub Pages

[Ver la visualización publicada](https://lolmosve.github.io/PRACT_II_Visualizacion_Datos/).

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

Instituto Nacional de Estadística (INE). *Encuesta de Fecundidad 2018*. Resultados definitivos: [https://www.ine.es/prensa/ef_2018_d.pdf](https://www.ine.es/prensa/ef_2018_d.pdf)

El fichero CSV incluido es la selección de trabajo facilitada para el proyecto. El archivo de licencia incluido se aplica al código de esta visualización; no sustituye las condiciones de uso de los datos originales del INE.