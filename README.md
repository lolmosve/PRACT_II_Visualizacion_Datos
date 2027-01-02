# La penalizaciÃ³n de la maternidad

VisualizaciÃ³n narrativa sobre empleo, ingresos, cuidados y trayectorias laborales a partir de la Encuesta de Fecundidad 2018 del INE. Desarrollada con HTML, CSS, JavaScript y D3.js.

## Estructura

```text
.
├── index.html
├── css/
│   └── styles.css
├── js/
│   └── app.js
├── data/
│   └── encuesta_fecundidad_2018.csv
└── README.md
```

## EjecuciÃ³n local

Desde la carpeta del proyecto, se ejecuta `python -m http.server 8000` y abre `http://localhost:8000`.

## GitHub Pages

[Ver la visualizaciÃ³n publicada](https://lolmosve.github.io/PRACT_II_Visualizacion_Datos/).

## Decisiones de anÃ¡lisis

- La muestra de trabajo contiene 5.000 registros: 2.500 mujeres y 2.500 hombres.
- Los porcentajes se calculan sin aplicar `factor_ponderacion`. El fichero estÃ¡ equilibrado por sexo y la aplicaciÃ³n no presupone que los factores originales se hayan recalibrado para esta muestra. Antes de presentar resultados como estimaciones de poblaciÃ³n habrÃ­a que revisar el diseÃ±o muestral y el cÃ¡lculo de los pesos.
- Se comparan cuatro grupos: mujeres sin hijos, mujeres con hijos, hombres sin hijos y hombres con hijos.
- `tipo_jornada` se calcula solo entre quienes tienen una respuesta vÃ¡lida de jornada; `tipo_contrato`, solo entre quienes tienen un contrato informado.
- Los grÃ¡ficos de recursos de cuidado, gasto y satisfacciÃ³n se restringen a personas que conviven con menores de 14 aÃ±os y tienen una respuesta vÃ¡lida en la variable correspondiente.
- Los recursos de cuidado se extraen de respuestas que pueden incluir varias opciones. Por eso sus porcentajes pueden sumar mÃ¡s del 100 %.
- La mediana de ingresos se calcula sobre el orden de los tramos declarados; no representa un salario medio exacto.
- No se representan las variables de impacto (`impacto_hijos_empleo`, `impacto_hijos_carrera_profesional`, `impacto_hijos_economia` e `impacto_hijos_tiempo_libre`): en este CSV estÃ¡n vacÃ­as para todos los registros de personas con hijos y contienen respuestas en registros sin hijos. Hay que revisar la preparaciÃ³n o la codificaciÃ³n de esas columnas antes de utilizarlas.
- No se utiliza `comunidad_autonoma` para comparar territorios: en este CSV estÃ¡ vacÃ­a en los 2.500 registros de hombres.
- La encuesta es de 2018. La visualizaciÃ³n describe diferencias y asociaciones en esta muestra; no permite establecer causalidad ni describir directamente la situaciÃ³n actual.

## Fuente

Instituto Nacional de EstadÃ­stica (INE). *Encuesta de Fecundidad 2018*.
