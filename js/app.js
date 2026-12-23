/* La penalización de la maternidad · D3.js */
(() => {
  'use strict';

  const DATA_URL = 'data/encuesta_fecundidad_2018.csv';
  const GROUPS = [
    { key: 'Mujer|0', label: 'Mujeres · sin hijos', color: '#8db9a3', sex: 'Mujer', parent: false },
    { key: 'Mujer|1', label: 'Mujeres · con hijos', color: '#24745a', sex: 'Mujer', parent: true },
    { key: 'Hombre|0', label: 'Hombres · sin hijos', color: '#edb17e', sex: 'Hombre', parent: false },
    { key: 'Hombre|1', label: 'Hombres · con hijos', color: '#d97732', sex: 'Hombre', parent: true }
  ];
  const GROUP_MAP = new Map(GROUPS.map(d => [d.key, d]));
  const SEX_COLORS = { Mujer: '#24745a', Hombre: '#d97732' };
  const SEX_LIGHT = { Mujer: '#8db9a3', Hombre: '#edb17e' };
  const AGE_BANDS = [
    { key: '18-24', label: '18–24', min: 18, max: 24 },
    { key: '25-34', label: '25–34', min: 25, max: 34 },
    { key: '35-44', label: '35–44', min: 35, max: 44 },
    { key: '45-55', label: '45–55', min: 45, max: 55 }
  ];
  const INCOME_ORDER = [
    'No tiene ingresos',
    'Menos de 500 euros',
    'De 500 a menos de 1000 euros',
    'De 1000 a menos de 1500 euros',
    'De 1500 a menos de 2000 euros',
    'De 2000 a menos de 2500 euros',
    'De 2500 a menos de 3000 euros',
    'De 3000 a menos de 5000 euros',
    'De 5000 euros o más'
  ];
  const INCOME_SHORT = ['Sin ingresos', '<500 €', '500–999 €', '1.000–1.499 €', '1.500–1.999 €', '2.000–2.499 €', '2.500–2.999 €', '3.000–4.999 €', '5.000 € o más'];
  const INCOME_PALETTE = ['#333d37', '#59675e', '#788a7e', '#9cab9e', '#b9c5b9', '#d2d7ca', '#e3d9c8', '#e8c19d', '#d97732'];
  const EDUCATION_ORDER = [
    'Menos que primaria',
    'Educación primaria',
    'Primera etapa de educación secundaria y similar (con orientación general o profesional)',
    'Segunda etapa de educación secundaria y similar (con orientación general o profesional)',
    'Educación postsecundaria no superior',
    'Enseñanzas de formación profesional, artes plásticas y diseño y deportivas de grado superior y equivalentes; títulos propios universitarios que precisan del título de bachiller, de duración igual o superior a 2 años',
    'Grados universitarios de hasta 240 créditos ECTS, diplomados universitarios, títulos propios universitarios de experto o especialista, y similares',
    'Grados universitarios de hasta 240 créditos ECTS, licenciados, másteres y especialidades en Ciencias de la Salud por el sistema de residencia, y similares',
    'Enseñanzas de doctorado'
  ];
  const EDUCATION_SHORT = [
    'Menos que primaria', 'Educación primaria', 'Secundaria · primera etapa', 'Secundaria · segunda etapa',
    'Postsecundaria no superior', 'FP de grado superior', 'Universidad / grado',
    'Universidad / máster', 'Doctorado'
  ];
  const CARE_COMPONENTS = [
    { key: 'school', label: 'Escuela infantil', test: s => s.includes('escuela infantil') },
    { key: 'family', label: 'Abuelos u otros familiares', test: s => s.includes('abuelos') || s.includes('otro familiar') },
    { key: 'after', label: 'Actividades extraescolares', test: s => s.includes('extraescolares') },
    { key: 'nanny', label: 'Niñera', test: s => s.includes('niñera') },
    { key: 'other', label: 'Otras alternativas', test: s => s.includes('otras alternativas') },
    { key: 'none', label: 'No utiliza ningún recurso', test: s => s.includes('no utiliza nada') }
  ];

  const state = {
    sex: 'all',
    parent: 'all',
    age: 'all',
    children: 'all',
    employmentAgeMetric: 'employment',
    workCompositionMetric: 'tipo_jornada',
    incomeMetric: 'noIncome',
    education: 'all',
    careView: 'components',
    familyMetric: 'employment',
    childAgeMetric: 'employment'
  };
  let rawData = [];
  let tooltip;

  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));

  function numeric(value) {
    if (value === null || value === undefined || value === '') return NaN;
    const result = Number(String(value).replace(',', '.'));
    return Number.isFinite(result) ? result : NaN;
  }

  function parseRow(row) {
    const numericFields = [
      'factor_ponderacion', 'edad', 'residentes_hogar', 'ingresos_hogar', 'horas_jornada_parcial',
      'numero_empleos_anteriores', 'empleos_mas_12_meses', 'edad_primer_trabajo', 'antiguedad_empleo',
      'numero_hijos', 'hijos_biologicos', 'hijos_biologicos_adoptados', 'hijos_convivientes',
      'hijos_convivientes_0_3', 'hijos_convivientes_4_9', 'hijos_convivientes_10_13', 'edad_primer_hijo',
      'gasto_cuidado_hijos', 'satisfaccion_cuidado_hijos', 'hijos_deseados', 'numero_hijos_deseados'
    ];
    numericFields.forEach(key => { row[key] = numeric(row[key]); });
    row.edad_estabilidad_laboral_num = numeric(row.edad_estabilidad_laboral);
    row.parent = row.numero_hijos > 0;
    row.groupKey = `${row.sexo}|${row.parent ? 1 : 0}`;
    row.ageBand = AGE_BANDS.find(b => row.edad >= b.min && row.edad <= b.max)?.key || 'other';
    return row;
  }

  function groupLabel(key) { return GROUP_MAP.get(key)?.label || key; }
  function groupColor(key) { return GROUP_MAP.get(key)?.color || '#777a72'; }
  function fmtPct(value) { return `${Math.round(value)} %`; }
  function fmtN(value) { return new Intl.NumberFormat('es-ES').format(value); }
  function fmtEuro(value) { return `${new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(value)} €`; }
  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function getFilteredData() {
    return rawData.filter(d => {
      if (state.sex !== 'all' && d.sexo !== state.sex) return false;
      if (state.parent === 'yes' && !d.parent) return false;
      if (state.parent === 'no' && d.parent) return false;
      if (state.age !== 'all' && d.ageBand !== state.age) return false;
      if (state.children === '1' && d.numero_hijos !== 1) return false;
      if (state.children === '2' && d.numero_hijos !== 2) return false;
      if (state.children === '3+' && d.numero_hijos < 3) return false;
      return true;
    });
  }

  function groupRows(rows, keyFn = d => d.groupKey) {
    return d3.group(rows, keyFn);
  }

  function orderedGroups(rows) {
    const available = new Set(rows.map(d => d.groupKey));
    return GROUPS.filter(g => available.has(g.key));
  }

  function metricStat(rows, metric) {
    let valid = rows;
    let match = () => false;
    if (metric === 'employment') {
      valid = rows.filter(d => d.trabaja_actualmente === 'Si' || d.trabaja_actualmente === 'No');
      match = d => d.trabaja_actualmente === 'Si';
    } else if (metric === 'partTime') {
      valid = rows.filter(d => !!d.tipo_jornada);
      match = d => d.tipo_jornada === 'Parcial';
    } else if (metric === 'temporary') {
      valid = rows.filter(d => !!d.tipo_contrato);
      match = d => d.tipo_contrato === 'Eventual/Temporal';
    } else if (metric === 'noIncome') {
      valid = rows.filter(d => !!d.ingresos_personales);
      match = d => d.ingresos_personales === 'No tiene ingresos';
    } else if (metric === 'under1000') {
      valid = rows.filter(d => !!d.ingresos_personales);
      match = d => ['No tiene ingresos', 'Menos de 500 euros', 'De 500 a menos de 1000 euros'].includes(d.ingresos_personales);
    } else if (metric === 'over1500') {
      valid = rows.filter(d => !!d.ingresos_personales);
      match = d => INCOME_ORDER.indexOf(d.ingresos_personales) >= 4;
    }
    const count = valid.length;
    const selected = valid.filter(match).length;
    return { value: count ? selected / count * 100 : NaN, count, selected };
  }

  function buildSvg(containerSelector, height, margin = { top: 16, right: 24, bottom: 38, left: 140 }) {
    const container = $(containerSelector);
    if (!container) return null;
    while (container.nextElementSibling && container.nextElementSibling.classList.contains('legend')) {
      container.nextElementSibling.remove();
    }
    container.innerHTML = '';
    const width = Math.max(300, Math.floor(container.getBoundingClientRect().width || 700));
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;
    const svg = d3.select(container).append('svg').attr('viewBox', `0 0 ${width} ${height}`).attr('width', '100%').attr('height', height).attr('role', 'group');
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    svg.attr('opacity', 0).transition().duration(reduceMotion ? 0 : 240).attr('opacity', 1);
    const root = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);
    return { svg, root, width, height, margin, innerWidth, innerHeight, container };
  }

  function emptyChart(selector, message) {
    const container = $(selector);
    if (container) container.innerHTML = `<div class="chart-empty">${esc(message)}</div>`;
  }

  function showTooltip(event, html) {
    if (!tooltip) return;
    tooltip.innerHTML = html;
    tooltip.style.display = 'block';
    const pad = 14;
    const x = Math.min(event.clientX + pad, window.innerWidth - tooltip.offsetWidth - 10);
    const y = Math.min(event.clientY + pad, window.innerHeight - tooltip.offsetHeight - 10);
    tooltip.style.left = `${Math.max(8, x)}px`;
    tooltip.style.top = `${Math.max(8, y)}px`;
  }
  function hideTooltip() { if (tooltip) tooltip.style.display = 'none'; }
  function attachTooltip(selection, htmlFn) {
    selection
      .on('mouseenter', function(event, d) { showTooltip(event, htmlFn(d)); })
      .on('mousemove', function(event, d) { showTooltip(event, htmlFn(d)); })
      .on('mouseleave', hideTooltip)
      .on('focus', function(event, d) { showTooltip(event, htmlFn(d)); })
      .on('blur', hideTooltip);
  }

  function applyGroupFilter(sex, parent = null) {
    state.sex = sex || 'all';
    state.parent = parent === null ? 'all' : (parent ? 'yes' : 'no');
    state.children = 'all';
    $('#sexFilter').value = state.sex;
    $('#parentFilter').value = state.parent;
    $('#childrenFilter').value = 'all';
    renderAll();
  }

  function bindGroupFilter(selection, getGroup) {
    selection.attr('tabindex', 0).attr('role', 'button').style('cursor', 'pointer').on('click', function(event, d) {
      const group = getGroup(d);
      if (group) applyGroupFilter(group.sex, group.parent);
    }).on('keydown', function(event, d) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        const group = getGroup(d);
        if (group) applyGroupFilter(group.sex, group.parent);
      }
    });
  }

  function bindSexFilter(selection, getSex, parent = null) {
    bindGroupFilter(selection, d => ({ sex: typeof getSex === 'function' ? getSex(d) : getSex, parent }));
  }

  function addGroupLegend(containerSelector, groups = GROUPS) {
    const container = $(containerSelector);
    if (!container) return;
    const existing = container.parentElement.querySelector('.legend');
    if (existing) existing.remove();
    const legend = document.createElement('div');
    legend.className = 'legend';
    groups.forEach(g => {
      const item = document.createElement('span');
      item.className = 'legend-item';
      item.innerHTML = `<i class="legend-swatch" style="--swatch:${g.color}"></i>${esc(g.label)}`;
      legend.appendChild(item);
    });
    container.insertAdjacentElement('afterend', legend);
  }

  function renderGroupCards(rows) {
    const target = $('#groupCards');
    if (!target) return;
    target.innerHTML = '';
    GROUPS.forEach(g => {
      const subset = rows.filter(d => d.groupKey === g.key);
      const rate = metricStat(subset, 'employment');
      const card = document.createElement('article');
      card.className = 'group-card';
      card.style.setProperty('--group-color', g.color);
      card.innerHTML = `<span class="group-name">${esc(g.label)}</span><strong class="group-n">${fmtN(subset.length)}</strong><div class="group-stat">${rate.count ? `${fmtPct(rate.value)} trabaja · ${fmtN(rate.count)} respuestas` : 'Sin registros con estos filtros'}</div>`;
      target.appendChild(card);
    });
  }

  function renderFilterCount(rows) {
    const el = $('#filterCount');
    const total = rawData.length;
    el.textContent = `${fmtN(rows.length)} de ${fmtN(total)} personas en la selección`;
  }

  function renderOverview(rows) {
    const groups = orderedGroups(rows);
    if (!rows.length) return emptyChart('#overviewChart', 'No hay registros con esta combinación de filtros. Prueba a cambiar alguno.');
    const metrics = [
      { key: 'employment', label: 'Trabaja actualmente' },
      { key: 'partTime', label: 'Jornada parcial' },
      { key: 'temporary', label: 'Contrato temporal' },
      { key: 'noIncome', label: 'No tiene ingresos' }
    ];
    const H = 340;
    const chart = buildSvg('#overviewChart', H, { top: 15, right: 62, bottom: 34, left: 150 });
    const { root, innerWidth, innerHeight } = chart;
    const x = d3.scaleLinear().domain([0, 100]).range([0, innerWidth]);
    const y = d3.scaleBand().domain(metrics.map(d => d.key)).range([0, innerHeight]).padding(.42);
    root.append('g').attr('class', 'axis').attr('transform', `translate(0,${innerHeight})`).call(d3.axisBottom(x).ticks(5).tickFormat(d => `${d}%`));
    root.selectAll('.grid-line').data([0, 25, 50, 75, 100]).join('line').attr('class', 'grid-line').attr('x1', d => x(d)).attr('x2', d => x(d)).attr('y1', 0).attr('y2', innerHeight);
    root.selectAll('.metric-label').data(metrics).join('text').attr('class', 'chart-label').attr('x', -12).attr('y', d => y(d.key) + y.bandwidth()/2 + 4).attr('text-anchor', 'end').text(d => d.label);
    const points = [];
    metrics.forEach(m => groups.forEach((g, i) => {
      const subset = rows.filter(d => d.groupKey === g.key);
      const stat = metricStat(subset, m.key);
      if (Number.isFinite(stat.value)) points.push({ ...stat, metric: m, group: g, offset: (i - (groups.length - 1) / 2) * 7 });
    }));
    const mark = root.selectAll('.overview-point').data(points).join('circle')
      .attr('class', 'overview-point interactive-mark').attr('cx', d => x(d.value)).attr('cy', d => y(d.metric.key) + y.bandwidth()/2 + d.offset)
      .attr('r', 5.2).attr('fill', d => d.group.color).attr('tabindex', 0).attr('aria-label', d => `${d.metric.label}: ${fmtPct(d.value)}, ${d.group.label}`);
    attachTooltip(mark, d => `<strong>${esc(d.metric.label)}</strong><span>${esc(d.group.label)}</span><br>${fmtPct(d.value)} · ${fmtN(d.selected)} de ${fmtN(d.count)}`);
    bindGroupFilter(mark, d => d.group);
    const labels = root.selectAll('.overview-value').data(points).join('text').attr('class', 'chart-small').attr('x', d => x(d.value) + 8).attr('y', d => y(d.metric.key) + y.bandwidth()/2 + d.offset + 3).text(d => fmtPct(d.value));
    labels.each(function(d) { if (d.value > 88) d3.select(this).attr('text-anchor', 'end').attr('x', x(d.value) - 8); });
    addGroupLegend('#overviewChart', groups);
  }

  function renderEmployment(rows) {
    const groups = orderedGroups(rows);
    if (!rows.length) return emptyChart('#employmentChart', 'No hay registros con estos filtros.');
    const data = groups.map(g => ({ group: g, ...metricStat(rows.filter(d => d.groupKey === g.key), 'employment') })).filter(d => d.count);
    const H = 250;
    const chart = buildSvg('#employmentChart', H, { top: 13, right: 48, bottom: 34, left: 145 });
    const { root, innerWidth, innerHeight } = chart;
    const x = d3.scaleLinear().domain([0, 100]).range([0, innerWidth]);
    const y = d3.scaleBand().domain(data.map(d => d.group.key)).range([0, innerHeight]).padding(.42);
    root.append('g').attr('class', 'axis').attr('transform', `translate(0,${innerHeight})`).call(d3.axisBottom(x).ticks(5).tickFormat(d => `${d}%`));
    root.selectAll('.grid-line').data([0, 25, 50, 75, 100]).join('line').attr('class', 'grid-line').attr('x1', d => x(d)).attr('x2', d => x(d)).attr('y1', 0).attr('y2', innerHeight);
    root.selectAll('.group-label').data(data).join('text').attr('class', 'chart-label').attr('x', -10).attr('y', d => y(d.group.key) + y.bandwidth()/2 + 4).attr('text-anchor', 'end').text(d => d.group.label);
    root.selectAll('.employment-bar').data(data).join('rect').attr('class', 'chart-bar').attr('x', 0).attr('y', d => y(d.group.key) + y.bandwidth()*.25).attr('width', d => x(d.value)).attr('height', y.bandwidth()*.5).attr('fill', d => d.group.color);
    const labels = root.selectAll('.employment-value').data(data).join('text').attr('class', 'chart-value').attr('x', d => x(d.value) + 7).attr('y', d => y(d.group.key) + y.bandwidth()/2 + 4).text(d => `${fmtPct(d.value)} · n=${fmtN(d.count)}`);
    labels.each(function(d) { if (d.value > 72) d3.select(this).attr('x', x(d.value)-7).attr('text-anchor', 'end').attr('fill', '#fffefa'); });
    const marks = root.selectAll('.employment-bar').attr('tabindex', 0).attr('aria-label', d => `${d.group.label}: ${fmtPct(d.value)}`);
    attachTooltip(marks, d => `<strong>${esc(d.group.label)}</strong><span>Trabaja actualmente</span><br>${fmtPct(d.value)} · ${fmtN(d.selected)} de ${fmtN(d.count)}`);
    bindGroupFilter(marks, d => d.group);
  }

  function renderEmploymentAge(rows) {
    const metric = state.employmentAgeMetric;
    const groups = orderedGroups(rows);
    const points = [];
    groups.forEach(g => {
      AGE_BANDS.forEach(b => {
        const subset = rows.filter(d => d.groupKey === g.key && d.age >= b.min && d.age <= b.max);
        const stat = metricStat(subset, metric);
        if (stat.count >= 5) points.push({ group: g, band: b, ...stat });
      });
    });
    if (!points.length) return emptyChart('#employmentAgeChart', 'No hay suficientes respuestas en estas franjas de edad para dibujar la comparación.');
    const H = 270;
    const chart = buildSvg('#employmentAgeChart', H, { top: 15, right: 20, bottom: 38, left: 44 });
    const { root, innerWidth, innerHeight } = chart;
    const visibleBands = AGE_BANDS.filter(b => points.some(p => p.band.key === b.key));
    const x = d3.scalePoint().domain(visibleBands.map(d => d.key)).range([0, innerWidth]).padding(.45);
    const y = d3.scaleLinear().domain([0, 100]).range([innerHeight, 0]);
    root.append('g').attr('class', 'axis').attr('transform', `translate(0,${innerHeight})`).call(d3.axisBottom(x).tickFormat(k => AGE_BANDS.find(b => b.key === k).label));
    root.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(5).tickFormat(d => `${d}%`));
    root.selectAll('.grid-line').data([0, 25, 50, 75, 100]).join('line').attr('class', 'grid-line').attr('x1', 0).attr('x2', innerWidth).attr('y1', d => y(d)).attr('y2', d => y(d));
    const line = d3.line().defined(d => Number.isFinite(d.value)).x(d => x(d.band.key)).y(d => y(d.value));
    groups.forEach(g => {
      const series = points.filter(d => d.group.key === g.key).sort((a,b) => a.band.min-b.band.min);
      if (!series.length) return;
      root.append('path').datum(series).attr('fill', 'none').attr('stroke', g.color).attr('stroke-width', 2.4).attr('d', line);
    });
    const marks = root.selectAll('.age-point').data(points).join('circle').attr('class', 'age-point interactive-mark').attr('cx', d => x(d.band.key)).attr('cy', d => y(d.value)).attr('r', 4.5).attr('fill', d => d.group.color).attr('tabindex', 0).attr('aria-label', d => `${d.group.label}, ${d.band.label}: ${fmtPct(d.value)}`);
    attachTooltip(marks, d => `<strong>${esc(d.group.label)}</strong><span>${d.band.label} años</span><br>${fmtPct(d.value)} · ${fmtN(d.selected)} de ${fmtN(d.count)}`);
    bindGroupFilter(marks, d => d.group);
    addGroupLegend('#employmentAgeChart', groups);
  }

  function renderWorkComposition(rows) {
    const field = state.workCompositionMetric;
    const categories = field === 'tipo_jornada'
      ? ['Completa con horario continuo', 'Completa con horario partido', 'Parcial']
      : ['Indefinido', 'Eventual/Temporal', 'Sin contrato'];
    const short = field === 'tipo_jornada'
      ? ['Completa · continuo', 'Completa · partido', 'Parcial']
      : ['Indefinido', 'Temporal', 'Sin contrato'];
    const palette = field === 'tipo_jornada' ? ['#a4b9aa', '#738d7d', '#d97732'] : ['#738d7d', '#d99b69', '#9a6f5c'];
    const groups = orderedGroups(rows);
    const data = groups.map(g => {
      const subset = rows.filter(d => d.groupKey === g.key && d[field]);
      const counts = categories.map((cat, i) => ({ category: cat, label: short[i], color: palette[i], count: subset.filter(d => d[field] === cat).length }));
      const total = d3.sum(counts, d => d.count);
      counts.forEach(d => d.pct = total ? d.count / total * 100 : 0);
      return { group: g, counts, total };
    }).filter(d => d.total > 0);
    if (!data.length) return emptyChart('#workCompositionChart', 'No hay respuestas válidas para este indicador con los filtros actuales.');
    const H = 260;
    const chart = buildSvg('#workCompositionChart', H, { top: 14, right: 20, bottom: 38, left: 155 });
    const { root, innerWidth, innerHeight } = chart;
    const x = d3.scaleLinear().domain([0,100]).range([0,innerWidth]);
    const y = d3.scaleBand().domain(data.map(d => d.group.key)).range([0,innerHeight]).padding(.35);
    root.append('g').attr('class','axis').attr('transform',`translate(0,${innerHeight})`).call(d3.axisBottom(x).ticks(5).tickFormat(d=>`${d}%`));
    root.selectAll('.group-label').data(data).join('text').attr('class','chart-label').attr('x',-10).attr('y',d=>y(d.group.key)+y.bandwidth()/2+4).attr('text-anchor','end').text(d=>d.group.label);
    const flat = data.flatMap(d => { let offset=0; return d.counts.map(c => { const out={...c, group:d.group, y:y(d.group.key), x0:offset}; offset+=c.pct; return out; }); });
    const bars = root.selectAll('.stack-segment').data(flat.filter(d=>d.pct>0)).join('rect').attr('class','stack-segment chart-bar').attr('x',d=>x(d.x0)).attr('y',d=>d.y+y.bandwidth()*.16).attr('width',d=>Math.max(0,x(d.pct)-x(0))).attr('height',y.bandwidth()*.68).attr('fill',d=>d.color).attr('tabindex',0).attr('aria-label',d=>`${d.group.label}: ${d.label}, ${fmtPct(d.pct)}`);
    attachTooltip(bars,d=>`<strong>${esc(d.group.label)}</strong><span>${esc(d.label)}</span><br>${fmtPct(d.pct)} · ${fmtN(d.count)} de ${fmtN(data.find(x=>x.group.key===d.group.key).total)}`);
    bindGroupFilter(bars, d => d.group);
    const legend = document.createElement('div'); legend.className='legend';
    categories.forEach((c,i)=>{ const item=document.createElement('span'); item.className='legend-item'; item.innerHTML=`<i class="legend-swatch" style="--swatch:${palette[i]}"></i>${esc(short[i])}`; legend.appendChild(item); });
    $('#workCompositionChart').insertAdjacentElement('afterend',legend);
  }

  function incomeIndex(value) { return INCOME_ORDER.indexOf(value); }
  function renderIncomeDistribution(rows) {
    const groups = orderedGroups(rows);
    const data = groups.map(g => {
      const subset = rows.filter(d => d.groupKey === g.key && incomeIndex(d.ingresos_personales) >= 0);
      const counts = INCOME_ORDER.map((cat,i)=>({category:cat,label:INCOME_SHORT[i],index:i,color:INCOME_PALETTE[i],count:subset.filter(d=>d.ingresos_personales===cat).length}));
      const total=d3.sum(counts,d=>d.count); counts.forEach(d=>d.pct=total?d.count/total*100:0);
      return {group:g,counts,total};
    }).filter(d=>d.total>0);
    if(!data.length) return emptyChart('#incomeDistributionChart','No hay respuestas de ingresos con estos filtros.');
    const H=355;
    const chart=buildSvg('#incomeDistributionChart',H,{top:16,right:18,bottom:38,left:150});
    const {root,innerWidth,innerHeight}=chart;
    const x=d3.scaleLinear().domain([0,100]).range([0,innerWidth]);
    const y=d3.scaleBand().domain(data.map(d=>d.group.key)).range([0,innerHeight]).padding(.38);
    root.append('g').attr('class','axis').attr('transform',`translate(0,${innerHeight})`).call(d3.axisBottom(x).ticks(5).tickFormat(d=>`${d}%`));
    root.selectAll('.income-group-label').data(data).join('text').attr('class','chart-label').attr('x',-10).attr('y',d=>y(d.group.key)+y.bandwidth()/2+4).attr('text-anchor','end').attr('fill',d=>d.group.color).text(d=>d.group.label);
    const flat=data.flatMap(d=>{let offset=0;return d.counts.map(c=>{const out={...c,group:d.group,y:y(d.group.key),x0:offset,total:d.total};offset+=c.pct;return out;});});
    const bars=root.selectAll('.income-segment').data(flat.filter(d=>d.pct>0)).join('rect').attr('class','income-segment chart-bar').attr('x',d=>x(d.x0)).attr('y',d=>d.y+y.bandwidth()*.14).attr('width',d=>Math.max(0,x(d.pct)-x(0))).attr('height',y.bandwidth()*.72).attr('fill',d=>d.color).attr('tabindex',0).attr('aria-label',d=>`${d.group.label}: ${d.category}, ${fmtPct(d.pct)}`);
    attachTooltip(bars,d=>`<strong>${esc(d.group.label)}</strong><span>${esc(d.category)}</span><br>${fmtPct(d.pct)} · ${fmtN(d.count)} de ${fmtN(d.total)}`);
    bindGroupFilter(bars, d => d.group);
    const legend=document.createElement('div');legend.className='legend income-legend';
    INCOME_SHORT.forEach((label,i)=>{const item=document.createElement('span');item.className='legend-item';item.innerHTML=`<i class="legend-swatch" style="--swatch:${INCOME_PALETTE[i]}"></i>${esc(label)}`;legend.appendChild(item);});
    $('#incomeDistributionChart').insertAdjacentElement('afterend',legend);
  }

  function renderIncomeMetric(rows) {
    const metric=state.incomeMetric;
    const configs={noIncome:{label:'No tiene ingresos',key:'noIncome'},under1000:{label:'Menos de 1.000 €',key:'under1000'},over1500:{label:'1.500 € o más',key:'over1500'}};
    const groups=orderedGroups(rows);
    const data=groups.map(g=>({group:g,...metricStat(rows.filter(d=>d.groupKey===g.key),metric)})).filter(d=>d.count);
    if(!data.length) return emptyChart('#incomeMetricChart','No hay datos suficientes con esta selección.');
    const H=245;const chart=buildSvg('#incomeMetricChart',H,{top:12,right:45,bottom:34,left:145});const {root,innerWidth,innerHeight}=chart;
    const x=d3.scaleLinear().domain([0,100]).range([0,innerWidth]);const y=d3.scaleBand().domain(data.map(d=>d.group.key)).range([0,innerHeight]).padding(.42);
    root.append('g').attr('class','axis').attr('transform',`translate(0,${innerHeight})`).call(d3.axisBottom(x).ticks(5).tickFormat(d=>`${d}%`));
    root.selectAll('.group-label').data(data).join('text').attr('class','chart-label').attr('x',-10).attr('y',d=>y(d.group.key)+y.bandwidth()/2+4).attr('text-anchor','end').text(d=>d.group.label);
    root.selectAll('.metric-line').data(data).join('line').attr('x1',0).attr('x2',d=>x(d.value)).attr('y1',d=>y(d.group.key)+y.bandwidth()/2).attr('y2',d=>y(d.group.key)+y.bandwidth()/2).attr('stroke',d=>d.group.color).attr('stroke-width',2.2);
    const marks=root.selectAll('.metric-dot').data(data).join('circle').attr('class','metric-dot interactive-mark').attr('cx',d=>x(d.value)).attr('cy',d=>y(d.group.key)+y.bandwidth()/2).attr('r',6).attr('fill',d=>d.group.color).attr('tabindex',0);
    attachTooltip(marks,d=>`<strong>${esc(d.group.label)}</strong><span>${esc(configs[metric].label)}</span><br>${fmtPct(d.value)} · ${fmtN(d.selected)} de ${fmtN(d.count)}`);
    bindGroupFilter(marks, d => d.group);
    root.selectAll('.metric-value').data(data).join('text').attr('class','chart-value').attr('x',d=>x(d.value)+9).attr('y',d=>y(d.group.key)+y.bandwidth()/2+4).text(d=>fmtPct(d.value));
  }

  function shortEducation(value) {
    const index=EDUCATION_ORDER.indexOf(value);
    return index>=0?EDUCATION_SHORT[index]:value;
  }
  function renderEducationIncome(rows) {
    let education=EDUCATION_ORDER.filter(e=>rows.some(d=>d.nivel_estudios===e));
    if(state.education!=='all') education=education.filter(e=>e===state.education);
    const groups=orderedGroups(rows);
    if(!education.length||!groups.length) return emptyChart('#educationIncomeChart','No hay casos para el nivel de estudios seleccionado.');
    const cellData=[];
    education.forEach((edu,ri)=>groups.forEach((g,ci)=>{
      const subset=rows.filter(d=>d.nivel_estudios===edu&&d.groupKey===g.key&&incomeIndex(d.ingresos_personales)>=0);
      const ranks=subset.map(d=>incomeIndex(d.ingresos_personales));
      cellData.push({edu,short:shortEducation(edu),group:g,count:subset.length,median:ranks.length?d3.median(ranks):NaN,row:ri,col:ci});
    }));
    const H=Math.max(270,education.length*34+58);const chart=buildSvg('#educationIncomeChart',H,{top:8,right:10,bottom:36,left:145});const {root,innerWidth,innerHeight}=chart;
    const x=d3.scaleBand().domain(groups.map(g=>g.key)).range([0,innerWidth]).padding(.06);const y=d3.scaleBand().domain(education).range([0,innerHeight]).padding(.06);
    const color=d3.scaleLinear().domain([0,8]).range(['#e7e4dc','#34473c']);
    root.selectAll('.edu-label').data(education).join('text').attr('class','chart-small').attr('x',-8).attr('y',d=>y(d)+y.bandwidth()/2+3).attr('text-anchor','end').text(d=>shortEducation(d));
    root.selectAll('.edu-group-label').data(groups).join('text').attr('class','chart-small').attr('x',d=>x(d.key)+x.bandwidth()/2).attr('y',innerHeight+18).attr('text-anchor','middle').text(d=>d.sex==='Mujer'?(d.parent?'Madres':'Mujeres'):(d.parent?'Padres':'Hombres'));
    const cells=root.selectAll('.edu-cell').data(cellData).join('rect').attr('class','edu-cell interactive-mark').attr('x',d=>x(d.group.key)).attr('y',d=>y(d.edu)).attr('width',x.bandwidth()).attr('height',y.bandwidth()).attr('fill',d=>Number.isFinite(d.median)?color(d.median):'#efede7').attr('stroke','#fffefa').attr('stroke-width',1).attr('tabindex',0).attr('aria-label',d=>`${d.short}, ${d.group.label}: ${Number.isFinite(d.median)?INCOME_SHORT[Math.round(d.median)]:'sin datos'}`);
    attachTooltip(cells,d=>`<strong>${esc(d.short)}</strong><span>${esc(d.group.label)}</span><br>${Number.isFinite(d.median)?`Tramo mediano: ${esc(INCOME_SHORT[Math.round(d.median)])}`:'Sin mediana disponible'}<br>${fmtN(d.count)} respuestas`);
    root.selectAll('.edu-value').data(cellData.filter(d=>Number.isFinite(d.median)&&d.count>=5)).join('text').attr('class','chart-small').attr('x',d=>x(d.group.key)+x.bandwidth()/2).attr('y',d=>y(d.edu)+y.bandwidth()/2+3).attr('text-anchor','middle').attr('fill',d=>d.median>=5?'#fffefa':'#252a27').text(d=>INCOME_SHORT[Math.round(d.median)]);
  }

  function carePeople(rows) {
    return rows.filter(d=>d.convive_hijos_menores_14==='Si'&&d.cuidado_hijos_0_13);
  }
  function renderCareResources(rows) {
    const base=carePeople(rows);
    if(!base.length) return emptyChart('#careResourcesChart','Con los filtros actuales no quedan respuestas válidas de personas que convivan con menores de 14 años.');
    const view=state.careView;
    const sexes=['Mujer','Hombre'].filter(sex=>base.some(d=>d.sexo===sex));
    const labelSex={Mujer:'Madres',Hombre:'Padres'};
    if(view==='components') {
      const series=[];
      CARE_COMPONENTS.forEach(component=>sexes.forEach(sex=>{
        const subset=base.filter(d=>d.sexo===sex);
        const selected=subset.filter(d=>component.test(String(d.cuidado_hijos_0_13).toLowerCase())).length;
        series.push({component,sex,value:subset.length?selected/subset.length*100:0,count:selected,total:subset.length});
      }));
      const H=330;const chart=buildSvg('#careResourcesChart',H,{top:14,right:28,bottom:34,left:190});const {root,innerWidth,innerHeight}=chart;
      const x=d3.scaleLinear().domain([0,100]).range([0,innerWidth]);const y=d3.scaleBand().domain(CARE_COMPONENTS.map(d=>d.key)).range([0,innerHeight]).padding(.3);
      root.append('g').attr('class','axis').attr('transform',`translate(0,${innerHeight})`).call(d3.axisBottom(x).ticks(5).tickFormat(d=>`${d}%`));
      root.selectAll('.care-label').data(CARE_COMPONENTS).join('text').attr('class','chart-label').attr('x',-10).attr('y',d=>y(d.key)+y.bandwidth()/2+4).attr('text-anchor','end').text(d=>d.label);
      const marks=root.selectAll('.care-dot').data(series).join('circle').attr('class','care-dot interactive-mark').attr('cx',d=>x(d.value)).attr('cy',d=>y(d.component.key)+y.bandwidth()/2+(d.sex==='Mujer'?-5:5)).attr('r',5.5).attr('fill',d=>SEX_COLORS[d.sex]).attr('tabindex',0).attr('aria-label',d=>`${labelSex[d.sex]}: ${d.component.label} ${fmtPct(d.value)}`);
      attachTooltip(marks,d=>`<strong>${esc(labelSex[d.sex])}</strong><span>${esc(d.component.label)}</span><br>${fmtPct(d.value)} · ${fmtN(d.count)} de ${fmtN(d.total)}`);
      bindSexFilter(marks, d => d.sex, true);
      const legend=document.createElement('div');legend.className='legend';sexes.forEach(sex=>{const item=document.createElement('span');item.className='legend-item';item.innerHTML=`<i class="legend-swatch" style="--swatch:${SEX_COLORS[sex]}"></i>${labelSex[sex]}`;legend.appendChild(item);});$('#careResourcesChart').insertAdjacentElement('afterend',legend);
      $('#careChartNote').textContent='Cada respuesta puede incluir varios recursos. Por eso los porcentajes se calculan por separado y no tienen por qué sumar 100 %.';
    } else {
      const combos=Array.from(d3.rollup(base,v=>v.length,d=>d.cuidado_hijos_0_13),([label,count])=>({label,count})).sort((a,b)=>b.count-a.count).slice(0,9);
      const rowsToDraw=[];
      combos.forEach(c=>sexes.forEach(sex=>{
        const subset=base.filter(d=>d.sexo===sex);const n=subset.filter(d=>d.cuidado_hijos_0_13===c.label).length;
        rowsToDraw.push({label:c.label,sex,count:n,total:subset.length,value:subset.length?n/subset.length*100:0});
      }));
      const H=Math.max(300,combos.length*34+60);const chart=buildSvg('#careResourcesChart',H,{top:10,right:24,bottom:34,left:230});const {root,innerWidth,innerHeight}=chart;
      const y=d3.scaleBand().domain(combos.map(d=>d.label)).range([0,innerHeight]).padding(.3);const x=d3.scaleLinear().domain([0,100]).range([0,innerWidth]);
      root.append('g').attr('class','axis').attr('transform',`translate(0,${innerHeight})`).call(d3.axisBottom(x).ticks(5).tickFormat(d=>`${d}%`));
      root.selectAll('.combo-label').data(combos).join('text').attr('class','chart-small').attr('x',-9).attr('y',d=>y(d.label)+y.bandwidth()/2+3).attr('text-anchor','end').text(d=>d.label.length>39?`${d.label.slice(0,36)}…`:d.label);
      const dots=root.selectAll('.combo-dot').data(rowsToDraw).join('circle').attr('class','combo-dot interactive-mark').attr('cx',d=>x(d.value)).attr('cy',d=>y(d.label)+y.bandwidth()/2+(d.sex==='Mujer'?-5:5)).attr('r',5).attr('fill',d=>SEX_COLORS[d.sex]).attr('tabindex',0);
      attachTooltip(dots,d=>`<strong>${esc(d.sex==='Mujer'?'Madres':'Padres')}</strong><span>${esc(d.label)}</span><br>${fmtPct(d.value)} · ${fmtN(d.count)} de ${fmtN(d.total)}`);
      bindSexFilter(dots, d => d.sex, true);
      const legend=document.createElement('div');legend.className='legend';sexes.forEach(sex=>{const item=document.createElement('span');item.className='legend-item';item.innerHTML=`<i class="legend-swatch" style="--swatch:${SEX_COLORS[sex]}"></i>${labelSex[sex]}`;legend.appendChild(item);});$('#careResourcesChart').insertAdjacentElement('afterend',legend);
      $('#careChartNote').textContent='Se muestran las nueve combinaciones más frecuentes en la selección actual. Los porcentajes se calculan dentro de cada sexo.';
    }
  }

  function renderCareExpense(rows) {
    const base=rows.filter(d=>d.convive_hijos_menores_14==='Si'&&Number.isFinite(d.gasto_cuidado_hijos));
    const sexes=['Mujer','Hombre'].filter(sex=>base.some(d=>d.sexo===sex));
    if(!base.length) return emptyChart('#careExpenseChart','No hay respuestas de gasto válidas con estos filtros.');
    const stats=sexes.map(sex=>{
      const values=base.filter(d=>d.sexo===sex).map(d=>d.gasto_cuidado_hijos).sort(d3.ascending);
      const q1=d3.quantile(values,.25),med=d3.quantile(values,.5),q3=d3.quantile(values,.75);
      const iqr=q3-q1;const low=d3.min(values.filter(v=>v>=q1-1.5*iqr));const high=d3.max(values.filter(v=>v<=q3+1.5*iqr));
      return {sex,values,q1,med,q3,low,high,n:values.length};
    });
    const ceiling=Math.max(300,d3.quantile(base.map(d=>d.gasto_cuidado_hijos),.95));
    const H=275;const chart=buildSvg('#careExpenseChart',H,{top:12,right:20,bottom:42,left:52});const {root,innerWidth,innerHeight}=chart;
    const x=d3.scaleBand().domain(sexes).range([0,innerWidth]).padding(.45);const y=d3.scaleLinear().domain([0,ceiling]).nice().range([innerHeight,0]);
    root.append('g').attr('class','axis').attr('transform',`translate(0,${innerHeight})`).call(d3.axisBottom(x).tickFormat(s=>s==='Mujer'?'Madres':'Padres'));
    root.append('g').attr('class','axis').call(d3.axisLeft(y).ticks(5).tickFormat(d=>`${d} €`));
    root.selectAll('.grid-line').data(y.ticks(5)).join('line').attr('class','grid-line').attr('x1',0).attr('x2',innerWidth).attr('y1',d=>y(d)).attr('y2',d=>y(d));
    const g=root.selectAll('.box-group').data(stats).join('g').attr('transform',d=>`translate(${x(d.sex)+x.bandwidth()/2},0)`);
    g.append('line').attr('x1',0).attr('x2',0).attr('y1',d=>y(d.low)).attr('y2',d=>y(d.high)).attr('stroke',d=>SEX_COLORS[d.sex]).attr('stroke-width',1.8);
    g.append('line').attr('x1',-10).attr('x2',10).attr('y1',d=>y(d.low)).attr('y2',d=>y(d.low)).attr('stroke',d=>SEX_COLORS[d.sex]);
    g.append('line').attr('x1',-10).attr('x2',10).attr('y1',d=>y(d.high)).attr('y2',d=>y(d.high)).attr('stroke',d=>SEX_COLORS[d.sex]);
    g.append('rect').attr('x',-22).attr('width',44).attr('y',d=>y(d.q3)).attr('height',d=>Math.max(2,y(d.q1)-y(d.q3))).attr('fill',d=>SEX_LIGHT[d.sex]).attr('stroke',d=>SEX_COLORS[d.sex]);
    g.append('line').attr('x1',-22).attr('x2',22).attr('y1',d=>y(d.med)).attr('y2',d=>y(d.med)).attr('stroke','#252a27').attr('stroke-width',2.5);
    const medLabels=g.append('text').attr('class','chart-value').attr('y',d=>y(d.med)-8).attr('text-anchor','middle').text(d=>fmtEuro(d.med));
    attachTooltip(g, d=>`<strong>${d.sex==='Mujer'?'Madres':'Padres'}</strong><span>Gasto en cuidados</span><br>Mediana: ${fmtEuro(d.med)}<br>Rango intercuartílico: ${fmtEuro(d.q1)}–${fmtEuro(d.q3)}<br>n=${fmtN(d.n)}`);
    bindSexFilter(g, d => d.sex, true);
    root.append('text').attr('class','chart-small').attr('x',innerWidth).attr('y',innerHeight+34).attr('text-anchor','end').text(`Escala hasta ${fmtEuro(ceiling)} · percentil 95`);
  }

  function renderCareSatisfaction(rows) {
    const base=rows.filter(d=>d.convive_hijos_menores_14==='Si'&&Number.isFinite(d.satisfaccion_cuidado_hijos));
    const sexes=['Mujer','Hombre'].filter(sex=>base.some(d=>d.sexo===sex));
    if(!base.length) return emptyChart('#careSatisfactionChart','No hay respuestas de satisfacción válidas con estos filtros.');
    const data=[];
    sexes.forEach(sex=>{
      const subset=base.filter(d=>d.sexo===sex);const total=subset.length;
      d3.range(0,11).forEach(score=>data.push({sex,score,count:subset.filter(d=>d.satisfaccion_cuidado_hijos===score).length,total,value:subset.filter(d=>d.satisfaccion_cuidado_hijos===score).length/total*100}));
    });
    const H=275;const chart=buildSvg('#careSatisfactionChart',H,{top:12,right:20,bottom:38,left:45});const {root,innerWidth,innerHeight}=chart;
    const x=d3.scaleLinear().domain([0,10]).range([0,innerWidth]);const y=d3.scaleLinear().domain([0,d3.max(data,d=>d.value)*1.15||10]).nice().range([innerHeight,0]);
    root.append('g').attr('class','axis').attr('transform',`translate(0,${innerHeight})`).call(d3.axisBottom(x).ticks(11));root.append('g').attr('class','axis').call(d3.axisLeft(y).ticks(5).tickFormat(d=>`${d}%`));
    root.selectAll('.grid-line').data(y.ticks(5)).join('line').attr('class','grid-line').attr('x1',0).attr('x2',innerWidth).attr('y1',d=>y(d)).attr('y2',d=>y(d));
    sexes.forEach(sex=>{
      const series=data.filter(d=>d.sex===sex);const line=d3.line().x(d=>x(d.score)).y(d=>y(d.value)).curve(d3.curveMonotoneX);
      root.append('path').datum(series).attr('fill','none').attr('stroke',SEX_COLORS[sex]).attr('stroke-width',2.2).attr('d',line);
    });
    const marks=root.selectAll('.satisfaction-point').data(data).join('circle').attr('class','satisfaction-point interactive-mark').attr('cx',d=>x(d.score)).attr('cy',d=>y(d.value)).attr('r',3.6).attr('fill',d=>SEX_COLORS[d.sex]).attr('tabindex',0);
    attachTooltip(marks,d=>`<strong>${d.sex==='Mujer'?'Madres':'Padres'}</strong><span>Valoración: ${d.score}/10</span><br>${fmtPct(d.value)} · ${fmtN(d.count)} de ${fmtN(d.total)}`);
    bindSexFilter(marks, d => d.sex, true);
    const legend=document.createElement('div');legend.className='legend';sexes.forEach(sex=>{const item=document.createElement('span');item.className='legend-item';item.innerHTML=`<i class="legend-swatch" style="--swatch:${SEX_COLORS[sex]}"></i>${sex==='Mujer'?'Madres':'Padres'}`;legend.appendChild(item);});$('#careSatisfactionChart').insertAdjacentElement('afterend',legend);
  }

  function renderFirstChildStatus(rows) {
    const parents=rows.filter(d=>d.parent&&d.situacion_laboral_primer_hijo);
    const sexes=['Mujer','Hombre'].filter(sex=>parents.some(d=>d.sexo===sex));
    if(!parents.length) return emptyChart('#firstChildStatusChart','Para ver este gráfico, selecciona personas con hijos.');
    const categories=['Trabajador/a','Parado/a','Inactivo/a','No se sabe cual era su situación'];
    const labels=['Trabajaba','En paro','Inactiva/o','No consta'];
    const palette=['#24745a','#d97732','#9a9d91','#c9c6bc'];
    const data=sexes.map(sex=>{
      const subset=parents.filter(d=>d.sexo===sex);const cells=categories.map((c,i)=>({category:c,label:labels[i],color:palette[i],count:subset.filter(d=>d.situacion_laboral_primer_hijo===c).length}));
      const n=d3.sum(cells,d=>d.count);cells.forEach(d=>d.pct=n?d.count/n*100:0);return {sex,n,cells};
    });
    const H=245;const chart=buildSvg('#firstChildStatusChart',H,{top:13,right:15,bottom:38,left:75});const {root,innerWidth,innerHeight}=chart;
    const x=d3.scaleLinear().domain([0,100]).range([0,innerWidth]);const y=d3.scaleBand().domain(sexes).range([0,innerHeight]).padding(.42);
    root.append('g').attr('class','axis').attr('transform',`translate(0,${innerHeight})`).call(d3.axisBottom(x).ticks(5).tickFormat(d=>`${d}%`));root.selectAll('.sex-label').data(data).join('text').attr('class','chart-label').attr('x',-10).attr('y',d=>y(d.sex)+y.bandwidth()/2+4).attr('text-anchor','end').text(d=>d.sex==='Mujer'?'Madres':'Padres');
    const flat=data.flatMap(d=>{let o=0;return d.cells.map(c=>{const out={...c,sex:d.sex,y:y(d.sex),x0:o,total:d.n};o+=c.pct;return out;});});
    const bars=root.selectAll('.first-status-seg').data(flat.filter(d=>d.pct>0)).join('rect').attr('class','first-status-seg chart-bar').attr('x',d=>x(d.x0)).attr('y',d=>d.y+y.bandwidth()*.12).attr('width',d=>x(d.pct)-x(0)).attr('height',y.bandwidth()*.76).attr('fill',d=>d.color).attr('tabindex',0);
    attachTooltip(bars,d=>`<strong>${d.sex==='Mujer'?'Madres':'Padres'}</strong><span>${esc(d.category)}</span><br>${fmtPct(d.pct)} · ${fmtN(d.count)} de ${fmtN(d.total)}`);
    bindSexFilter(bars, d => d.sex, true);
    const legend=document.createElement('div');legend.className='legend';labels.forEach((label,i)=>{const item=document.createElement('span');item.className='legend-item';item.innerHTML=`<i class="legend-swatch" style="--swatch:${palette[i]}"></i>${label}`;legend.appendChild(item);});$('#firstChildStatusChart').insertAdjacentElement('afterend',legend);
  }

  function renderFirstChildAge(rows) {
    const parents=rows.filter(d=>d.parent&&Number.isFinite(d.edad_primer_hijo));
    const sexes=['Mujer','Hombre'].filter(sex=>parents.some(d=>d.sexo===sex));
    if(!parents.length) return emptyChart('#firstChildAgeChart','Para ver este gráfico, selecciona personas con hijos.');
    const bins=d3.range(10,56,5).map(start=>({start,end:start+5,label:`${start}–${start+4}`}));
    const data=[];
    sexes.forEach(sex=>{
      const subset=parents.filter(d=>d.sexo===sex);const n=subset.length;
      bins.forEach(b=>{const count=subset.filter(d=>d.edad_primer_hijo>=b.start&&d.edad_primer_hijo<b.end).length;data.push({sex,bin:b,count,total:n,pct:n?count/n*100:0});});
    });
    const H=275;const chart=buildSvg('#firstChildAgeChart',H,{top:12,right:16,bottom:38,left:45});const {root,innerWidth,innerHeight}=chart;
    const x=d3.scaleBand().domain(bins.map(b=>b.label)).range([0,innerWidth]).padding(.16);const max=d3.max(data,d=>d.pct)||10;const y=d3.scaleLinear().domain([0,max*1.12]).nice().range([innerHeight,0]);
    root.append('g').attr('class','axis').attr('transform',`translate(0,${innerHeight})`).call(d3.axisBottom(x).tickValues(bins.filter((d,i)=>i%2===0).map(d=>d.label)));root.append('g').attr('class','axis').call(d3.axisLeft(y).ticks(5).tickFormat(d=>`${d}%`));
    root.selectAll('.grid-line').data(y.ticks(5)).join('line').attr('class','grid-line').attr('x1',0).attr('x2',innerWidth).attr('y1',d=>y(d)).attr('y2',d=>y(d));
    const grouped=root.selectAll('.hist-group').data(data).join('rect').attr('class','hist-group chart-bar').attr('x',d=>x(d.bin.label)+(d.sex==='Mujer'?0:x.bandwidth()/2)).attr('y',d=>y(d.pct)).attr('width',x.bandwidth()/2-1).attr('height',d=>innerHeight-y(d.pct)).attr('fill',d=>SEX_COLORS[d.sex]).attr('opacity',.86).attr('tabindex',0);
    attachTooltip(grouped,d=>`<strong>${d.sex==='Mujer'?'Madres':'Padres'}</strong><span>${d.bin.label} años</span><br>${fmtPct(d.pct)} · ${fmtN(d.count)} de ${fmtN(d.total)}`);
    bindSexFilter(grouped, d => d.sex, true);
    const legend=document.createElement('div');legend.className='legend';sexes.forEach(sex=>{const item=document.createElement('span');item.className='legend-item';item.innerHTML=`<i class="legend-swatch" style="--swatch:${SEX_COLORS[sex]}"></i>${sex==='Mujer'?'Madres':'Padres'}`;legend.appendChild(item);});$('#firstChildAgeChart').insertAdjacentElement('afterend',legend);
  }

  function quantileSummary(values) {
    const sorted=values.filter(Number.isFinite).sort(d3.ascending);
    return sorted.length?{q1:d3.quantile(sorted,.25),median:d3.quantile(sorted,.5),q3:d3.quantile(sorted,.75),n:sorted.length}:null;
  }
  function renderCareerTimeline(rows) {
    const milestones=[
      {key:'edad_primer_trabajo',label:'Primer trabajo',get:d=>d.edad_primer_trabajo,filter:d=>Number.isFinite(d.edad_primer_trabajo)},
      {key:'edad_estabilidad_laboral_num',label:'Estabilidad laboral',get:d=>d.edad_estabilidad_laboral_num,filter:d=>Number.isFinite(d.edad_estabilidad_laboral_num)},
      {key:'edad_primer_hijo',label:'Primer hijo',get:d=>d.edad_primer_hijo,filter:d=>d.parent&&Number.isFinite(d.edad_primer_hijo)}
    ];
    const sexes=['Mujer','Hombre'].filter(sex=>rows.some(d=>d.sexo===sex));const data=[];
    milestones.forEach(m=>sexes.forEach(sex=>{
      const vals=rows.filter(d=>d.sexo===sex&&m.filter(d)).map(m.get);const stat=quantileSummary(vals);if(stat)data.push({milestone:m,sex,...stat});
    }));
    if(!data.length) return emptyChart('#careerTimelineChart','No hay edades válidas con estos filtros.');
    const H=270;const chart=buildSvg('#careerTimelineChart',H,{top:12,right:35,bottom:38,left:140});const {root,innerWidth,innerHeight}=chart;
    const x=d3.scaleLinear().domain([10,55]).range([0,innerWidth]);const y=d3.scaleBand().domain(milestones.map(d=>d.key)).range([0,innerHeight]).padding(.5);
    root.append('g').attr('class','axis').attr('transform',`translate(0,${innerHeight})`).call(d3.axisBottom(x).ticks(8).tickFormat(d=>`${d} años`));
    root.selectAll('.milestone-label').data(milestones).join('text').attr('class','chart-label').attr('x',-10).attr('y',d=>y(d.key)+y.bandwidth()/2+4).attr('text-anchor','end').text(d=>d.label);
    root.selectAll('.time-range').data(data).join('line').attr('x1',d=>x(d.q1)).attr('x2',d=>x(d.q3)).attr('y1',d=>y(d.milestone.key)+y.bandwidth()/2+(d.sex==='Mujer'?-5:5)).attr('y2',d=>y(d.milestone.key)+y.bandwidth()/2+(d.sex==='Mujer'?-5:5)).attr('stroke',d=>SEX_COLORS[d.sex]).attr('stroke-width',5).attr('stroke-linecap','round');
    const dots=root.selectAll('.time-median').data(data).join('circle').attr('class','time-median interactive-mark').attr('cx',d=>x(d.median)).attr('cy',d=>y(d.milestone.key)+y.bandwidth()/2+(d.sex==='Mujer'?-5:5)).attr('r',5.5).attr('fill',d=>SEX_COLORS[d.sex]).attr('tabindex',0);
    attachTooltip(dots,d=>`<strong>${esc(d.milestone.label)}</strong><span>${d.sex==='Mujer'?'Mujeres':'Hombres'}</span><br>Mediana: ${d.median.toFixed(1)} años<br>Rango intercuartílico: ${d.q1.toFixed(1)}–${d.q3.toFixed(1)} años<br>n=${fmtN(d.n)}`);
    bindSexFilter(dots, d => d.sex, null);
    const legend=document.createElement('div');legend.className='legend';sexes.forEach(sex=>{const item=document.createElement('span');item.className='legend-item';item.innerHTML=`<i class="legend-swatch" style="--swatch:${SEX_COLORS[sex]}"></i>${sex==='Mujer'?'Mujeres':'Hombres'}`;legend.appendChild(item);});$('#careerTimelineChart').insertAdjacentElement('afterend',legend);
  }

  function familyMetricStat(rows, metric) { return metricStat(rows,metric); }
  function renderChildrenNumber(rows) {
    const base=rows.filter(d=>d.numero_hijos>0);
    const buckets=[{key:'1',label:'1 hijo/a',test:d=>d.numero_hijos===1},{key:'2',label:'2 hijos/as',test:d=>d.numero_hijos===2},{key:'3+',label:'3 o más',test:d=>d.numero_hijos>=3}];
    const sexes=['Mujer','Hombre'].filter(sex=>base.some(d=>d.sexo===sex));const data=[];
    buckets.forEach(b=>sexes.forEach(sex=>{
      const subset=base.filter(d=>d.sexo===sex&&b.test(d));const stat=familyMetricStat(subset,state.familyMetric);if(stat.count)data.push({bucket:b,sex,...stat});
    }));
    if(!data.length) return emptyChart('#childrenNumberChart','No hay casos con el número de hijos seleccionado.');
    const H=265;const chart=buildSvg('#childrenNumberChart',H,{top:12,right:18,bottom:40,left:45});const {root,innerWidth,innerHeight}=chart;
    const x=d3.scaleBand().domain(buckets.map(d=>d.key)).range([0,innerWidth]).padding(.24);const y=d3.scaleLinear().domain([0,100]).range([innerHeight,0]);
    root.append('g').attr('class','axis').attr('transform',`translate(0,${innerHeight})`).call(d3.axisBottom(x).tickFormat(k=>buckets.find(b=>b.key===k).label));root.append('g').attr('class','axis').call(d3.axisLeft(y).ticks(5).tickFormat(d=>`${d}%`));
    root.selectAll('.grid-line').data([0,25,50,75,100]).join('line').attr('class','grid-line').attr('x1',0).attr('x2',innerWidth).attr('y1',d=>y(d)).attr('y2',d=>y(d));
    const barW=x.bandwidth()/2-2;
    const bars=root.selectAll('.children-bar').data(data).join('rect').attr('class','children-bar chart-bar').attr('x',d=>x(d.bucket.key)+(d.sex==='Mujer'?0:barW+4)).attr('y',d=>y(d.value)).attr('width',barW).attr('height',d=>innerHeight-y(d.value)).attr('fill',d=>SEX_COLORS[d.sex]).attr('tabindex',0);
    attachTooltip(bars,d=>`<strong>${d.sex==='Mujer'?'Mujeres':'Hombres'} · ${d.bucket.label}</strong><span>${metricLabel(state.familyMetric)}</span><br>${fmtPct(d.value)} · ${fmtN(d.selected)} de ${fmtN(d.count)}`);
    bindSexFilter(bars, d => d.sex, true);
    const legend=document.createElement('div');legend.className='legend';sexes.forEach(sex=>{const item=document.createElement('span');item.className='legend-item';item.innerHTML=`<i class="legend-swatch" style="--swatch:${SEX_COLORS[sex]}"></i>${sex==='Mujer'?'Mujeres':'Hombres'}`;legend.appendChild(item);});$('#childrenNumberChart').insertAdjacentElement('afterend',legend);
  }
  function metricLabel(metric) { return ({employment:'Tasa de empleo',partTime:'Jornada parcial',noIncome:'Sin ingresos personales'}[metric]||metric); }

  function renderChildAgeHeatmap(rows) {
    const ages=[
      {key:'0–3 años',field:'hijos_convivientes_0_3'},
      {key:'4–9 años',field:'hijos_convivientes_4_9'},
      {key:'10–13 años',field:'hijos_convivientes_10_13'}
    ];
    const sexes=['Mujer','Hombre'].filter(sex=>rows.some(d=>d.sexo===sex));const data=[];
    sexes.forEach(sex=>ages.forEach(age=>{
      const subset=rows.filter(d=>d.sexo===sex&&d[age.field]>0);const stat=metricStat(subset,state.childAgeMetric);data.push({sex,age,...stat});
    }));
    if(!data.some(d=>d.count)) return emptyChart('#childAgeHeatmap','No hay personas que convivan con hijos de estas edades en la selección.');
    const H=250;const chart=buildSvg('#childAgeHeatmap',H,{top:12,right:10,bottom:42,left:85});const {root,innerWidth,innerHeight}=chart;
    const x=d3.scaleBand().domain(ages.map(d=>d.key)).range([0,innerWidth]).padding(.06);const y=d3.scaleBand().domain(sexes).range([0,innerHeight]).padding(.08);
    const color=d3.scaleLinear().domain([0,100]).range(['#e8e4da','#34483d']);
    root.selectAll('.heat-row-label').data(sexes).join('text').attr('class','chart-label').attr('x',-9).attr('y',d=>y(d)+y.bandwidth()/2+4).attr('text-anchor','end').text(d=>d==='Mujer'?'Mujeres':'Hombres');
    root.selectAll('.heat-col-label').data(ages).join('text').attr('class','chart-small').attr('x',d=>x(d.key)+x.bandwidth()/2).attr('y',innerHeight+17).attr('text-anchor','middle').text(d=>d.key);
    const cells=root.selectAll('.child-age-cell').data(data).join('rect').attr('class','child-age-cell interactive-mark').attr('x',d=>x(d.age.key)).attr('y',d=>y(d.sex)).attr('width',x.bandwidth()).attr('height',y.bandwidth()).attr('fill',d=>Number.isFinite(d.value)?color(d.value):'#efede7').attr('stroke','#fffefa').attr('stroke-width',2).attr('tabindex',0).attr('aria-label',d=>`${d.sex}, ${d.age.key}: ${Number.isFinite(d.value)?fmtPct(d.value):'sin datos'}`);
    attachTooltip(cells,d=>`<strong>${d.sex==='Mujer'?'Mujeres':'Hombres'} · ${d.age.key}</strong><span>${metricLabel(state.childAgeMetric)}</span><br>${Number.isFinite(d.value)?fmtPct(d.value):'Sin datos'} · ${fmtN(d.selected)} de ${fmtN(d.count)}`);
    bindSexFilter(cells, d => d.sex, true);
    root.selectAll('.heat-value').data(data).join('text').attr('class','chart-value').attr('x',d=>x(d.age.key)+x.bandwidth()/2).attr('y',d=>y(d.sex)+y.bandwidth()/2+4).attr('text-anchor','middle').attr('fill',d=>d.value>56?'#fffefa':'#252a27').text(d=>Number.isFinite(d.value)?fmtPct(d.value):'—');
  }

  function renderAll() {
    const rows=getFilteredData();
    renderFilterCount(rows);
    renderGroupCards(rows);
    renderOverview(rows);
    renderEmployment(rows);
    renderWorkComposition(rows);
    renderIncomeDistribution(rows);
    renderIncomeMetric(rows);
    renderEducationIncome(rows);
    renderCareResources(rows);
    renderCareExpense(rows);
    renderCareSatisfaction(rows);
    renderFirstChildStatus(rows);
    renderFirstChildAge(rows);
    renderCareerTimeline(rows);
    renderChildrenNumber(rows);
    renderChildAgeHeatmap(rows);
  }

  function populateEducationFilter() {
    const select=$('#educationFilter');
    EDUCATION_ORDER.forEach(value=>{
      const option=document.createElement('option');option.value=value;option.textContent=shortEducation(value);select.appendChild(option);
    });
  }

  function connectControls() {
    const bindings=[
      ['#sexFilter','sex'],['#parentFilter','parent'],['#ageFilter','age'],['#childrenFilter','children'],
      ['#workCompositionMetric','workCompositionMetric'],
      ['#incomeMetric','incomeMetric'],['#educationFilter','education'],['#careView','careView'],
      ['#familyMetric','familyMetric'],['#childAgeMetric','childAgeMetric']
    ];
    bindings.forEach(([selector,key])=>{
      $(selector).addEventListener('change',event=>{state[key]=event.target.value;renderAll();});
    });
    $('#resetFilters').addEventListener('click',()=>{
      state.sex='all';state.parent='all';state.age='all';state.children='all';
      $('#sexFilter').value='all';$('#parentFilter').value='all';$('#ageFilter').value='all';$('#childrenFilter').value='all';renderAll();
    });
    window.addEventListener('resize',()=>{
      window.clearTimeout(window.__vizResizeTimer);
      window.__vizResizeTimer=window.setTimeout(renderAll,180);
    });
  }

  async function init() {
    tooltip=$('#tooltip');
    try {
      if (!window.d3) throw new Error('D3.js no está disponible. Comprueba la conexión a internet o la carga de jsdelivr.');
      rawData=(await d3.csv(DATA_URL)).map(parseRow);
      populateEducationFilter();
      connectControls();
      renderAll();
    } catch (error) {
      console.error('No se ha podido cargar el CSV:',error);
      const main=document.querySelector('main');
      const alert=document.createElement('div');alert.className='load-error';
      alert.textContent = 'No se ha podido iniciar la visualización: ' + (error.message || error) + '. Comprueba que ' + DATA_URL + ' responde con estado 200.';
      main.prepend(alert);
    }
  }

  document.addEventListener('DOMContentLoaded',init);
})();
