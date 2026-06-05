/* =================================================================
   GESTIÓN INMOBILIARIA · app.js  (MODELO RELACIONAL)
   4 entidades vinculadas por ID: PROPIETARIOS, PROPIEDADES,
   INQUILINOS, CONTRATOS. Vanilla JS + localStorage.

   Índice:
     0. Config + plantillas (contrato / factura)
     1. Estado relacional + persistencia + migración
     2. Utilidades fecha / formato / número a letras
     3. Cálculos (mora, IPC, comisión, honorarios)
     4. Entidades: getters, alta/dedup, IDs, estados
     5. vistaContrato (resuelve datos por los vínculos)
     6. Render (entidades, alertas, contratos, balance, ingresos)
     7. Generador de contratos (alquiler / préstamo / renovación)
     8. Acciones (pago, IPC, factura, historial, editar, eliminar)
     9. Ingresos manuales
    10. Importar / Exportar (con normalización)
    11. Modal / toast / impresión
    12. Init + autotests
   ================================================================= */

/* ============ 0. CONFIG + PLANTILLAS ============ */
const INMOBILIARIA = {
  nombre: 'Inmobiliaria Demo',
  direccion: 'SAN LORENZO (E) Nº 182',
  telefono: 'Tel. 154016540',
  cuit: 'CUIT: 30-00000000-0'
};
const CONFIG = { ciudad: 'Concordia', provincia: 'Entre Ríos', domicilio_pago: 'San Lorenzo (E) Nº 182, Concordia, Entre Ríos' };

/* --- MODELO DE CONTRATO (base "Schiebert" / CCyC) --- */
const PLANTILLA_CONTRATO = `
<style>
  #contrato { font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.5; color: #000;
    max-width: 800px; margin: 0 auto; padding: 40px; text-align: justify; }
  #contrato h1 { text-align: center; font-size: 14pt; margin-bottom: 24px; }
  #contrato .clausula { margin-bottom: 14px; }
  #contrato .firmas { margin-top: 60px; display: flex; justify-content: space-between; text-align: center; font-size: 10pt; }
  #contrato .firma { width: 23%; border-top: 1px solid #000; padding-top: 4px; }
</style>
<div id="contrato">
  <h1>CONTRATO DE LOCACIÓN DE VIVIENDA</h1>
  <p class="clausula">En la ciudad de <strong>{{ciudad}}</strong>, Provincia de <strong>{{provincia}}</strong>,
  a los {{fecha_firma_letras}}, entre el Señor/a <strong>{{locador}}</strong>, D.N.I. Nº {{dni_locador}}
  (CUIL: {{cuil_locador}}), con domicilio real en {{domicilio_locador}}, por una parte y como <strong>"EL LOCADOR"</strong>,
  y el Señor/a <strong>{{inquilino}}</strong>, D.N.I. Nº {{dni_inquilino}} (CUIL: {{cuil_inquilino}}),
  fecha de nacimiento {{nacimiento_inquilino}}, con domicilio legal en el inmueble objeto de este instrumento,
  por la otra parte y como <strong>"EL LOCATARIO"</strong>, todos mayores de edad y hábiles para contratar,
  convienen en celebrar el presente Contrato de Locación, que se regirá por las siguientes cláusulas y condiciones:</p>
  <p class="clausula"><strong>PRIMERA: OBJETO.</strong> EL LOCADOR da en locación al LOCATARIO, y éste acepta,
  el inmueble ubicado en {{propiedad}}. CLÁUSULA ESPECIAL (Comodidades e Inventario): {{comodidades}}.
  Se entrega en perfecto estado de conservación y uso, dotado de instalación de agua, electricidad y sanitaria,
  los cuales deberán restituirse en el mismo estado a la finalización de la locación, corriendo el mantenimiento,
  limpieza y reparación por exclusiva cuenta del LOCATARIO.</p>
  <p class="clausula"><strong>SEGUNDA: DESTINO.</strong> El LOCATARIO destinará el inmueble exclusivamente para
  vivienda propia y de su grupo familiar, no pudiendo darle otro destino (art. 1194 CCyC).</p>
  <p class="clausula"><strong>TERCERA: PLAZO.</strong> El plazo de la locación se estipula en {{duracion_texto}}
  ({{duracion_meses}} meses) a partir del <strong>{{fecha_inicio}}</strong>, venciendo indefectiblemente el día
  <strong>{{fecha_fin}}</strong>, de pleno derecho y sin necesidad de requerimiento alguno.</p>
  <p class="clausula"><strong>CUARTA: PRECIO.</strong> El precio de la locación se pacta en la suma de
  pesos <strong>{{monto_letras}} (\${{monto_alquiler}})</strong> mensuales para el primer período.
  El precio se actualizará de manera <strong>{{clausula_ajuste}}</strong>, conforme la fórmula del índice de precios
  al consumidor (IPC) publicado por el Banco Central de la República Argentina (art. 1198 CCyC).</p>
  <p class="clausula"><strong>QUINTA: FORMA DE PAGO.</strong> Los alquileres se abonan por mes adelantado,
  del día {{dia_pago_desde}} al {{dia_pago_hasta}} de cada mes, en {{domicilio_pago}}. La mora se produce en forma
  automática. Producida la mora, los alquileres se abonan con un interés moratorio del UNO POR CIENTO (1%) diario,
  computado desde el día primero del mes correspondiente al alquiler adeudado.</p>
  <p class="clausula"><strong>SEXTA: SERVICIOS.</strong> El LOCATARIO toma a su cargo los servicios (luz, gas, agua)
  e impuestos y tasas que graven la unidad.</p>
  <p class="clausula"><strong>SÉPTIMA: DEPÓSITO.</strong> El LOCATARIO entrega en concepto de depósito de garantía
  la suma de <strong>{{deposito}}</strong>, que será reintegrada al finalizar la locación si no existieren deudas ni daños.</p>
  <p class="clausula"><strong>OCTAVA: GARANTÍA.</strong> Garantizan el cumplimiento, como fiadores solidarios y
  principales pagadores (arts. 1584 y ss. CCyC): {{garantes_detalle}}.</p>
  <p class="clausula"><strong>NOVENA: COMPETENCIA.</strong> Domicilios electrónicos: LOCADOR {{email_locador}} –
  LOCATARIO {{email_inquilino}}. Se firman tres (3) ejemplares en {{ciudad}}, {{provincia}}, el {{fecha_firma_letras}}.</p>
  <div class="firmas">
    <div class="firma">{{locador}}<br>DNI {{dni_locador}}<br>LOCADOR</div>
    <div class="firma">{{inquilino}}<br>DNI {{dni_inquilino}}<br>LOCATARIO</div>
    <div class="firma">{{garante_1}}<br>DNI {{dni_garante_1}}<br>CUIL {{cuil_garante_1}}<br>{{tel_garante_1}}<br>FIADOR</div>
    <div class="firma">{{garante_2}}<br>DNI {{dni_garante_2}}<br>CUIL {{cuil_garante_2}}<br>{{tel_garante_2}}<br>FIADOR</div>
  </div>
</div>`;

/* --- RECIBO / FACTURA (base "Asesoramientos Comerciales") --- */
const PLANTILLA_FACTURA = `
<style>
  #factura { font-family: 'Courier New', monospace; font-size: 12pt; color: #000;
    max-width: 700px; margin: 0 auto; padding: 32px; border: 1px solid #000; }
  #factura .head { text-align: center; font-weight: bold; margin-bottom: 4px; }
  #factura .sub { text-align: center; font-size: 10pt; margin-bottom: 20px; }
  #factura .row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px dotted #999; }
  #factura .nro { text-align: right; font-size: 10pt; margin-bottom: 8px; }
  #factura .total { font-weight: bold; font-size: 13pt; border-top: 2px solid #000; margin-top: 8px; padding-top: 10px; }
  #factura .meta { margin: 16px 0; font-size: 11pt; }
  #factura .firma { margin-top: 48px; }
</style>
<div id="factura">
  <div class="head">{{inmobiliaria_nombre}}</div>
  <div class="sub">{{inmobiliaria_direccion}} — {{inmobiliaria_telefono}}</div>
  <div class="nro">Recibo Nº {{numero_factura}} &nbsp;&nbsp; FECHA: {{fecha_emision}}</div>
  <div class="row"><span>Sr./a: <strong>{{inquilino}}</strong></span></div>
  {{lineas}}
  <div class="meta">
    Propiedad en calle <strong>{{propiedad}}</strong><br>
    Por cuenta y orden del Sr.: <strong>{{locador}}</strong>
  </div>
  <div class="row total"><span>TOTAL</span><span>$ {{total}}</span></div>
  <div class="firma">FIRMA …………………………………………………………</div>
</div>`;

/* --- DOCUMENTO DE RESCISIÓN POR CAUSA --- */
/* PEGAR ACÁ TEXTO LEGAL DE RESCISIÓN POR CAUSA (este es un modelo provisorio) */
const PLANTILLA_RESCISION_CAUSA = `
<style>
  #rescision { font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.6; color: #000;
    max-width: 800px; margin: 0 auto; padding: 40px; text-align: justify; }
  #rescision h1 { text-align: center; font-size: 14pt; margin-bottom: 20px; }
  #rescision table { width: 100%; border-collapse: collapse; margin: 16px 0; }
  #rescision td, #rescision th { border: 1px solid #000; padding: 8px; }
  #rescision .firmas { margin-top: 60px; display: flex; justify-content: space-around; text-align: center; font-size: 10pt; }
  #rescision .firma { width: 40%; border-top: 1px solid #000; padding-top: 4px; }
</style>
<div id="rescision">
  <h1>RESCISIÓN DE CONTRATO DE LOCACIÓN POR CAUSA</h1>
  <p style="text-align:center;"><em>(MODELO PROVISORIO — PEGAR ACÁ TEXTO LEGAL DE RESCISIÓN POR CAUSA)</em></p>
  <p>En la ciudad de {{ciudad}}, a la fecha {{fecha_rescision}}, EL LOCADOR <strong>{{locador}}</strong>,
  en relación al contrato de locación del inmueble sito en <strong>{{propiedad}}</strong>, celebrado con
  EL LOCATARIO <strong>{{inquilino}}</strong>, comunica la <strong>RESCISIÓN POR CAUSA</strong> del mismo,
  fundada en el siguiente motivo: <strong>{{motivo}}</strong>.</p>
  <p>Conforme lo previsto en el Código Civil y Comercial (arts. 1086, 1219 y concordantes), la presente
  rescisión opera por incumplimiento de EL LOCATARIO. Los daños y perjuicios derivados de la causal invocada
  se determinarán y reclamarán por la vía judicial que corresponda. Se deja constancia del saldo de alquileres
  e intereses pendientes a la fecha:</p>
  <table>
    <tr><th style="text-align:left;">Concepto</th><th style="text-align:right;">Importe</th></tr>
    <tr><td>Deuda de alquiler pendiente</td><td style="text-align:right;">{{deuda_alquiler}}</td></tr>
    <tr><td>Intereses moratorios pendientes</td><td style="text-align:right;">{{intereses_pendientes}}</td></tr>
    <tr><td style="font-weight:bold;">TOTAL ADEUDADO</td><td style="text-align:right; font-weight:bold;">{{total_adeudado}}</td></tr>
  </table>
  <p>EL LOCATARIO deberá restituir el inmueble en forma inmediata. La presente no implica renuncia a las
  acciones legales por daños y perjuicios.</p>
  <div class="firmas">
    <div class="firma">{{locador}}<br>LOCADOR</div>
    <div class="firma">{{inquilino}}<br>LOCATARIO (notificado)</div>
  </div>
</div>`;

/* --- DOCUMENTO DE RESCISIÓN VOLUNTARIA (Art. 1221 CCyC) --- */
/* PEGAR ACÁ TEXTO LEGAL DE RESCISIÓN VOLUNTARIA (este es un modelo provisorio) */
const PLANTILLA_RESCISION_VOLUNTARIA = `
<style>
  #rescision { font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.6; color: #000;
    max-width: 800px; margin: 0 auto; padding: 40px; text-align: justify; }
  #rescision h1 { text-align: center; font-size: 14pt; margin-bottom: 20px; }
  #rescision table { width: 100%; border-collapse: collapse; margin: 16px 0; }
  #rescision td, #rescision th { border: 1px solid #000; padding: 8px; }
  #rescision .firmas { margin-top: 60px; display: flex; justify-content: space-around; text-align: center; font-size: 10pt; }
  #rescision .firma { width: 40%; border-top: 1px solid #000; padding-top: 4px; }
</style>
<div id="rescision">
  <h1>RESCISIÓN DE CONTRATO POR VOLUNTAD DEL LOCATARIO</h1>
  <p style="text-align:center;"><em>(MODELO PROVISORIO — PEGAR ACÁ TEXTO LEGAL DE RESCISIÓN VOLUNTARIA)</em></p>
  <p>En la ciudad de {{ciudad}}, EL LOCATARIO <strong>{{inquilino}}</strong> notifica con fecha
  <strong>{{fecha_notificacion}}</strong> a EL LOCADOR <strong>{{locador}}</strong> su voluntad de rescindir,
  sin expresión de causa, el contrato de locación del inmueble sito en <strong>{{propiedad}}</strong>,
  haciendo efectiva la desocupación el día <strong>{{fecha_efectiva}}</strong>, conforme el art. 1221 del
  Código Civil y Comercial y la cláusula resolutoria del contrato.</p>
  <p>Habiéndose computado los meses restantes como enteros e indivisibles, corresponde abonar la indemnización
  y el saldo pendiente según el siguiente detalle:</p>
  <table>
    <tr><th style="text-align:left;">Concepto</th><th style="text-align:right;">Importe</th></tr>
    <tr><td>Meses restantes computables</td><td style="text-align:right;">{{meses_restantes}} meses</td></tr>
    <tr><td>Canon futuro ({{meses_restantes}} × alquiler vigente)</td><td style="text-align:right;">{{canon_futuro}}</td></tr>
    <tr><td>Penalidad ({{porcentaje_penalidad}}% del canon futuro)</td><td style="text-align:right;">{{penalidad}}</td></tr>
    <tr><td>Deuda de alquiler e intereses pendientes</td><td style="text-align:right;">{{deuda_pendiente}}</td></tr>
    <tr><td style="font-weight:bold;">TOTAL A ABONAR</td><td style="text-align:right; font-weight:bold;">{{total_a_abonar}}</td></tr>
  </table>
  <div class="firmas">
    <div class="firma">{{locador}}<br>LOCADOR</div>
    <div class="firma">{{inquilino}}<br>LOCATARIO</div>
  </div>
</div>`;

/* ============ 1. ESTADO RELACIONAL + PERSISTENCIA ============ */
const LS_KEY = 'inmobiliaria_rel_v1';
const DB = {
  propietarios: [],   // {id, nombre_completo, dni_cuit, telefono, email}
  propiedades: [],    // {id, id_propietario, direccion, tipo, comodidades, estado}
  inquilinos: [],     // {id, nombre_completo, dni_cuit, telefono, email}
  contratos: [],      // ver modelo relacional
  mantenimientos: [], // {id, id_propiedad, fecha, descripcion, costo, estado}
  ingresos: [],
  ultimoNumeroFactura: 0,
  fechaSimulada: null
};

function guardar() { localStorage.setItem(LS_KEY, JSON.stringify(DB)); }

function cargar() {
  const raw = localStorage.getItem(LS_KEY);
  if (raw) {
    try {
      const d = JSON.parse(raw);
      Object.assign(DB, {
        propietarios: d.propietarios || [], propiedades: d.propiedades || [],
        inquilinos: d.inquilinos || [], contratos: d.contratos || [],
        mantenimientos: (d.mantenimientos || []).map(m => ({
          responsable: 'Propietario', descontado: false, ...m
        })),
        ingresos: d.ingresos || [], ultimoNumeroFactura: d.ultimoNumeroFactura || 0,
        fechaSimulada: d.fechaSimulada || null
      });
      // Migración Fase 4: asegurar campos nuevos en garantes de contratos existentes
      DB.contratos.forEach(c => {
        if (!Array.isArray(c.garantes)) return;
        c.garantes = c.garantes.map(g => ({
          cuil: '', direccion: '', telefono: '', solvencia: '', ...g
        }));
      });
    } catch (e) { console.error('localStorage corrupto', e); }

    // ---> ACÁ VA EL PASO 3 <---
    // Inyectamos la semilla si el localStorage existía pero los contratos estaban vacíos
    verificarEInyectarContratosSemilla();
    return;
  }
  // Migración del modelo plano anterior (si existe) al relacional
  migrarDesdePlano();

  // ---> TAMBIÉN ACÁ <---
  // Por si la app arranca de cero completamente limpia (sin localStorage previo)
  verificarEInyectarContratosSemilla();
}

// Convierte datos del modelo plano viejo (clave 'inmobiliaria_v1') a entidades.
function migrarDesdePlano() {
  const raw = localStorage.getItem('inmobiliaria_v1');
  if (!raw) return;
  let d; try { d = JSON.parse(raw); } catch { return; }
  (d.contratos || []).forEach(old => {
    if (old.tipo === 'Prestamo') {
      DB.contratos.push({
        id: nextId('C', DB.contratos), tipo_contrato: 'Prestamo',
        prestamista_nombre: old.locador, prestamista_dni: old.locador_dni,
        prestatario_nombre: old.inquilino, prestatario_dni: old.dni,
        objeto: old.propiedad, monto_inicial: old.monto_inicial, monto_actual: old.monto_actual,
        fecha_inicio: old.fecha_inicio, fecha_fin: old.fecha_fin, duracion_meses: old.duracion_meses,
        condiciones_prestamo: old.condiciones_prestamo || '', computa_honorarios: false,
        estado: 'Vigente', historial_pagos: [], historial_facturas: []
      });
      return;
    }
    const idDue = upsertPropietario({ nombre: old.locador, dni: old.locador_dni, email: old.email_locador });
    const idInq = upsertInquilino({ nombre: old.inquilino, dni: old.dni, email: old.email_inquilino });
    const idProp = crearOReusarPropiedad({ id_propietario: idDue, direccion: old.propiedad, tipo: 'Casa', comodidades: old.comodidades });
    DB.contratos.push(contratoAlquilerBase({
      id_propiedad: idProp, id_inquilino: idInq,
      monto_inicial: old.monto_inicial, monto_actual: old.monto_actual,
      fecha_inicio: old.fecha_inicio, fecha_fin: old.fecha_fin, duracion_meses: old.duracion_meses,
      frecuencia_ajuste: old.frecuencia_ajuste, fecha_ultimo_ajuste: old.fecha_ultimo_ajuste,
      dia_gracia: old.dias_gracia, tasa_interes_diaria: old.tasa_interes_diaria,
      comision_inmobiliaria: old.comision_inmobiliaria, honorarios_pct: old.honorarios_pct,
      honorarios: old.honorarios, computa_honorarios: old.computa_honorarios,
      garantes: old.garantes, renovado: old.renovado,
      historial_pagos: old.historial_pagos, historial_facturas: old.historial_facturas
    }));
  });
  DB.ingresos = d.ingresos || [];
  DB.ultimoNumeroFactura = d.ultimoNumeroFactura || 0;
  if (DB.contratos.length) { recalcEstados(); guardar(); }
}

/* ============ 2. UTILIDADES FECHA / FORMATO ============ */

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
function hoy() {
  if (DB.fechaSimulada) { const [a, m, d] = DB.fechaSimulada.split('-').map(Number); return new Date(a, m - 1, d); }
  const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}
function parseDMY(s) {
  if (!s) return null;
  const m = String(s).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (!m) return null;
  const d = +m[1], mes = +m[2], a = +m[3]; const f = new Date(a, mes - 1, d);
  return (f.getDate() === d && f.getMonth() === mes - 1) ? f : null;
}
function parseISO(s) { if (!s) return null; const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); }
function fmtDMY(d) { if (!d) return '—'; return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`; }
function fmtISO(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function fmt$(n) { return '$' + (Math.round(Number(n) || 0)).toLocaleString('es-AR'); }
function fmt$dec(n) { return '$' + (Number(n) || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function fmtNum(n) { return (Math.round(Number(n) || 0)).toLocaleString('es-AR'); }
function fmtNumDec(n) { return (Number(n) || 0).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
function addMonths(date, meses) {
  if (!date) return null; // <-- ESCUDO ANTI-CRASH
  const destino = new Date(date.getFullYear(), date.getMonth() + meses, 1);
  const ult = new Date(destino.getFullYear(), destino.getMonth() + 1, 0).getDate();
  destino.setDate(Math.min(date.getDate(), ult)); return destino;
}

function diffDias(a, b) {
  if (!a || !b) return 0; // <-- ESCUDO ANTI-CRASH
  const MS = 864e5; 
  return Math.round((new Date(b.getFullYear(), b.getMonth(), b.getDate()) - new Date(a.getFullYear(), a.getMonth(), a.getDate())) / MS);
}

function mesesEntre(a, b) {
  if (!a || !b) return 0; // <-- ESCUDO ANTI-CRASH
  let m = (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()); 
  if (b.getDate() < a.getDate()) m -= 1; 
  return m; 
}
function numeroALetras(num) {
  num = Math.floor(Math.abs(Number(num) || 0));
  if (num === 0) return 'cero';
  const u = ['', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
  const dec = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
  const cen = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
  function sec(n) {
    let t = ''; const c = Math.floor(n / 100), r = n % 100;
    if (c === 1 && r === 0) t = 'cien'; else if (c > 0) t = cen[c];
    if (r > 0) { if (t) t += ' '; if (r < 30) t += u[r]; else { const d = Math.floor(r / 10), un = r % 10; t += dec[d] + (un > 0 ? ' y ' + u[un] : ''); } }
    return t;
  }
  let p = ''; const mill = Math.floor(num / 1e6), mil = Math.floor((num % 1e6) / 1000), r = num % 1000;
  if (mill > 0) p += (mill === 1 ? 'un millón' : sec(mill) + ' millones');
  if (mil > 0) { if (p) p += ' '; p += (mil === 1 ? 'mil' : sec(mil) + ' mil'); }
  if (r > 0) { if (p) p += ' '; p += sec(r); }
  return p.trim();
}
function fechaFirmaLetras(date) { const d = date.getDate(); return `${numeroALetras(d)} (${d}) días del mes de ${MESES[date.getMonth()]} de ${date.getFullYear()}`; }
function nombreFrecuencia(m) { return ({ 3: 'Trimestral', 4: 'Cuatrimestral', 6: 'Semestral', 12: 'Anual' })[Number(m)] || m + ' meses'; }
function clausulaAjuste(freq) { const f = Number(freq); return `${nombreFrecuencia(f)}, ajustándose en el mes ${f + 1} y luego cada ${f} meses`; }

/* ============ 3. CÁLCULOS ============ */
function diaVencimientoDe(c) { const d = Number(c.dia_vencimiento); return Number.isFinite(d) && d >= 1 ? d : 1; }
function diaGraciaDe(c) { const g = Number(c.dia_gracia); return Number.isFinite(g) && g >= 0 ? g : 10; }
function fechaVencimiento(c, a, m) { return new Date(a, m, diaVencimientoDe(c)); }
function fechaFinGracia(c, a, m) {
  const dg = diaGraciaDe(c), dv = diaVencimientoDe(c);
  return dg >= dv ? new Date(a, m, dg) : new Date(a, m + 1, dg);
}
// Días de mora: 0 si paga hasta el día de gracia; si no, días desde el día de venc. (incl. el día de pago).
function calcularDiasAtraso(c, anio, mes, fechaPago) {
  if (diffDias(fechaFinGracia(c, anio, mes), fechaPago) <= 0) return 0;
  return diffDias(fechaVencimiento(c, anio, mes), fechaPago) + 1;
}
function calcularInteres(monto, tasa, dias) { return dias <= 0 ? 0 : monto * (tasa / 100) * dias; }
function calcularComision(monto, pct) { return monto * (pct / 100); }
function calcularHonorarios(montoInicial, dur, pct) { return (pct / 100) * dur * montoInicial; }
function calcularTotalContrato(montoInicial, dur) { return dur * montoInicial; }
function mesesDesdeUltimoAjuste(c) { const u = parseDMY(c.fecha_ultimo_ajuste) || parseDMY(c.fecha_inicio); return u ? mesesEntre(u, hoy()) : 0; }
function requiereAumento(c) { return mesesDesdeUltimoAjuste(c) >= Number(c.frecuencia_ajuste); }
function proximaRevision(c) { const u = parseDMY(c.fecha_ultimo_ajuste) || parseDMY(c.fecha_inicio); return u ? addMonths(u, Number(c.frecuencia_ajuste)) : null; }

function estadoMesActual(c) {
  const f = hoy(), anio = f.getFullYear(), mes = f.getMonth();
  const pago = (c.historial_pagos || []).find(p => p.anio === anio && p.mes === mes);
  if (pago) return { estado: 'Pagado', diasAtraso: pago.diasAtraso, interes: pago.interes };
  if (diffDias(fechaFinGracia(c, anio, mes), f) > 0) {
    const dias = calcularDiasAtraso(c, anio, mes, f);
    return { estado: 'Atrasado', diasAtraso: dias, interes: calcularInteres(c.monto_actual, c.tasa_interes_diaria, dias) };
  }
  return { estado: 'Pendiente', diasAtraso: 0, interes: 0 };
}

// Deuda pendiente a una fecha de corte: meses impagos (ya vencidos) × monto_actual
// + intereses moratorios acumulados (1% diario desde el día 1 de cada mes hasta la fecha de corte).
function deudaPendiente(c, fechaCorte) {
  const inicio = parseDMY(c.fecha_inicio);
  const detalle = []; let totAlq = 0, totInt = 0;
  if (inicio) {
    let cur = new Date(inicio.getFullYear(), inicio.getMonth(), 1);
    const corteMes = new Date(fechaCorte.getFullYear(), fechaCorte.getMonth(), 1);
    while (cur <= corteMes) {
      const anio = cur.getFullYear(), mes = cur.getMonth();
      const pagado = (c.historial_pagos || []).some(p => p.anio === anio && p.mes === mes);
      const vencido = diffDias(fechaFinGracia(c, anio, mes), fechaCorte) > 0; // pasó la gracia
      if (!pagado && vencido) {
        const dias = calcularDiasAtraso(c, anio, mes, fechaCorte);
        const interes = calcularInteres(c.monto_actual, c.tasa_interes_diaria, dias);
        detalle.push({ periodo: `${MESES[mes]} ${anio}`, anio, mes, dias, monto: c.monto_actual, interes });
        totAlq += c.monto_actual; totInt += interes;
      }
      cur = new Date(anio, mes + 1, 1);
    }
  }
  return { detalle, totalAlquiler: totAlq, totalInteres: totInt, total: totAlq + totInt, meses: detalle.length };
}

// Meses restantes (enteros e indivisibles) entre la fecha efectiva y la fecha de fin.
// Cualquier fracción de mes se redondea HACIA ARRIBA.
// Suma los costos de mantenimiento de una propiedad en un año dado.
function costoMantenimientoPorPropiedad(id, anio) {
  return DB.mantenimientos
    .filter(m => m.id_propiedad === id && m.fecha && m.fecha.startsWith(String(anio)))
    .reduce((s, m) => s + (Number(m.costo) || 0), 0);
}

// Suma los costos de mantenimiento de todas las propiedades en un mes y año dados.
function costoMantenimientoMes(mes, anio) {
  const prefijo = `${anio}-${String(mes + 1).padStart(2, '0')}`;
  return DB.mantenimientos
    .filter(m => m.fecha && m.fecha.startsWith(prefijo))
    .reduce((s, m) => s + (Number(m.costo) || 0), 0);
}

function mesesRestantesCeil(efectiva, fin) {
  if (!efectiva || !fin || diffDias(efectiva, fin) <= 0) return { meses: 0, dias: 0, computados: 0 };
  const meses = mesesEntre(efectiva, fin);                 // meses completos
  const dias = diffDias(addMonths(efectiva, meses), fin);  // fracción sobrante
  return { meses, dias, computados: meses + (dias > 0 ? 1 : 0) };
}

/* ============ 4. ENTIDADES ============ */
const $ = id => document.getElementById(id);
const normDni = s => String(s || '').replace(/\D/g, '');

function nextId(prefix, arr) {
  let max = 0;
  arr.forEach(o => { const m = String(o.id || '').match(new RegExp('^' + prefix + '(\\d+)$')); if (m) max = Math.max(max, +m[1]); });
  return prefix + String(max + 1).padStart(2, '0');
}

// Escudos Anti-Crash: Convertimos todo a String para que no haya falsos negativos al buscar IDs
function getPropietario(id) { return DB.propietarios.find(x => String(x.id) === String(id)); }
function getPropiedad(id) { return DB.propiedades.find(x => String(x.id) === String(id)); }
function getInquilino(id) { return DB.inquilinos.find(x => String(x.id) === String(id)); }
function getContrato(id) { return DB.contratos.find(x => String(x.id) === String(id)); }

function upsertPropietario({ nombre, dni, tel, email }) {
  const nd = normDni(dni);
  let p = nd ? DB.propietarios.find(x => normDni(x.dni_cuit) === nd) : DB.propietarios.find(x => x.nombre_completo === nombre);
  if (p) { if (tel && !p.telefono) p.telefono = tel; if (email && !p.email) p.email = email; return p.id; }
  p = { id: nextId('DUE', DB.propietarios), nombre_completo: nombre || '', dni_cuit: dni || '', telefono: tel || '', email: email || '' };
  DB.propietarios.push(p); return p.id;
}
function upsertInquilino({ nombre, dni, tel, email }) {
  const nd = normDni(dni);
  let p = nd ? DB.inquilinos.find(x => normDni(x.dni_cuit) === nd) : DB.inquilinos.find(x => x.nombre_completo === nombre);
  if (p) { if (tel && !p.telefono) p.telefono = tel; if (email && !p.email) p.email = email; return p.id; }
  p = { id: nextId('INQ', DB.inquilinos), nombre_completo: nombre || '', dni_cuit: dni || '', telefono: tel || '', email: email || '' };
  DB.inquilinos.push(p); return p.id;
}
function crearOReusarPropiedad({ id_propietario, direccion, tipo, comodidades }) {
  const dir = String(direccion || '').trim().toLowerCase();
  let p = DB.propiedades.find(x => String(x.id_propietario) === String(id_propietario) && String(x.direccion).trim().toLowerCase() === dir);
  if (p) return p.id;
  p = { id: nextId('P', DB.propiedades), id_propietario, direccion: direccion || '', tipo: tipo || 'Casa', comodidades: comodidades || '', estado: 'Disponible' };
  DB.propiedades.push(p); return p.id;
}

function contratoAlquilerBase(o) {
  return Object.assign({
    id: nextId('C', DB.contratos), tipo_contrato: 'Alquiler',
    id_propiedad: null, id_inquilino: null,
    monto_inicial: 0, monto_actual: 0, fecha_inicio: '', duracion_meses: 0, fecha_fin: '',
    tipo_ajuste: 'Porcentaje', frecuencia_ajuste: 12, fecha_ultimo_ajuste: '',
    dia_vencimiento: 1, dia_gracia: 10, tasa_interes_diaria: 1,
    comision_inmobiliaria: 5, honorarios_pct: 5, honorarios: 0, computa_honorarios: false,
    garantes: [], deposito_garantia: 0,
    estado: 'Vigente', id_contrato_anterior: null, renovado: false, renovado_por: null,
    historial_pagos: [], historial_facturas: []
  }, o, {
    garantes: Array.isArray(o.garantes) ? o.garantes : [],
    historial_pagos: o.historial_pagos || [], historial_facturas: o.historial_facturas || []
  });
}

function esPrestamo(c) { return c.tipo_contrato === 'Prestamo'; }
function estadoVigencia(c) {
  if (c.rescindido) return 'Rescindido';
  if (c.renovado || c.estado === 'Renovado') return 'Renovado';
  const fin = parseDMY(c.fecha_fin);
  if (!esPrestamo(c) && fin && diffDias(fin, hoy()) > 0) return 'Vencido';
  return 'Vigente';
}
function esAlquilerActivo(c) { return !esPrestamo(c) && estadoVigencia(c) === 'Vigente'; }

function recalcEstados() {
  DB.contratos.forEach(c => { c.estado = estadoVigencia(c); });
  DB.propiedades.forEach(p => {
    const ocupada = DB.contratos.some(c => !esPrestamo(c) && String(c.id_propiedad) === String(p.id) && estadoVigencia(c) === 'Vigente');
    p.estado = ocupada ? 'Alquilada' : 'Disponible';
  });
}

/* ============ 5. VISTA (resuelve los vínculos) ============ */
function vistaContrato(c) {
  if (esPrestamo(c)) {
    return {
      tipo: 'Prestamo',
      inquilino_nombre: c.prestatario_nombre || '—', inquilino_dni: c.prestatario_dni || '—', inquilino_email: '',
      propietario_nombre: c.prestamista_nombre || '—', propietario_dni: c.prestamista_dni || '—', propietario_email: '',
      propiedad_dir: c.objeto || 'Préstamo / mutuo', propiedad_comodidades: '', propiedad_tipo: ''
    };
  }
  const inq = getInquilino(c.id_inquilino) || {};
  const prop = getPropiedad(c.id_propiedad) || {};
  const due = getPropietario(prop.id_propietario) || {};
  
  // Ahora es tolerante a datos viejos buscando "nombre_completo" y cayendo en "nombre" como plan B
  return {
    tipo: 'Alquiler',
    inquilino_nombre: inq.nombre_completo || inq.nombre || '—', 
    inquilino_dni: inq.dni_cuit || inq.dni || '—', 
    inquilino_email: inq.email || '', 
    inquilino_tel: inq.telefono || inq.tel || '',
    propiedad_dir: prop.direccion || '—', 
    propiedad_tipo: prop.tipo || '', 
    propiedad_comodidades: prop.comodidades || '',
    propietario_nombre: due.nombre_completo || due.nombre || '—', 
    propietario_dni: due.dni_cuit || due.dni || '—', 
    propietario_email: due.email || '', 
    propietario_tel: due.telefono || due.tel || ''
  };
}
/* ============ 6. RENDER ============ */
// Tooltips: asegura que cada botón tenga un title (cartelito al pasar ~1s el mouse).
const TIP_A = {
  pago: 'Registrar un pago del mes', ipc: 'Aplicar aumento por IPC', factura: 'Generar factura / recibo',
  contrato: 'Imprimir el documento del contrato', renovar: 'Renovar el contrato', rescindir: 'Rescindir el contrato',
  historial: 'Ver historial de pagos y facturas', editar: 'Editar', eliminar: 'Eliminar', docresc: 'Imprimir el documento de rescisión'
};
function aplicarTooltips() {
  document.querySelectorAll('button').forEach(b => {
    let t = '';
    if (b.dataset.a && TIP_A[b.dataset.a]) t = TIP_A[b.dataset.a];
    else if (b.hasAttribute('data-del-due')) t = 'Eliminar propietario';
    else if (b.hasAttribute('data-del-prop')) t = 'Eliminar propiedad';
    else if (b.hasAttribute('data-del-inq')) t = 'Eliminar inquilino';
    else if (b.hasAttribute('data-id')) t = 'Eliminar ingreso';
    else if (b.id === 'modalClose') t = 'Cerrar';
    else { const txt = b.textContent.trim(); if (/[a-zA-Z0-9áéíóúñÁÉÍÓÚÑ]/.test(txt)) t = txt.replace(/^\W+\s*/, '').trim() || txt; }
    if (t && !b.title) b.title = t;
  });
}

function renderTodo() {
  recalcEstados();
  renderFechaActiva();
  renderEntidades();
  renderAlertas();
  renderContratos();
  const m = calcularMetricas();
  renderDashboard(m);
  renderMetricas(m);
  renderBalance();
  renderIngresos();
  renderMantenimientos();
  aplicarTooltips();
}

/* ============ CALCULADORA VISUAL ============ */
function initCalculadora() {
  const ids = ['calcMonto', 'calcIndiceInicio', 'calcIndiceFin'];
  ids.forEach(id => { const el = $(id); if (el && !el._calcInited) { el._calcInited = true; el.addEventListener('input', actualizarCalc); } });
}

function actualizarCalc() {
  const monto = parseFloat($('calcMonto').value);
  const ini   = parseFloat($('calcIndiceInicio').value);
  const fin   = parseFloat($('calcIndiceFin').value);
  const res   = $('calcResultado');

  if (!monto || !ini || !fin || ini <= 0) { res.style.display = 'none'; return; }

  const ajustado   = monto * (fin / ini);
  const variacionPct = ((fin / ini) - 1) * 100;
  const diferencia   = ajustado - monto;

  $('calcMontoAjustado').textContent = fmt$dec(ajustado);
  const varEl = $('calcVariacion');
  varEl.textContent = (variacionPct >= 0 ? '+' : '') + variacionPct.toFixed(2) + '%';
  varEl.style.color = variacionPct >= 0 ? 'var(--verde, #16a34a)' : 'var(--rojo, #dc2626)';
  $('calcDiferencia').textContent = (diferencia >= 0 ? '+' : '') + fmt$dec(diferencia);

  res.style.display = 'flex';
}
function renderFechaActiva() {
  const lbl = $('fechaActivaLabel');
  if (DB.fechaSimulada) { lbl.textContent = `Usando fecha simulada: ${fmtDMY(hoy())}`; $('fechaSimulada').value = DB.fechaSimulada; }
  else { lbl.textContent = `Usando fecha real del sistema: ${fmtDMY(hoy())}`; $('fechaSimulada').value = fmtISO(hoy()); }
}
function escapeHtml(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])); }
function formatGarantes(g) {
  if (!Array.isArray(g) || !g.length) return '';
  return g.filter(x => x && x.nombre).map(x => {
    let s = escapeHtml(x.nombre);
    if (x.dni)  s += ` (DNI ${escapeHtml(x.dni)})`;
    if (x.cuil) s += ` / CUIL ${escapeHtml(x.cuil)}`;
    if (x.solvencia) s += ` · ${escapeHtml(x.solvencia)}`;
    return s;
  }).join(' | ');
}
function formatGarantesDetalle(g) {
  if (!Array.isArray(g) || !g.length) return '';
  return g.filter(x => x && x.nombre).map(x => {
    let s = escapeHtml(x.nombre);
    if (x.dni)       s += `, D.N.I. N° ${escapeHtml(x.dni)}`;
    if (x.cuil)      s += ` (CUIL: ${escapeHtml(x.cuil)})`;
    if (x.direccion) s += `, con domicilio en ${escapeHtml(x.direccion)}`;
    if (x.telefono)  s += `, Tel. ${escapeHtml(x.telefono)}`;
    if (x.solvencia) s += ` — Solvencia: ${escapeHtml(x.solvencia)}`;
    return s;
  }).join('; ');
}

function recogerGarantes() {
  return Array.from(document.querySelectorAll('#garantesLista .garante-bloque')).map(bloque => ({
    nombre:    bloque.querySelector('.gar-nombre').value.trim(),
    dni:       bloque.querySelector('.gar-dni').value.trim(),
    cuil:      bloque.querySelector('.gar-cuil').value.trim(),
    direccion: bloque.querySelector('.gar-direccion').value.trim(),
    telefono:  bloque.querySelector('.gar-telefono').value.trim(),
    solvencia: (bloque.querySelector('.gar-solvencia:checked') || {}).value || ''
  })).filter(g => g.nombre);
}

function crearBloqueGarante(g = {}) {
  const div = document.createElement('div');
  div.className = 'garante-bloque';
  const solvencias = ['Recibo de sueldo', 'Resp. Inscripto', 'Título de propiedad'];
  div.innerHTML = `
    <div class="garante-header">
      <strong class="garante-titulo">Garante</strong>
      <button type="button" class="btn btn-sm btn-danger garante-eliminar">✕</button>
    </div>
    <div class="garante-campos">
      <input class="gar-nombre"    type="text"   placeholder="Nombre completo *" value="${escapeHtml(g.nombre    || '')}" />
      <input class="gar-dni"       type="text"   placeholder="DNI"               value="${escapeHtml(g.dni       || '')}" />
      <input class="gar-cuil"      type="text"   placeholder="CUIL"              value="${escapeHtml(g.cuil      || '')}" />
      <input class="gar-direccion" type="text"   placeholder="Dirección"         value="${escapeHtml(g.direccion || '')}" />
      <input class="gar-telefono"  type="text"   placeholder="Teléfono"          value="${escapeHtml(g.telefono  || '')}" />
      <div class="garante-solvencia-wrap">
        <span class="garante-solvencia-label">Solvencia *</span>
        ${solvencias.map(s => `<label class="garante-radio"><input type="radio" class="gar-solvencia" name="solvencia_${Date.now()}_${Math.random().toString(36).slice(2)}" value="${s}" ${(g.solvencia === s) ? 'checked' : ''} required /> ${s}</label>`).join('')}
      </div>
    </div>`;
  div.querySelector('.garante-eliminar').addEventListener('click', () => div.remove());
  return div;
}

function cargarGarantesEnDOM(garantes) {
  const lista = $('garantesLista');
  lista.innerHTML = '';
  (garantes || []).forEach(g => lista.appendChild(crearBloqueGarante(g)));
}

/* ---- ENTIDADES ---- */
function renderEntidades() {
  $('entidadesResumen').textContent = `${DB.propietarios.length} propietario(s) · ${DB.propiedades.length} propiedad(es) · ${DB.inquilinos.length} inquilino(s)`;

  // selects de propietario (form propiedad) y de contrato
  const optsDue = DB.propietarios.map(p => `<option value="${p.id}">${escapeHtml(p.nombre_completo)} (${p.id})</option>`).join('');
  $('propiedadDueno').innerHTML = `<option value="">— propietario * —</option>` + optsDue;
  poblarSelectMantPropiedad();

  // Lista propietarios
  $('listaPropietarios').innerHTML = DB.propietarios.length
    ? DB.propietarios.map(p => `<div class="ent-item"><div><strong>${p.id}</strong> · ${escapeHtml(p.nombre_completo)}<br>
        <small>DNI/CUIT ${escapeHtml(p.dni_cuit)}${p.telefono ? ' · ' + escapeHtml(p.telefono) : ''}${p.email ? ' · ' + escapeHtml(p.email) : ''}</small></div>
        <button class="btn btn-sm btn-danger" data-del-due="${p.id}">🗑️</button></div>`).join('')
    : '<div class="vacio-mini">Sin propietarios.</div>';

  // Lista propiedades
  $('listaPropiedades').innerHTML = DB.propiedades.length
    ? DB.propiedades.map(p => { const d = getPropietario(p.id_propietario) || {}; return `<div class="ent-item"><div><strong>${p.id}</strong> · ${escapeHtml(p.direccion)}
        <span class="pill ${p.estado === 'Disponible' ? 'pill-ok' : 'pill-busy'}">${p.estado}</span><br>
        <small>${escapeHtml(p.tipo)} · dueño: ${escapeHtml(d.nombre_completo || '—')}</small></div>
        <button class="btn btn-sm btn-danger" data-del-prop="${p.id}">🗑️</button></div>`; }).join('')
    : '<div class="vacio-mini">Sin propiedades.</div>';

  // Lista inquilinos
  $('listaInquilinos').innerHTML = DB.inquilinos.length
    ? DB.inquilinos.map(p => `<div class="ent-item"><div><strong>${p.id}</strong> · ${escapeHtml(p.nombre_completo)}<br>
        <small>DNI/CUIT ${escapeHtml(p.dni_cuit)}${p.telefono ? ' · ' + escapeHtml(p.telefono) : ''}${p.email ? ' · ' + escapeHtml(p.email) : ''}</small></div>
        <button class="btn btn-sm btn-danger" data-del-inq="${p.id}">🗑️</button></div>`).join('')
    : '<div class="vacio-mini">Sin inquilinos.</div>';

  // borrar entidades (con chequeo de vínculos)
  $('listaPropietarios').querySelectorAll('[data-del-due]').forEach(b => b.onclick = () => borrarPropietario(b.dataset.delDue));
  $('listaPropiedades').querySelectorAll('[data-del-prop]').forEach(b => b.onclick = () => borrarPropiedad(b.dataset.delProp));
  $('listaInquilinos').querySelectorAll('[data-del-inq]').forEach(b => b.onclick = () => borrarInquilino(b.dataset.delInq));

  // refrescar selects del generador de contratos
  poblarSelectsContrato();
}

function borrarPropietario(id) {
  if (DB.propiedades.some(p => p.id_propietario === id)) { toast('No se puede: tiene propiedades vinculadas', 'error'); return; }
  if (!confirm('¿Eliminar este propietario?')) return;
  DB.propietarios = DB.propietarios.filter(x => x.id !== id); guardar(); renderTodo(); toast('Propietario eliminado', 'ok');
}
function borrarPropiedad(id) {
  if (DB.contratos.some(c => c.id_propiedad === id)) { toast('No se puede: tiene contratos vinculados', 'error'); return; }
  if (!confirm('¿Eliminar esta propiedad?')) return;
  DB.propiedades = DB.propiedades.filter(x => x.id !== id); guardar(); renderTodo(); toast('Propiedad eliminada', 'ok');
}
function borrarInquilino(id) {
  if (DB.contratos.some(c => c.id_inquilino === id)) { toast('No se puede: tiene contratos vinculados', 'error'); return; }
  if (!confirm('¿Eliminar este inquilino?')) return;
  DB.inquilinos = DB.inquilinos.filter(x => x.id !== id); guardar(); renderTodo(); toast('Inquilino eliminado', 'ok');
}

/* ---- ALERTAS ---- */
function renderAlertas() {
  const cont = $('panelAlertas'); const alertas = []; const f = hoy();
  DB.contratos.forEach(c => {
    if (!esAlquilerActivo(c)) return;
    const v = vistaContrato(c); const est = estadoMesActual(c);
    if (est.estado === 'Atrasado') alertas.push({ tipo: 'roja', icon: '⛔', titulo: `Pago ATRASADO · ${v.inquilino_nombre}`, texto: `${v.propiedad_dir} — ${est.diasAtraso} días. Interés: ${fmt$dec(est.interes)}. Total a hoy: ${fmt$dec(c.monto_actual + est.interes)}.`, accion: { label: 'Registrar pago', fn: () => abrirRegistrarPago(c.id) } });
    if (est.estado === 'Pendiente') { const fg = fechaFinGracia(c, f.getFullYear(), f.getMonth()); const falt = diffDias(f, fg); if (falt >= 0 && falt <= 5) alertas.push({ tipo: 'amarilla', icon: '⏰', titulo: `Pago próximo · ${v.inquilino_nombre}`, texto: `Gracia hasta ${fmtDMY(fg)} (${falt === 0 ? 'hoy' : 'en ' + falt + ' días'}). Monto: ${fmt$(c.monto_actual)}.`, accion: { label: 'Registrar pago', fn: () => abrirRegistrarPago(c.id) } }); }
    if (requiereAumento(c)) alertas.push({ tipo: 'roja', icon: '📈', titulo: `Aumento ${c.tipo_ajuste || 'IPC'} requerido · ${v.inquilino_nombre}`, texto: `${mesesDesdeUltimoAjuste(c)} meses desde el último ajuste (${nombreFrecuencia(c.frecuencia_ajuste)}). Monto: ${fmt$(c.monto_actual)}.`, accion: { label: 'Aplicar ajuste', fn: () => abrirAplicarAjuste(c.id) } });
    const fin = parseDMY(c.fecha_fin); if (fin) { const falt = diffDias(f, fin); if (falt >= 0 && falt <= 60) alertas.push({ tipo: 'azul', icon: '📄', titulo: `Contrato por vencer · ${v.inquilino_nombre}`, texto: `${v.propiedad_dir} — finaliza el ${fmtDMY(fin)} (en ${falt} días). Conviene renovar.`, accion: { label: 'Renovar', fn: () => renovarContrato(c.id) } }); else if (falt > 60 && falt <= 90) alertas.push({ tipo: 'naranja', icon: '🗓️', titulo: `Contrato vence en 3 meses · ${v.inquilino_nombre}`, texto: `${v.propiedad_dir} — finaliza el ${fmtDMY(fin)} (en ${falt} días). Empezá a gestionar la renovación.`, accion: { label: 'Renovar', fn: () => renovarContrato(c.id) } }); }
  });
  $('alertasResumen').textContent = alertas.length ? `${alertas.length} alerta(s)` : 'Todo al día';
  if (!alertas.length) { cont.innerHTML = `<div class="alerta alerta-verde"><span class="a-icon">✅</span><div class="a-body"><strong>No hay alertas pendientes.</strong> Todo al día.</div></div>`; return; }
  const peso = { roja: 0, amarilla: 1, azul: 2, naranja: 3 }; alertas.sort((a, b) => peso[a.tipo] - peso[b.tipo]);
  cont.innerHTML = '';
  alertas.forEach(al => {
    const div = document.createElement('div'); div.className = `alerta alerta-${al.tipo}`;
    div.innerHTML = `<span class="a-icon">${al.icon}</span><div class="a-body"><strong>${al.titulo}</strong>${al.texto}</div><div class="a-actions"></div>`;
    if (al.accion) { const b = document.createElement('button'); b.className = 'btn btn-sm ' + (al.tipo === 'roja' ? 'btn-danger' : 'btn-secondary'); b.textContent = al.accion.label; b.onclick = al.accion.fn; div.querySelector('.a-actions').appendChild(b); }
    cont.appendChild(div);
  });
}

/* ---- CONTRATOS ---- */
function renderContratos() {
  const cont = $('listaContratos'); const filtro = ($('filtroContratos') && $('filtroContratos').value) || 'alquileres';
  let lista;
  if (filtro === 'alquileres') lista = DB.contratos.filter(esAlquilerActivo);
  else if (filtro === 'prestamos') lista = DB.contratos.filter(esPrestamo);
  else if (filtro === 'renovados') lista = DB.contratos.filter(c => !esPrestamo(c) && estadoVigencia(c) !== 'Vigente');
  else lista = DB.contratos.slice();
  const q = $('busquedaContratos') && $('busquedaContratos').value.trim();
  if (q) {
    const hits = buscar(q);
    const contratoIds = new Set(hits.filter(r => r.tipo === 'contrato').map(r => r.id));
    const entidadIds = new Set(hits.filter(r => r.tipo !== 'contrato').map(r => r.id));
    lista = lista.filter(c => {
      if (contratoIds.has(c.id)) return true;
      if (entidadIds.has(c.id_propiedad) || entidadIds.has(c.id_inquilino)) return true;
      const prop = DB.propiedades.find(p => p.id === c.id_propiedad);
      if (prop && entidadIds.has(prop.id_propietario)) return true;
      return false;
    });
  }
  $('contratosResumen').textContent = `${lista.length} registro(s)`;
  if (!lista.length) {
    const msg = { alquileres: 'No hay alquileres vigentes. Cargá propiedad e inquilino y generá un contrato.', prestamos: 'No hay préstamos. Elegí "Préstamo" en el generador.', renovados: 'No hay contratos renovados ni vencidos.', todos: 'No hay registros.' }[filtro];
    cont.innerHTML = `<div class="vacio"><span class="emoji">🗂️</span>${msg}</div>`; return;
  }
  cont.innerHTML = '';
  lista.forEach(c => {
    const div = document.createElement('div');
    div.className = 'contrato' + (esPrestamo(c) ? ' contrato-prestamo' : '') + (estadoVigencia(c) !== 'Vigente' && !esPrestamo(c) ? ' contrato-renovado' : '');
    div.innerHTML = esPrestamo(c) ? cardPrestamo(c) : cardAlquiler(c);
    cablear(div, c); cont.appendChild(div);
  });
}

function cardAlquiler(c) {
  const v = vistaContrato(c); const vig = estadoVigencia(c);
  const est = estadoMesActual(c);
  const claseEstado = { Pagado: 'estado-pagado', Pendiente: 'estado-pendiente', Atrasado: 'estado-atrasado' }[est.estado];
  const badgeNoVig = { Renovado: ['estado-renovado', '🔄 Renovado'], Vencido: ['estado-vencido', '⌛ Vencido'], Rescindido: ['estado-rescindido', '🛑 Rescindido'] }[vig] || ['estado-vencido', vig];
  const badge = vig === 'Vigente'
    ? `<span class="estado ${claseEstado}">${est.estado}${est.estado === 'Atrasado' ? ' (' + est.diasAtraso + 'd)' : ''}</span>`
    : `<span class="estado ${badgeNoVig[0]}">${badgeNoVig[1]}</span>`;
  const acciones = vig === 'Vigente'
    ? `<button class="btn btn-sm btn-primary" data-a="pago">💵 Pago</button>
       <button class="btn btn-sm btn-warn" data-a="ipc">📈 IPC</button>
       <button class="btn btn-sm btn-warn" data-a="icl" style="background: #eab308; color: #000;">📈 ICL</button>
       <button class="btn btn-sm btn-secondary" data-a="factura">🧾 Factura</button>
       <button class="btn btn-sm btn-secondary" data-a="contrato">📄 Doc</button>
       <button class="btn btn-sm btn-success" data-a="renovar">🔄 Renovar</button>
       <button class="btn btn-sm btn-danger" data-a="rescindir">🛑 Rescindir</button>
       <button class="btn btn-sm btn-deuda" data-a="convenio" title="Generar convenio de deuda">📄 Convenio</button>
       <button class="btn btn-sm btn-ghost" data-a="historial">📚</button>
       <button class="btn btn-sm btn-ghost" data-a="editar">✏️</button>
       <button class="btn btn-sm btn-danger" data-a="eliminar">🗑️</button>`
    : `<button class="btn btn-sm btn-secondary" data-a="contrato">📄 Doc</button>
       ${c.rescindido ? '<button class="btn btn-sm btn-secondary" data-a="docresc">📄 Rescisión</button>' : ''}
       ${vig !== 'Rescindido' ? '<button class="btn btn-sm btn-success" data-a="renovar">🔄 Renovar</button>' : ''}
       <button class="btn btn-sm btn-ghost" data-a="historial">📚 Historial</button>
       <button class="btn btn-sm btn-danger" data-a="eliminar">🗑️</button>`;
  const link = c.rescindido && c.rescision
    ? `<div class="renov-link">🛑 ${escapeHtml(c.rescision.titulo)} · ${c.rescision.fecha}${c.rescision.motivo ? ' · ' + escapeHtml(c.rescision.motivo) : ''}.</div>`
    : (c.id_contrato_anterior ? `<div class="renov-link">↪ Renovación de ${c.id_contrato_anterior}.</div>` : (c.renovado_por ? `<div class="renov-link">↪ Renovado por ${c.renovado_por}.</div>` : ''));
  return `
    <div class="contrato-head"><div><h3>${escapeHtml(v.inquilino_nombre)} <small class="cid">${c.id}</small></h3>
      <div class="dir">${escapeHtml(v.propiedad_dir)} · ${escapeHtml(c.id_propiedad || '')}</div></div>${badge}</div>
    ${link}
    <div class="contrato-datos">
      <div><span>DNI inquilino</span><br><strong>${escapeHtml(v.inquilino_dni)} · ${escapeHtml(c.id_inquilino || '')}</strong></div>
      <div><span>Propietario</span><br><strong>${escapeHtml(v.propietario_nombre)}</strong></div>
      <div><span>Garantes</span><br><strong>${formatGarantes(c.garantes) || '—'}</strong></div>
      <div><span>Vence / gracia</span><br><strong>Día ${diaVencimientoDe(c)} · ${diaGraciaDe(c)} días</strong></div>
      <div><span>Inicio</span><br><strong>${c.fecha_inicio}</strong></div>
      <div><span>Fin</span><br><strong>${c.fecha_fin}</strong></div>
      <div><span>Alquiler inicial</span><br><strong>${fmt$(c.monto_inicial)}</strong></div>
      <div><span>Alquiler vigente</span><br><strong>${fmt$(c.monto_actual)}</strong></div>
      <div><span>Comisión mensual</span><br><strong>${fmt$(calcularComision(c.monto_actual, c.comision_inmobiliaria))}</strong></div>
      <div><span>Ajuste</span><br><strong>${nombreFrecuencia(c.frecuencia_ajuste)}</strong></div>
      <div><span>Últ. ajuste</span><br><strong>${c.fecha_ultimo_ajuste}</strong></div>
      <div><span>Próx. revisión</span><br><strong>${fmtDMY(proximaRevision(c))}</strong></div>
    </div>
    <div class="contrato-acciones">${acciones}</div>`;
}

function cardPrestamo(c) {
  const v = vistaContrato(c);
  return `
    <div class="contrato-head"><div><h3>${escapeHtml(v.inquilino_nombre)} <small class="cid">${c.id}</small></h3>
      <div class="dir">${escapeHtml(v.propiedad_dir)}</div></div><span class="estado estado-prestamo">💵 PRÉSTAMO</span></div>
    <div class="contrato-datos">
      <div><span>Prestatario (recibe)</span><br><strong>${escapeHtml(v.inquilino_nombre)}${v.inquilino_dni !== '—' ? ' · DNI ' + escapeHtml(v.inquilino_dni) : ''}</strong></div>
      <div><span>Prestamista (otorga)</span><br><strong>${escapeHtml(v.propietario_nombre)}${v.propietario_dni !== '—' ? ' · DNI ' + escapeHtml(v.propietario_dni) : ''}</strong></div>
      <div><span>Monto</span><br><strong>${fmt$(c.monto_inicial)}</strong></div>
      <div><span>Inicio</span><br><strong>${c.fecha_inicio}</strong></div>
      <div><span>Fin / vencimiento</span><br><strong>${c.fecha_fin || '—'}</strong></div>
      <div style="grid-column:1/-1;"><span>Condiciones</span><br><strong>${escapeHtml(c.condiciones_prestamo || 'Sin condiciones cargadas')}</strong></div>
    </div>
    <div class="contrato-acciones">
      <button class="btn btn-sm btn-ghost" data-a="editar">✏️ Editar</button>
      <button class="btn btn-sm btn-danger" data-a="eliminar">🗑️ Eliminar</button>
    </div>`;
}

function cablear(div, c) {
  const on = (a, fn) => { const b = div.querySelector(`[data-a=${a}]`); if (b) b.onclick = fn; };
  on('pago', () => abrirRegistrarPago(c.id)); on('ipc', () => abrirAplicarAjuste(c.id));on('icl', () => abrirAplicarICL(c.id));
  on('factura', () => abrirGenerarFactura(c.id)); on('contrato', () => imprimirContrato(c.id));
  on('renovar', () => renovarContrato(c.id)); on('historial', () => abrirHistorial(c.id));
  on('rescindir', () => abrirRescindir(c.id)); on('docresc', () => reimprimirRescision(c.id));
  on('convenio', () => abrirConvenioDeuda(c.id)); on('editar', () => editarContrato(c.id)); on('eliminar', () => eliminarContrato(c.id));
}

/* ---- BALANCE ---- */
function llenarSelectoresPeriodo() {
  $('balanceMes').innerHTML = MESES.map((m, i) => `<option value="${i}">${m}</option>`).join('');
  const aa = hoy().getFullYear(); let o = ''; for (let a = aa - 3; a <= aa + 2; a++) o += `<option value="${a}">${a}</option>`;
  $('balanceAnio').innerHTML = o; $('balanceMes').value = hoy().getMonth(); $('balanceAnio').value = aa;
  $('balanceMes').onchange = renderBalance; $('balanceAnio').onchange = renderBalance;
}
function renderBalance() {
  const mes = +$('balanceMes').value, anio = +$('balanceAnio').value;
  let alquileres = 0, comisiones = 0, intereses = 0, honorarios = 0, manuales = 0;
  DB.contratos.forEach(c => {
    (c.historial_pagos || []).forEach(p => { if (p.anio === anio && p.mes === mes) { alquileres += p.montoAlquiler; comisiones += p.comision; intereses += p.interes; } });
    const fi = parseDMY(c.fecha_inicio);
    if (c.computa_honorarios && fi && fi.getFullYear() === anio && fi.getMonth() === mes) honorarios += c.honorarios;
  });
  DB.ingresos.forEach(i => { const fi = parseDMY(i.fecha); if (fi && fi.getFullYear() === anio && fi.getMonth() === mes) manuales += i.neto; });
  const gastosMant = costoMantenimientoMes(mes, anio);
  const ganancia = comisiones + intereses + honorarios + manuales - gastosMant;
  $('panelBalance').innerHTML = `
    <div class="balance-item"><span>Alquileres cobrados (bruto)</span><strong>${fmt$(alquileres)}</strong></div>
    <div class="balance-item"><span>Comisiones mensuales</span><strong>${fmt$(comisiones)}</strong></div>
    <div class="balance-item"><span>Intereses por mora</span><strong>${fmt$(intereses)}</strong></div>
    <div class="balance-item"><span>Honorarios (firmas del mes)</span><strong>${fmt$(honorarios)}</strong></div>
    <div class="balance-item"><span>Ingresos manuales (neto)</span><strong>${fmt$(manuales)}</strong></div>
    <div class="balance-item" style="color:#dc2626"><span>Gastos de mantenimiento</span><strong>−${fmt$(gastosMant)}</strong></div>
    <div class="balance-item balance-total"><span>GANANCIA NETA · ${MESES[mes]} ${anio}</span><strong>${fmt$(ganancia)}</strong></div>`;
}

/* ---- DASHBOARD ---- */
function renderDashboard(m = calcularMetricas()) {
  const f = hoy();

  const fechaEl = $('dashboardFecha');
  if (fechaEl) fechaEl.textContent = `${MESES[f.getMonth()]} ${f.getFullYear()}`;

  const prestamosActivos = DB.contratos.filter(esPrestamo).length;

  const activos = DB.contratos.filter(esAlquilerActivo);
  const vencen30 = activos.filter(c => {
    const fin = parseDMY(c.fecha_fin);
    if (!fin) return false;
    const dias = diffDias(f, fin);
    return dias >= 0 && dias <= 30;
  }).length;

  const set = (id, val) => { const el = $(id); if (el) el.textContent = val; };
  const gastosMantMes = costoMantenimientoMes(f.getMonth(), f.getFullYear());

  set('kpiContratos', m.contratosVigentes);
  set('kpiIngresos', fmt$(m.ingresosReales));
  set('kpiPendientes', m.pendientes);
  set('kpiAtrasados', m.atrasados);
  set('kpiPrestamos', prestamosActivos);
  set('kpiVencen', vencen30);
  set('kpiGastosMant', fmt$(gastosMantMes));

  // Gráfico de barras SVG: ingresos reales últimos 6 meses
  const datos = [];
  for (let i = 5; i >= 0; i--) {
    const fecha = new Date(f.getFullYear(), f.getMonth() - i, 1);
    const a = fecha.getFullYear(), mes = fecha.getMonth();
    let total = 0;
    DB.contratos.forEach(c => {
      (c.historial_pagos || []).forEach(p => {
        if (p.anio === a && p.mes === mes) total += p.montoAlquiler || 0;
      });
    });
    datos.push({ label: MESES[mes].slice(0, 3), value: total });
  }

  const svgEl = $('chartIngresos');
  const labelsEl = $('chartLabels');
  const subtEl = $('chartSubtitulo');
  if (!svgEl) return;

  const max = Math.max(...datos.map(d => d.value), 1);
  const W = 540, H = 120, barW = 60, gap = (W - datos.length * barW) / (datos.length + 1);
  let bars = '';
  datos.forEach((d, i) => {
    const x = gap + i * (barW + gap);
    const barH = Math.round((d.value / max) * (H - 20));
    const y = H - barH;
    const esActual = i === datos.length - 1;
    bars += `<rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="4" fill="${esActual ? '#2563eb' : '#93c5fd'}" opacity="${esActual ? '1' : '0.75'}"/>`;
    if (d.value > 0) bars += `<text x="${x + barW / 2}" y="${y - 4}" text-anchor="middle" font-size="9" fill="#374151">${fmtNum(d.value)}</text>`;
  });
  svgEl.innerHTML = bars;

  if (labelsEl) labelsEl.innerHTML = datos.map(d => `<span>${d.label}</span>`).join('');
  if (subtEl) subtEl.textContent = `Total 6 meses: ${fmt$(datos.reduce((s, d) => s + d.value, 0))}`;
}

/* ---- MÉTRICAS ---- */
function calcularMetricas() {
  const f = hoy();
  const anio = f.getFullYear(), mes = f.getMonth();

  // Propiedades (solo alquilables, excluye préstamos)
  const totalPropiedades = DB.propiedades.length;
  const propOcupadas = DB.propiedades.filter(p => p.estado === 'Alquilada').length;
  const tasaOcupacion = totalPropiedades > 0 ? (propOcupadas / totalPropiedades) * 100 : 0;

  // Contratos activos de alquiler
  const activos = DB.contratos.filter(esAlquilerActivo);

  // Ingresos proyectados: suma de monto_actual de todos los contratos vigentes este mes
  const ingresosProyectados = activos.reduce((s, c) => s + (c.monto_actual || 0), 0);

  // Ingresos reales: suma de montoAlquiler de pagos registrados en el mes/año actual
  let ingresosReales = 0;
  DB.contratos.forEach(c => {
    (c.historial_pagos || []).forEach(p => {
      if (p.anio === anio && p.mes === mes) ingresosReales += p.montoAlquiler || 0;
    });
  });

  // Contratos por vencer en los próximos 60 días
  const porVencer = activos.filter(c => {
    const fin = parseDMY(c.fecha_fin);
    if (!fin) return false;
    const dias = diffDias(f, fin);
    return dias >= 0 && dias <= 60;
  }).length;

  // Contratos con pago atrasado este mes
  const atrasados = activos.filter(c => estadoMesActual(c).estado === 'Atrasado').length;

  // Contratos pendientes (dentro de gracia, sin pagar)
  const pendientes = activos.filter(c => estadoMesActual(c).estado === 'Pendiente').length;

  // Contratos pagados este mes
  const pagados = activos.filter(c => estadoMesActual(c).estado === 'Pagado').length;

  return {
    totalPropiedades, propOcupadas, tasaOcupacion,
    contratosVigentes: activos.length,
    ingresosProyectados, ingresosReales,
    cobranzaPct: ingresosProyectados > 0 ? (ingresosReales / ingresosProyectados) * 100 : 0,
    porVencer, atrasados, pendientes, pagados
  };
}

function renderMetricas(m = calcularMetricas()) {
  const f = hoy();
  const colorCobranza = m.cobranzaPct >= 80 ? '#16a34a' : m.cobranzaPct >= 50 ? '#d97706' : '#dc2626';
  const colorOcup = m.tasaOcupacion >= 80 ? '#16a34a' : m.tasaOcupacion >= 50 ? '#d97706' : '#dc2626';
  $('panelMetricas').innerHTML = `
    <div class="balance-item"><span>Propiedades totales</span><strong>${m.totalPropiedades}</strong></div>
    <div class="balance-item"><span>Propiedades ocupadas</span><strong>${m.propOcupadas}</strong></div>
    <div class="balance-item"><span>Tasa de ocupación</span><strong style="color:${colorOcup}">${m.tasaOcupacion.toFixed(1)}%</strong></div>
    <div class="balance-item"><span>Contratos vigentes</span><strong>${m.contratosVigentes}</strong></div>
    <div class="balance-item"><span>Ingresos proyectados · ${MESES[f.getMonth()]}</span><strong>${fmt$(m.ingresosProyectados)}</strong></div>
    <div class="balance-item"><span>Ingresos reales cobrados · ${MESES[f.getMonth()]}</span><strong>${fmt$(m.ingresosReales)}</strong></div>
    <div class="balance-item"><span>Cobranza del mes</span><strong style="color:${colorCobranza}">${m.cobranzaPct.toFixed(1)}%</strong></div>
    <div class="balance-item"><span>Pagados este mes</span><strong style="color:#16a34a">${m.pagados}</strong></div>
    <div class="balance-item"><span>Pendientes (en gracia)</span><strong style="color:#d97706">${m.pendientes}</strong></div>
    <div class="balance-item"><span>Atrasados este mes</span><strong style="color:#dc2626">${m.atrasados}</strong></div>
    <div class="balance-item balance-total"><span>Por vencer en 60 días</span><strong style="color:#2563eb">${m.porVencer}</strong></div>`;
}

/* ---- INGRESOS (listado) ---- */
function renderIngresos() {
  const cont = $('listaIngresos');
  if (!DB.ingresos.length) { cont.innerHTML = `<div class="vacio"><span class="emoji">📭</span>Sin ingresos manuales registrados.</div>`; return; }
  cont.innerHTML = `<table><thead><tr><th>Cliente</th><th>Fecha</th><th>Bruto</th><th>Comisión</th><th>Neto</th><th></th></tr></thead><tbody>${DB.ingresos.map(i => `<tr><td>${escapeHtml(i.cliente)}</td><td>${i.fecha}</td><td>${fmt$(i.bruto)}</td><td>${i.tipo === 'pct' ? i.valor + '%' : fmt$(i.valor)}</td><td><strong>${fmt$(i.neto)}</strong></td><td><button class="btn btn-sm btn-danger" data-id="${i.id}">🗑️</button></td></tr>`).join('')}</tbody></table>`;
  cont.querySelectorAll('button[data-id]').forEach(b => b.onclick = () => { if (confirm('¿Eliminar ingreso?')) { DB.ingresos = DB.ingresos.filter(x => x.id !== b.dataset.id); guardar(); renderIngresos(); renderBalance(); toast('Ingreso eliminado', 'ok'); } });
}

/* ============ 6b. VALIDACIÓN + BÚSQUEDA + PDF ============ */

// Devuelve array de strings de error. Si está vacío, los datos son válidos.
function validarContrato(data) {
  const errs = [];
  if (!data.fi) errs.push('Fecha de inicio inválida (DD/MM/AAAA)');
  if (!(Number(data.monto) > 0)) errs.push('El monto debe ser mayor a 0');
  if (data.tipo === 'Prestamo') {
    if (!data.prestamista) errs.push('Completá prestamista');
    if (!data.prestatario) errs.push('Completá prestatario');
  } else {
    if (!data.id_propiedad && !data.propiedad) errs.push('Falta propiedad');
    if (!data.id_inquilino && !data.inquilino) errs.push('Falta inquilino');
    if (!data.locador && !data.id_propiedad) errs.push('Falta propietario/locador');
    if (!(Number(data.dur) > 0)) errs.push('La duración (meses) debe ser mayor a 0');
    if (data.gracia !== undefined && !(Number(data.gracia) >= 0 && Number(data.gracia) <= 31)) errs.push('Día de gracia entre 0 y 31');
    if (data.freq !== undefined && ![3, 4, 6, 12].includes(Number(data.freq))) errs.push('frecuencia_ajuste debe ser 3, 4, 6 o 12');
  }
  return errs;
}

// Quita tildes y pasa a minúsculas para comparaciones insensibles a acentos.
function normalizar(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
}

function buildSearchIdx() {
  const idx = [];
  DB.propietarios.forEach(p => idx.push({ id: p.id, tipo: 'propietario', texto: normalizar(`${p.nombre_completo} ${p.dni_cuit} ${p.telefono} ${p.email}`) }));
  DB.propiedades.forEach(p => idx.push({ id: p.id, tipo: 'propiedad', texto: normalizar(`${p.direccion} ${p.tipo} ${p.comodidades}`) }));
  DB.inquilinos.forEach(p => idx.push({ id: p.id, tipo: 'inquilino', texto: normalizar(`${p.nombre_completo} ${p.dni_cuit} ${p.telefono} ${p.email}`) }));
  DB.contratos.forEach(c => {
    const v = vistaContrato(c);
    idx.push({ id: c.id, tipo: 'contrato', texto: normalizar(`${v.inquilino_nombre} ${v.propietario_nombre} ${v.propiedad_dir} ${c.fecha_inicio} ${c.fecha_fin}`) });
  });
  return idx;
}

// Retorna array de {id, tipo} que coinciden con la query.
function buscar(q) {
  if (!q || !q.trim()) return [];
  const q2 = normalizar(q);
  return buildSearchIdx().filter(r => r.texto.includes(q2));
}

// Genera PDF del HTML dado usando html2pdf.js (cargado por CDN).
function descargarPDF(html, nombre) {
  if (typeof html2pdf === 'undefined') { toast('html2pdf no cargó. Usá la impresión del navegador.', 'error'); return; }
  const el = document.createElement('div');
  el.innerHTML = html;
  document.body.appendChild(el);
  html2pdf().set({
    margin: 10, filename: nombre || 'documento.pdf',
    html2canvas: { scale: 2 }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
  }).from(el).save().then(() => document.body.removeChild(el));
}

/* ============ 7. GENERADOR DE CONTRATOS ============ */
// Llena los selects de propiedad e inquilino del generador.
function poblarSelectsContrato(propIncluir) {
  const selP = $('contratoPropiedad'), selI = $('contratoInquilino');
  if (!selP || !selI) return;
  const dispo = DB.propiedades.filter(p => p.estado === 'Disponible' || p.id === propIncluir);
  selP.innerHTML = `<option value="">— elegí propiedad —</option>` + dispo.map(p => { const d = getPropietario(p.id_propietario) || {}; return `<option value="${p.id}">${escapeHtml(p.direccion)} (${p.id}) · ${escapeHtml(d.nombre_completo || '')}${p.estado !== 'Disponible' ? ' [actual]' : ''}</option>`; }).join('');
  selI.innerHTML = `<option value="">— elegí inquilino —</option>` + DB.inquilinos.map(i => `<option value="${i.id}">${escapeHtml(i.nombre_completo)} (${i.id})</option>`).join('');
}
function actualizarPropietarioDerivado() {
  const p = getPropiedad($('contratoPropiedad').value);
  const due = p ? getPropietario(p.id_propietario) : null;
  $('propietarioDerivado').textContent = due ? `${due.nombre_completo} · DNI/CUIT ${due.dni_cuit} (${due.id})` : '— elegí una propiedad —';
}
function actualizarLiveCalc() {
  const monto = parseFloat($('montoInicial').value) || 0, dur = parseInt($('duracionMeses').value) || 0, hon = parseFloat($('honorariosPct').value) || 0;
  const fi = parseISO($('fechaInicio').value);
  $('lcFechaFin').textContent = (fi && dur) ? fmtDMY(addMonths(fi, dur)) : '—';
  $('lcTotal').textContent = (monto && dur) ? fmt$(calcularTotalContrato(monto, dur)) : '—';
  $('lcHonorarios').textContent = (monto && dur) ? fmt$(calcularHonorarios(monto, dur, hon)) : '—';
}
function actualizarTipoFormulario() {
  const esPrest = $('tipoContrato').value === 'Prestamo';
  document.querySelectorAll('#formContrato .alq').forEach(e => e.style.display = esPrest ? 'none' : '');
  document.querySelectorAll('#formContrato .prest').forEach(e => e.style.display = esPrest ? '' : 'none');
  $('lblMonto').textContent = esPrest ? 'Monto del préstamo ($)' : 'Alquiler 1er mes ($)';
}

function initFormContrato() {
  $('fechaInicio').value = fmtISO(hoy());
  ['montoInicial', 'duracionMeses', 'fechaInicio', 'honorariosPct'].forEach(id => $(id).addEventListener('input', actualizarLiveCalc));
  $('contratoPropiedad').addEventListener('change', actualizarPropietarioDerivado);
  $('tipoContrato').addEventListener('change', actualizarTipoFormulario);
  $('btnCancelarEdicion').onclick = resetFormContrato;
  $('btnAgregarGarante').addEventListener('click', () => $('garantesLista').appendChild(crearBloqueGarante()));
  actualizarLiveCalc(); actualizarTipoFormulario();

  $('formContrato').addEventListener('submit', e => {
    e.preventDefault();
    const tipo = $('tipoContrato').value;
    const editandoId = $('contratoId').value, renuevaDeId = $('renuevaDeId').value;
    const fi = parseISO($('fechaInicio').value), monto = parseFloat($('montoInicial').value);

    /* ----- PRÉSTAMO ----- */
    if (tipo === 'Prestamo') {
      const errs = validarContrato({ tipo: 'Prestamo', fi, monto, prestamista: $('prestamistaNombre').value.trim(), prestatario: $('prestatarioNombre').value.trim() });
      if (errs.length) { toast(errs[0], 'error'); return; }
      const finP = parseISO($('fechaFinPrestamo').value);
      const datos = {
        tipo_contrato: 'Prestamo',
        prestamista_nombre: $('prestamistaNombre').value.trim(), prestamista_dni: $('prestamistaDni').value.trim(),
        prestatario_nombre: $('prestatarioNombre').value.trim(), prestatario_dni: $('prestatarioDni').value.trim(),
        objeto: $('prestObjeto').value.trim(), monto_inicial: monto, monto_actual: monto,
        fecha_inicio: fmtDMY(fi), fecha_fin: finP ? fmtDMY(finP) : '', duracion_meses: finP ? mesesEntre(fi, finP) : 0,
        condiciones_prestamo: $('condicionesPrestamo').value.trim(), computa_honorarios: false, estado: 'Vigente'
      };
      if (editandoId) { const c = getContrato(editandoId); Object.assign(c, datos, { id: c.id, historial_pagos: c.historial_pagos || [], historial_facturas: c.historial_facturas || [] }); }
      else { datos.id = nextId('C', DB.contratos); datos.historial_pagos = []; datos.historial_facturas = []; DB.contratos.push(datos); }
      guardar(); resetFormContrato(); renderTodo(); $('filtroContratos').value = 'prestamos'; renderContratos();
      toast('💵 Préstamo guardado (sin mora ni IPC)', 'ok'); return;
    }

    /* ----- ALQUILER ----- */
    const idProp = $('contratoPropiedad').value, idInq = $('contratoInquilino').value;
    const dur = parseInt($('duracionMeses').value), gracia = parseInt($('diaGracia').value);
    const errsAlq = validarContrato({ tipo: 'Alquiler', fi, monto, id_propiedad: idProp, id_inquilino: idInq, dur, gracia, freq: +$('frecuenciaAjuste').value });
    if (errsAlq.length) { toast(errsAlq[0], 'error'); return; }

    const prop = getPropiedad(idProp);
    // Integridad: la propiedad debe estar Disponible (salvo edición/renovación del mismo contrato sobre ella)
    const esMismaProp = editandoId && getContrato(editandoId) && getContrato(editandoId).id_propiedad === idProp;
    if (prop.estado !== 'Disponible' && !esMismaProp && !renuevaDeId) { toast('Esa propiedad ya está Alquilada', 'error'); return; }

    const fin = addMonths(fi, dur), honPct = parseFloat($('honorariosPct').value) || 0;
    const honorarios = calcularHonorarios(monto, dur, honPct);
    const garantes = recogerGarantes();
    // Validación estricta: todos los campos del garante son obligatorios
    for (const g of garantes) {
      if (!g.dni)       { toast(`Garante "${g.nombre}": falta DNI`, 'error'); return; }
      if (!g.cuil)      { toast(`Garante "${g.nombre}": falta CUIL`, 'error'); return; }
      if (!g.direccion) { toast(`Garante "${g.nombre}": falta Dirección`, 'error'); return; }
      if (!g.telefono)  { toast(`Garante "${g.nombre}": falta Teléfono`, 'error'); return; }
      if (!g.solvencia) { toast(`Garante "${g.nombre}": seleccioná Solvencia`, 'error'); return; }
    }
    const comun = {
      id_propiedad: idProp, id_inquilino: idInq,
      monto_inicial: monto, duracion_meses: dur, fecha_inicio: fmtDMY(fi), fecha_fin: fmtDMY(fin),
      tipo_ajuste: $('tipoAjuste').value, frecuencia_ajuste: +$('frecuenciaAjuste').value, dia_vencimiento: 1, dia_gracia: gracia,
      tasa_interes_diaria: parseFloat($('tasaInteres').value) || 0, comision_inmobiliaria: parseFloat($('comision').value) || 0,
      honorarios_pct: honPct, honorarios, deposito_garantia: parseFloat($('deposito').value) || 0, garantes
    };

    if (editandoId) {
      const c = getContrato(editandoId);
      Object.assign(c, comun, { tipo_contrato: 'Alquiler' });
      if (c.monto_actual == null) c.monto_actual = monto;
      guardar(); resetFormContrato(); renderTodo(); toast('Contrato actualizado', 'ok'); return;
    }

    // NUEVO o RENOVACIÓN
    const c = contratoAlquilerBase(Object.assign({}, comun, {
      monto_actual: monto, fecha_ultimo_ajuste: fmtDMY(fi),
      computa_honorarios: true, estado: 'Vigente',
      id_contrato_anterior: renuevaDeId || null
    }));
    DB.contratos.push(c);
    let msg = '';
    if (renuevaDeId) { const ant = getContrato(renuevaDeId); if (ant) { ant.renovado = true; ant.estado = 'Renovado'; ant.renovado_por = c.id; } msg = '🔄 Contrato renovado. '; }
    recalcEstados(); guardar(); resetFormContrato(); renderTodo();
    $('balanceMes').value = fi.getMonth(); $('balanceAnio').value = fi.getFullYear(); renderBalance();
    toast(`✅ ${msg}Contrato ${c.id} creado · Honorarios ${fmt$(honorarios)} al balance de ${MESES[fi.getMonth()]} ${fi.getFullYear()}`, 'ok');
  });
}

function resetFormContrato() {
  $('formContrato').reset();
  $('contratoId').value = ''; $('renuevaDeId').value = '';
  $('tipoContrato').value = 'Alquiler';
  $('renovacionAviso').style.display = 'none'; $('renovacionAviso').innerHTML = '';
  $('fechaInicio').value = fmtISO(hoy());
  $('tasaInteres').value = '1'; $('comision').value = '5'; $('honorariosPct').value = '5';
  $('frecuenciaAjuste').value = '12'; $('tipoAjuste').value = 'Porcentaje'; $('diaGracia').value = '10';
  $('btnGuardarContrato').textContent = 'Guardar contrato'; $('btnCancelarEdicion').style.display = 'none';
  cargarGarantesEnDOM([]);
  poblarSelectsContrato(); actualizarPropietarioDerivado(); actualizarTipoFormulario(); actualizarLiveCalc();
}

/* ============ 8. ACCIONES SOBRE CONTRATOS ============ */
function abrirRegistrarPago(id) {
  const c = getContrato(id); const v = vistaContrato(c); const f = hoy();
  abrirModal(`<h3>💵 Registrar pago · ${escapeHtml(v.inquilino_nombre)}</h3>
    <div class="form-grid">
      <div class="field"><label>Mes</label><select id="pgMes">${MESES.map((m, i) => `<option value="${i}" ${i === f.getMonth() ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
      <div class="field"><label>Año</label><input type="number" id="pgAnio" value="${f.getFullYear()}"></div>
      <div class="field"><label>Fecha en que pagó</label><input type="date" id="pgFecha" value="${fmtISO(f)}"></div>
    </div><div class="modal-resumen" id="pgResumen"></div>
    <div class="form-actions"><button class="btn btn-primary" id="pgOk">Confirmar pago</button><button class="btn btn-ghost" onclick="cerrarModal()">Cancelar</button></div>`);
  const recalc = () => {
    const mes = +$('pgMes').value, anio = +$('pgAnio').value, fp = parseISO($('pgFecha').value);
    const dias = calcularDiasAtraso(c, anio, mes, fp), interes = calcularInteres(c.monto_actual, c.tasa_interes_diaria, dias);
    const comision = calcularComision(c.monto_actual, c.comision_inmobiliaria), total = c.monto_actual + interes;
    $('pgResumen').innerHTML = `<div><span>Vence día ${diaVencimientoDe(c)} · gracia hasta</span><strong>${fmtDMY(fechaFinGracia(c, anio, mes))}</strong></div>
      <div><span>Días de atraso</span><strong>${dias}</strong></div><div><span>Alquiler</span><strong>${fmt$(c.monto_actual)}</strong></div>
      <div><span>Interés</span><strong>${fmt$dec(interes)}</strong></div><div><span>Total cobrado</span><strong>${fmt$dec(total)}</strong></div>
      <div><span>Comisión</span><strong>${fmt$(comision)}</strong></div>`;
    return { mes, anio, fp, dias, interes, comision, total };
  };
  recalc(); $('pgMes').onchange = recalc; $('pgAnio').oninput = recalc; $('pgFecha').onchange = recalc;
  $('pgOk').onclick = () => {
    const r = recalc(); if (!r.fp) { toast('Fecha inválida', 'error'); return; }
    if ((c.historial_pagos || []).some(p => p.anio === r.anio && p.mes === r.mes) && !confirm('Ya hay pago de ese período. ¿Reemplazar?')) return;
    c.historial_pagos = (c.historial_pagos || []).filter(p => !(p.anio === r.anio && p.mes === r.mes));
    c.historial_pagos.push({ anio: r.anio, mes: r.mes, periodo: `${MESES[r.mes]} ${r.anio}`, fechaPago: fmtDMY(r.fp), diasAtraso: r.dias, montoAlquiler: c.monto_actual, interes: r.interes, comision: r.comision, total: r.total });
    guardar(); cerrarModal(); renderTodo(); toast(`Pago registrado: ${MESES[r.mes]} ${r.anio} · ${fmt$dec(r.total)}`, 'ok');
  };
}

function abrirAplicarAjuste(id) {
  const c = getContrato(id); const v = vistaContrato(c);
  const modo = c.tipo_ajuste || 'Porcentaje';
  const esIndice = modo === 'IPC' || modo === 'ICL';
  const camposIndice = esIndice
    ? `<div class="field"><label>Índice inicial</label><input type="number" id="ajusteIdxIni" step="any" min="0" placeholder="Ej: 1000.50"></div>
       <div class="field"><label>Índice final</label><input type="number" id="ajusteIdxFin" step="any" min="0" placeholder="Ej: 1200.75"></div>`
    : `<div class="field"><label>Porcentaje de ajuste (%)</label><input type="number" id="ajustePct" step="any" min="0" placeholder="15"></div>`;
  abrirModal(`<h3>📈 Aplicar ajuste ${escapeHtml(modo)} · ${escapeHtml(v.inquilino_nombre)}</h3>
    <p class="muted">Monto actual: <strong>${fmt$(c.monto_actual)}</strong> · Último ajuste: ${c.fecha_ultimo_ajuste}</p>
    <div class="form-grid">${camposIndice}
      <div class="field"><label>Fecha de aplicación</label><input type="date" id="ajusteFecha" value="${fmtISO(hoy())}"></div></div>
    <div class="modal-resumen" id="ajusteRes"></div>
    <div class="form-actions"><button class="btn btn-primary" id="ajusteOk">Aplicar</button><button class="btn btn-ghost" onclick="cerrarModal()">Cancelar</button></div>`);
  const recalc = () => {
    let pct;
    if (esIndice) {
      const ini = parseFloat($('ajusteIdxIni').value) || 0, fin = parseFloat($('ajusteIdxFin').value) || 0;
      pct = (ini > 0 && fin > 0) ? ((fin / ini) - 1) * 100 : 0;
    } else {
      pct = parseFloat($('ajustePct').value) || 0;
    }
    const nuevo = c.monto_actual * (1 + pct / 100), fa = parseISO($('ajusteFecha').value) || hoy();
    const detIndice = esIndice
      ? `<div><span>Índice inicial</span><strong>${($('ajusteIdxIni') && $('ajusteIdxIni').value) || '—'}</strong></div>
         <div><span>Índice final</span><strong>${($('ajusteIdxFin') && $('ajusteIdxFin').value) || '—'}</strong></div>` : '';
    $('ajusteRes').innerHTML = `${detIndice}<div><span>Monto anterior</span><strong>${fmt$(c.monto_actual)}</strong></div>
      <div><span>% calculado</span><strong>${pct.toFixed(2)}%</strong></div>
      <div><span>Monto nuevo</span><strong>${fmt$(nuevo)}</strong></div>
      <div><span>Próx. revisión (${nombreFrecuencia(c.frecuencia_ajuste)})</span><strong>${fmtDMY(addMonths(fa, Number(c.frecuencia_ajuste)))}</strong></div>`;
    return { pct, nuevo, fa };
  };
  recalc();
  if (esIndice) { $('ajusteIdxIni').oninput = recalc; $('ajusteIdxFin').oninput = recalc; }
  else { $('ajustePct').oninput = recalc; }
  $('ajusteFecha').onchange = recalc;
  $('ajusteOk').onclick = () => {
    const r = recalc(); if (r.pct <= 0) { toast('Ingresá valores válidos para calcular el ajuste', 'error'); return; }
    const ant = c.monto_actual; c.monto_actual = Math.round(r.nuevo); c.fecha_ultimo_ajuste = fmtDMY(r.fa);
    guardar(); cerrarModal(); renderTodo(); toast(`${modo} ${r.pct.toFixed(2)}%: ${fmt$(ant)} → ${fmt$(c.monto_actual)}`, 'ok');
  };
}
function abrirAplicarICL(id) {
  const c = getContrato(id); const v = vistaContrato(c);
  abrirModal(`<h3>📈 Aplicar ajuste ICL · ${escapeHtml(v.inquilino_nombre)}</h3>
    <p class="muted">Monto actual: <strong>${fmt$(c.monto_actual)}</strong> · Último ajuste: ${c.fecha_ultimo_ajuste || '—'}</p>
    <div class="form-grid">
       <div class="field"><label>Índice ICL inicial</label><input type="number" id="ajusteIdxIni" step="any" min="0" placeholder="Ej: 1000.50"></div>
       <div class="field"><label>Índice ICL final</label><input type="number" id="ajusteIdxFin" step="any" min="0" placeholder="Ej: 1200.75"></div>
       <div class="field"><label>Fecha de aplicación</label><input type="date" id="ajusteFecha" value="${fmtISO(hoy())}"></div>
    </div>
    <div class="modal-resumen" id="ajusteRes"></div>
    <div class="form-actions"><button class="btn btn-primary" id="ajusteOk">Aplicar ICL</button><button class="btn btn-ghost" onclick="cerrarModal()">Cancelar</button></div>`);

  const recalc = () => {
    const ini = parseFloat($('ajusteIdxIni').value) || 0, fin = parseFloat($('ajusteIdxFin').value) || 0;
    const pct = (ini > 0 && fin > 0) ? ((fin / ini) - 1) * 100 : 0;
    const nuevo = c.monto_actual * (1 + pct / 100);
    const fa = parseISO($('ajusteFecha').value) || hoy();
    
    $('ajusteRes').innerHTML = `
      <div><span>ICL inicial</span><strong>${ini || '—'}</strong></div>
      <div><span>ICL final</span><strong>${fin || '—'}</strong></div>
      <div><span>Monto anterior</span><strong>${fmt$(c.monto_actual)}</strong></div>
      <div><span>% calculado</span><strong>${pct.toFixed(2)}%</strong></div>
      <div><span>Monto nuevo</span><strong>${fmt$(nuevo)}</strong></div>
      <div><span>Próx. revisión</span><strong>${fmtDMY(addMonths(fa, Number(c.frecuencia_ajuste)))}</strong></div>`;
    return { pct, nuevo, fa };
  };
  
  recalc();
  $('ajusteIdxIni').oninput = recalc;
  $('ajusteIdxFin').oninput = recalc;
  $('ajusteFecha').onchange = recalc;
  
  $('ajusteOk').onclick = () => {
    const r = recalc(); 
    if (r.pct <= 0) { toast('Ingresá índices ICL válidos', 'error'); return; }
    const ant = c.monto_actual; 
    c.monto_actual = Math.round(r.nuevo); 
    c.fecha_ultimo_ajuste = fmtDMY(r.fa);
    c.tipo_ajuste = 'ICL';
    guardar(); cerrarModal(); renderTodo(); 
    toast(`Ajuste ICL ${r.pct.toFixed(2)}%: ${fmt$(ant)} → ${fmt$(c.monto_actual)}`, 'ok');
  };
}
function abrirGenerarFactura(id) {
  const c = getContrato(id); const v = vistaContrato(c); const f = hoy();
  abrirModal(`<h3>🧾 Factura · ${escapeHtml(v.inquilino_nombre)}</h3>
    <div class="form-grid">
      <div class="field"><label>Mes</label><select id="fcMes">${MESES.map((m, i) => `<option value="${i}" ${i === f.getMonth() ? 'selected' : ''}>${m}</option>`).join('')}</select></div>
      <div class="field"><label>Año</label><input type="number" id="fcAnio" value="${f.getFullYear()}"></div>
      <div class="field"><label>TGI ($)</label><input type="number" id="fcTgi" min="0" step="any" value="0"></div>
      <div class="field"><label>OSM ($)</label><input type="number" id="fcOsm" min="0" step="any" value="0"></div>
      <div class="field"><label>Gasnea ($)</label><input type="number" id="fcGasnea" min="0" step="any" value="0"></div>
      <div class="field"><label>Luz ($)</label><input type="number" id="fcLuz" min="0" step="any" value="0"></div>
    </div>
    <div class="modal-resumen" id="fcRes"></div><div class="preview-doc" id="fcPrev"></div>
    <div class="form-actions"><button class="btn btn-primary" id="fcOk">🖨️ Imprimir</button><button class="btn btn-secondary" id="fcPdf">⬇️ Descargar PDF</button><button class="btn btn-ghost" onclick="cerrarModal()">Cerrar</button></div>`);
  let datos = null;
  const recalc = () => {
    const mes = +$('fcMes').value, anio = +$('fcAnio').value;
    const tgi = parseFloat($('fcTgi').value) || 0;
    const osm = parseFloat($('fcOsm').value) || 0;
    const gasnea = parseFloat($('fcGasnea').value) || 0;
    const luz = parseFloat($('fcLuz').value) || 0;
    const pago = (c.historial_pagos || []).find(p => p.anio === anio && p.mes === mes);
    let dias, interes;
    if (pago) { dias = pago.diasAtraso; interes = pago.interes; } else { dias = calcularDiasAtraso(c, anio, mes, f); interes = calcularInteres(c.monto_actual, c.tasa_interes_diaria, dias); }
    const total = c.monto_actual + interes + tgi + osm + gasnea + luz;
    const lineasServ = [
      tgi > 0    ? `<div class="row"><span>Tasa Municipal (TGI)</span><span>$ ${fmtNum(tgi)}</span></div>` : '',
      osm > 0    ? `<div class="row"><span>OSM</span><span>$ ${fmtNum(osm)}</span></div>` : '',
      gasnea > 0 ? `<div class="row"><span>Gasnea</span><span>$ ${fmtNum(gasnea)}</span></div>` : '',
      luz > 0    ? `<div class="row"><span>Luz</span><span>$ ${fmtNum(luz)}</span></div>` : ''
    ].join('');
    const lineas = `<div class="row"><span>Alquiler ${MESES[mes].toUpperCase()} ${anio}</span><span>$ ${fmtNum(c.monto_actual)}</span></div>
      ${interes > 0 ? `<div class="row"><span>Intereses por mora (${dias} días)</span><span>$ ${fmtNumDec(interes)}</span></div>` : ''}
      ${lineasServ}`;
    datos = {
      inmobiliaria_nombre: INMOBILIARIA.nombre, inmobiliaria_direccion: INMOBILIARIA.direccion, inmobiliaria_telefono: INMOBILIARIA.telefono,
      inquilino: v.inquilino_nombre, propiedad: v.propiedad_dir, locador: v.propietario_nombre,
      mes: MESES[mes].toUpperCase(), anio, numero_factura: String(DB.ultimoNumeroFactura + 1).padStart(6, '0'), fecha_emision: fmtDMY(f),
      monto_alquiler: fmtNum(c.monto_actual), interes_mora: fmtNumDec(interes),
      tgi: fmtNum(tgi), osm: fmtNum(osm), gasnea: fmtNum(gasnea), luz: fmtNum(luz),
      lineas, total: fmtNumDec(total), _total: total
    };
    const resServ = [
      tgi > 0    ? `<div><span>TGI</span><strong>${fmt$(tgi)}</strong></div>` : '',
      osm > 0    ? `<div><span>OSM</span><strong>${fmt$(osm)}</strong></div>` : '',
      gasnea > 0 ? `<div><span>Gasnea</span><strong>${fmt$(gasnea)}</strong></div>` : '',
      luz > 0    ? `<div><span>Luz</span><strong>${fmt$(luz)}</strong></div>` : ''
    ].join('');
    $('fcRes').innerHTML = `<div><span>Período</span><strong>${MESES[mes]} ${anio}</strong></div><div><span>Alquiler</span><strong>${fmt$(c.monto_actual)}</strong></div>
      <div><span>Intereses (${dias} días)</span><strong>${fmt$dec(interes)}</strong></div>${resServ}<div><span>TOTAL</span><strong>${fmt$dec(total)}</strong></div>`;
    $('fcPrev').innerHTML = renderPlantilla(PLANTILLA_FACTURA, datos);
  };
  recalc();
  $('fcMes').onchange = recalc; $('fcAnio').oninput = recalc;
  $('fcTgi').oninput = recalc; $('fcOsm').oninput = recalc; $('fcGasnea').oninput = recalc; $('fcLuz').oninput = recalc;
  const guardarYEmitir = (emitir) => { DB.ultimoNumeroFactura += 1; c.historial_facturas = c.historial_facturas || []; c.historial_facturas.push({ numero: datos.numero_factura, periodo: `${datos.mes} ${datos.anio}`, fechaEmision: datos.fecha_emision, total: datos._total }); guardar(); emitir(renderPlantilla(PLANTILLA_FACTURA, datos)); renderContratos(); };
  $('fcOk').onclick = () => guardarYEmitir(html => imprimirDocumento(html));
  $('fcPdf').onclick = () => guardarYEmitir(html => descargarPDF(html, `factura_${c.id}_${datos.mes}_${datos.anio}.pdf`));
}

function imprimirContrato(id) {
  const c = getContrato(id); const v = vistaContrato(c);
  const g1 = (c.garantes && c.garantes[0]) || {}, g2 = (c.garantes && c.garantes[1]) || {};
  const datos = {
    ciudad: CONFIG.ciudad, provincia: CONFIG.provincia, fecha_firma_letras: fechaFirmaLetras(hoy()),
    locador: v.propietario_nombre, dni_locador: v.propietario_dni, cuil_locador: v.propietario_dni, domicilio_locador: '—', email_locador: v.propietario_email || '—',
    inquilino: v.inquilino_nombre, dni_inquilino: v.inquilino_dni, cuil_inquilino: v.inquilino_dni, nacimiento_inquilino: '—', email_inquilino: v.inquilino_email || '—',
    propiedad: v.propiedad_dir, comodidades: v.propiedad_comodidades || 'Según inventario adjunto',
    duracion_meses: c.duracion_meses, duracion_texto: numeroALetras(c.duracion_meses) + ' meses',
    fecha_inicio: c.fecha_inicio, fecha_fin: c.fecha_fin,
    monto_alquiler: fmtNum(c.monto_inicial), monto_letras: numeroALetras(c.monto_inicial),
    clausula_ajuste: clausulaAjuste(c.frecuencia_ajuste),
    dia_pago_desde: diaVencimientoDe(c), dia_pago_hasta: diaGraciaDe(c), domicilio_pago: CONFIG.domicilio_pago,
    deposito: c.deposito_garantia ? fmt$(c.deposito_garantia) : 'no se constituye',
    garantes_detalle: formatGarantesDetalle(c.garantes) || 'Sin garantes registrados',
    garante_1: g1.nombre || '—', dni_garante_1: g1.dni || '—', cuil_garante_1: g1.cuil || '—', tel_garante_1: g1.telefono ? `Tel. ${g1.telefono}` : '—',
    garante_2: g2.nombre || '—', dni_garante_2: g2.dni || '—', cuil_garante_2: g2.cuil || '—', tel_garante_2: g2.telefono ? `Tel. ${g2.telefono}` : '—'
  };
  const html = renderPlantilla(PLANTILLA_CONTRATO, datos);
  abrirModal(`<h3>📄 Contrato · ${escapeHtml(v.inquilino_nombre)} (${c.id})</h3>
    <div class="preview-doc">${html}</div>
    <div class="form-actions">
      <button class="btn btn-primary" id="btnImpContrato">🖨️ Imprimir</button>
      <button class="btn btn-secondary" id="btnPdfContrato">⬇️ Descargar PDF</button>
      <button class="btn btn-ghost" onclick="cerrarModal()">Cerrar</button>
    </div>`);
  $('btnImpContrato').onclick = () => imprimirDocumento(html);
  $('btnPdfContrato').onclick = () => descargarPDF(html, `contrato_${c.id}.pdf`);
}
function renderPlantilla(tpl, d) { return tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in d ? d[k] : m)); }

function abrirHistorial(id) {
  const c = getContrato(id); const v = vistaContrato(c);
  const pagos = (c.historial_pagos || []).slice().sort((a, b) => (b.anio - a.anio) || (b.mes - a.mes));
  const fact = (c.historial_facturas || []).slice().reverse();
  const tp = pagos.length ? `<table><thead><tr><th>Período</th><th>Pagó</th><th>Atraso</th><th>Alquiler</th><th>Interés</th><th>Comisión</th><th>Total</th></tr></thead><tbody>${pagos.map(p => `<tr><td>${p.periodo}</td><td>${p.fechaPago}</td><td>${p.diasAtraso}d</td><td>${fmt$(p.montoAlquiler)}</td><td>${fmt$dec(p.interes)}</td><td>${fmt$(p.comision)}</td><td><strong>${fmt$dec(p.total)}</strong></td></tr>`).join('')}</tbody></table>` : '<p class="muted">Sin pagos.</p>';
  const tf = fact.length ? `<table><thead><tr><th>N°</th><th>Período</th><th>Emisión</th><th>Total</th></tr></thead><tbody>${fact.map(f => `<tr><td>${f.numero}</td><td>${f.periodo}</td><td>${f.fechaEmision}</td><td>${fmt$dec(f.total)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Sin facturas.</p>';
  abrirModal(`<h3>📚 Historial · ${escapeHtml(v.inquilino_nombre)} (${c.id})</h3><h4>Pagos</h4><div class="tabla-wrap">${tp}</div><h4 style="margin-top:16px;">Facturas</h4><div class="tabla-wrap">${tf}</div><div class="form-actions" style="margin-top:14px;"><button class="btn btn-ghost" onclick="cerrarModal()">Cerrar</button></div>`);
}

function abrirConvenioDeuda(id) {
  const c = getContrato(id);
  const v = vistaContrato(c);
  const montoActual = c.monto_actual || c.monto_inicial || 0;

  abrirModal(`
    <h3>📄 Convenio de deuda · ${escapeHtml(v.inquilino_nombre)} (${c.id})</h3>
    <div class="form-grid">
      <label>Cantidad de meses adeudados
        <input type="number" id="convenioMeses" min="1" placeholder="Ej: 3">
      </label>
      <label>Cantidad de cuotas
        <input type="number" id="convenioCuotas" min="1" placeholder="Ej: 6">
      </label>
      <label>Vencimiento de primera cuota
        <input type="date" id="convenioFechaVenc">
      </label>
      <label>Monto Manual (opcional)
        <input type="number" id="convenioMontoManual" min="0" placeholder="Deja vacío para calcular automático">
      </label>
      <label>Intereses Extra
        <input type="number" id="convenioInteresesExtra" min="0" value="0">
      </label>
    </div>
    <div id="convenioPreview" style="margin-top:14px;"></div>
    <div class="form-actions" style="margin-top:14px;">
      <button class="btn btn-primary" id="btnVerConvenio">Ver convenio</button>
      <button class="btn btn-ghost" onclick="cerrarModal()">Cancelar</button>
    </div>
  `);
  const previewHandler = () => calcularConvenioPreview(c.id);
  $('convenioMeses').addEventListener('input', previewHandler);
  $('convenioCuotas').addEventListener('input', previewHandler);
  $('convenioFechaVenc').addEventListener('input', previewHandler);
  $('convenioMontoManual').addEventListener('input', previewHandler);
  $('convenioInteresesExtra').addEventListener('input', previewHandler);
  $('btnVerConvenio').onclick = () => {
    const meses = parseInt($('convenioMeses')?.value) || 0;
    const cuotas = parseInt($('convenioCuotas')?.value) || 0;
    const fechaVenc = $('convenioFechaVenc')?.value;
    if (!meses || !cuotas || !fechaVenc) { toast('Completá todos los campos antes de generar el convenio.', 'error'); return; }
    const montoManualRaw = parseFloat($('convenioMontoManual')?.value);
    const interesesExtra = parseFloat($('convenioInteresesExtra')?.value) || 0;
    const datos = Object.assign(calcularConvenio(c, meses, cuotas, fechaVenc, montoManualRaw, interesesExtra), { meses, cuotas });
    abrirVistaConvenio(c, datos);
  };
}

function calcularConvenio(c, meses, cuotas, fechaVenc, montoManual, interesesExtra = 0) {
  const montoActual = c.monto_actual || c.monto_inicial || 0;
  const base = (!isNaN(montoManual) && montoManual > 0) ? montoManual : montoActual * meses;
  const deudaTotal = base + (interesesExtra || 0);
  const valorCuota = Math.ceil(deudaTotal / cuotas);
  const fv = new Date(fechaVenc + 'T00:00:00');
  const fechas = Array.from({ length: cuotas }, (_, i) => {
    const f = new Date(fv.getFullYear(), fv.getMonth() + i, fv.getDate());
    return f;
  });
  return { montoActual, capitalBase: base, interesesExtra: interesesExtra || 0, deudaTotal, valorCuota, fechas };
}

function calcularConvenioPreview(id) {
  const c = getContrato(id);
  const meses = parseInt($('convenioMeses')?.value) || 0;
  const cuotas = parseInt($('convenioCuotas')?.value) || 0;
  const fechaVenc = $('convenioFechaVenc')?.value;
  const prev = $('convenioPreview');
  if (!prev) return;

  if (!meses || !cuotas || !fechaVenc) { prev.innerHTML = ''; return; }

  const montoManualRaw = parseFloat($('convenioMontoManual')?.value);
  const interesesExtra = parseFloat($('convenioInteresesExtra')?.value) || 0;
  const { montoActual, deudaTotal: deudaBase, valorCuota, fechas } = calcularConvenio(c, meses, cuotas, fechaVenc, montoManualRaw, interesesExtra);
  const deudaTotal = deudaBase;

  const cuotasHtml = fechas.map((f, i) =>
    `<tr><td>${i + 1}</td><td>${fmtDMY(f)}</td><td>${fmt$(valorCuota)}</td></tr>`
  ).join('');

  const descripDeuda = !isNaN(montoManualRaw) && montoManualRaw > 0
    ? `${fmt$(montoManualRaw)} (monto manual)${interesesExtra ? ` + ${fmt$(interesesExtra)} intereses` : ''}`
    : `${meses} mes${meses > 1 ? 'es' : ''} × ${fmt$(montoActual)}${interesesExtra ? ` + ${fmt$(interesesExtra)} intereses` : ''}`;

  prev.innerHTML = `
    <p><strong>Deuda total estimada:</strong> ${fmt$(deudaTotal)} (${descripDeuda})</p>
    <p><strong>Cuota mensual:</strong> ${fmt$(valorCuota)}</p>
    <div class="tabla-wrap"><table>
      <thead><tr><th>Cuota</th><th>Vencimiento</th><th>Importe</th></tr></thead>
      <tbody>${cuotasHtml}</tbody>
    </table></div>
  `;
}

/* ============ FASE 3 · TEMPLATE CONVENIO DE DEUDA ============ */
function templateConvenio(c, datos) {
  const v = vistaContrato(c);

  // --- NUEVA HERRAMIENTA: Formateador de DNI con puntos ---
  const fmtDNI = (dni) => {
    if (!dni || dni === '—') return '—';
    const num = String(dni).replace(/\D/g, ''); // Extrae solo los números
    // Si tiene números, le pone los puntos. Si era texto (ej: "En trámite"), lo deja igual.
    return num ? num.replace(/\B(?=(\d{3})+(?!\d))/g, ".") : escapeHtml(dni);
  };

  // Garantes formateados para el texto legal (ahora usando fmtDNI)
  const garantesArr = Array.isArray(c.garantes) ? c.garantes.filter(g => g && g.nombre) : [];
  const garantesTexto = garantesArr.length
    ? garantesArr.map(g => `<strong>${escapeHtml(g.nombre)}</strong>${g.dni ? `, D.N.I. N° ${fmtDNI(g.dni)}` : ''}`).join('; ')
    : 'sin garantes constituidos';

  const filasTabla = datos.fechas.map((f, i) => `
    <tr>
      <td style="text-align:center;">${i + 1}</td>
      <td style="text-align:center;">${fmtDMY(f)}</td>
      <td style="text-align:right;">${fmt$(datos.valorCuota)}</td>
    </tr>`).join('');

  const deudaLetras = numeroALetras(datos.deudaTotal);
  const cuotaLetras = numeroALetras(datos.valorCuota);
  const fechaDoc = fechaFirmaLetras(hoy());

  // Desglose para cláusula PRIMERA
  const capitalLetras = numeroALetras(datos.capitalBase);
  const interesesLetras = datos.interesesExtra > 0 ? numeroALetras(datos.interesesExtra) : '';
  const desgloseDeuda = datos.interesesExtra > 0
    ? ` La suma indicada se compone de: capital adeudado en concepto de cánones locativos de pesos <strong>${capitalLetras.toUpperCase()} (${fmt$(datos.capitalBase)})</strong>, más intereses punitorios/compensatorios acordados por las partes de pesos <strong>${interesesLetras.toUpperCase()} (${fmt$(datos.interesesExtra)})</strong>.`
    : '';

  return `
<style>
  #convenio {
    font-family: 'Times New Roman', serif;
    font-size: 12pt;
    line-height: 1.6;
    color: #000;
    max-width: 820px;
    margin: 0 auto;
    padding: 40px;
    text-align: justify;
  }
  #convenio h1 {
    text-align: center;
    font-size: 14pt;
    font-weight: bold;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 6px;
  }
  #convenio .subtitulo {
    text-align: center;
    font-size: 11pt;
    margin-bottom: 28px;
    color: #333;
  }
  #convenio .clausula {
    margin-bottom: 14px;
    text-indent: 2em;
  }
  #convenio .clausula-titulo {
    font-weight: bold;
    text-decoration: underline;
  }
  #convenio table.plan {
    width: 100%;
    border-collapse: collapse;
    margin: 18px 0;
    font-size: 11pt;
  }
  /* --- ESTAS LÍNEAS ARREGLAN EL SALTO DE PÁGINA --- */
  #convenio table.plan thead, 
  #convenio table.plan tfoot {
    display: table-row-group;
  }
  #convenio table.plan tr {
    page-break-inside: avoid;
  }
  /* ------------------------------------------------- */
  #convenio table.plan th {
    background: #f0f0f0;
    border: 1px solid #555;
    padding: 6px 10px;
    text-align: center;
  }
  #convenio table.plan td {
    border: 1px solid #555;
    padding: 6px 10px;
  }
  #convenio table.plan tfoot td {
    font-weight: bold;
    background: #f0f0f0;
    border: 1px solid #555;
    padding: 6px 10px;
  }
  #convenio .firmas {
    margin-top: 70px;
    display: flex;
    justify-content: space-around;
    text-align: center;
    font-size: 10pt;
    flex-wrap: wrap;
    gap: 20px;
  }
  #convenio .firma {
    min-width: 180px;
    border-top: 1px solid #000;
    padding-top: 6px;
  }
  #convenio .sello {
    margin-top: 40px;
    border-top: 1px dashed #aaa;
    padding-top: 12px;
    font-size: 10pt;
    text-align: center;
    color: #555;
  }
</style>
</style>
<div id="convenio">
  <h1>Convenio de Reconocimiento de Deuda<br>y Plan de Pagos</h1>
  <p class="subtitulo">Locación · Inmueble sito en ${escapeHtml(v.propiedad_dir)}</p>

  <p class="clausula">En la ciudad de <strong>${CONFIG.ciudad}</strong>, Provincia de <strong>${CONFIG.provincia}</strong>,
  a los ${fechaDoc}, comparecen voluntariamente:</p>

  <p class="clausula"><span class="clausula-titulo">EL LOCADOR:</span>
  <strong>${escapeHtml(v.propietario_nombre)}</strong>, D.N.I. N° ${fmtDNI(v.propietario_dni)},
  con domicilio constituido a los efectos de este instrumento en ${CONFIG.domicilio_pago},
  en adelante <strong>"EL ACREEDOR"</strong>; y</p>

  <p class="clausula"><span class="clausula-titulo">EL LOCATARIO:</span>
  <strong>${escapeHtml(v.inquilino_nombre)}</strong>, D.N.I. N° ${fmtDNI(v.inquilino_dni)},
  con domicilio legal en el inmueble objeto del contrato de locación, sito en
  <strong>${escapeHtml(v.propiedad_dir)}</strong>, en adelante <strong>"EL DEUDOR"</strong>;
  y en su calidad de fiadores solidarios y principales pagadores (arts. 1584 y ss. CCyC):
  ${garantesTexto}; todos mayores de edad y hábiles para contratar, convienen en celebrar
  el presente Convenio de Reconocimiento de Deuda y Plan de Pagos, conforme a las
  siguientes cláusulas:</p>

  <p class="clausula"><span class="clausula-titulo">PRIMERA: RECONOCIMIENTO DE DEUDA.</span>
  EL DEUDOR reconoce deber y adeudar a EL ACREEDOR, libre y espontáneamente, sin reserva
  ni condición alguna, la suma total de pesos
  <strong>${deudaLetras.toUpperCase()} (${fmt$(datos.deudaTotal)})</strong>,
  en concepto de cánones locativos correspondientes a
  <strong>${datos.meses} (${numeroALetras(datos.meses)}) mes${datos.meses > 1 ? 'es' : ''}</strong>
de locación del inmueble antes individualizado,
  conforme al detalle de períodos adeudados que las partes declaran conocer y aceptar.${desgloseDeuda}
  EL DEUDOR renuncia expresamente a oponer cualquier defensa o excepción que contradiga
  el presente reconocimiento.</p>

  <p class="clausula"><span class="clausula-titulo">SEGUNDA: PLAN DE PAGOS.</span>
  Las partes acuerdan que la suma reconocida en la cláusula anterior será cancelada
  mediante el pago de <strong>${datos.cuotas} (${numeroALetras(datos.cuotas)}) cuota${datos.cuotas > 1 ? 's' : ''} mensuales y consecutivas</strong>,
  de pesos <strong>${cuotaLetras.toUpperCase()} (${fmt$(datos.valorCuota)})</strong> cada una,
  con vencimiento en las fechas que se detallan a continuación. Los pagos deberán
  efectuarse en ${CONFIG.domicilio_pago}, o mediante los medios de pago que
  acuerden las partes por escrito:</p>

  <table class="plan">
    <thead>
      <tr>
        <th style="width:12%">Cuota N°</th>
        <th style="width:44%">Fecha de vencimiento</th>
        <th style="width:44%">Importe</th>
      </tr>
    </thead>
    <tbody>
      ${filasTabla}
    </tbody>
    <tfoot>
      <tr>
        <td colspan="2" style="text-align:right;">TOTAL CONVENIDO</td>
        <td style="text-align:right;">${fmt$(datos.valorCuota * datos.cuotas)}</td>
      </tr>
    </tfoot>
  </table>

  <p class="clausula"><span class="clausula-titulo">TERCERA: MORA AUTOMÁTICA E INTERESES PUNITORIOS.</span>
  La mora en el pago de cualquiera de las cuotas pactadas se producirá de pleno derecho,
  en forma automática, por el mero vencimiento del plazo, sin necesidad de interpelación
  judicial ni extrajudicial previa, conforme lo establecido en el artículo 886 del
  Código Civil y Comercial de la Nación. Producida la mora, la cuota impaga devengará
  un interés punitorio del <strong>uno por ciento (1%) diario</strong> sobre el capital
  adeudado, calculado desde la fecha de vencimiento de cada cuota hasta la de su efectivo
  e íntegro pago, sin perjuicio de las demás consecuencias legales del incumplimiento.
  Dicha tasa fue acordada libremente por las partes y resulta proporcional a los usos y
  costumbres del mercado locativo.</p>

  <p class="clausula"><span class="clausula-titulo">CUARTA: CADUCIDAD DE PLAZOS.</span>
  El incumplimiento de <strong>dos (2) cuotas consecutivas o alternadas</strong>
  del presente plan de pagos producirá automáticamente la caducidad de todos los
  plazos acordados, tornándose exigible de manera inmediata el total del capital
  reconocido que se encontrase pendiente de pago, con más los intereses moratorios
  devengados hasta la fecha de efectivo pago. En dicho supuesto, EL ACREEDOR queda
  facultado para reclamar judicialmente la totalidad de la deuda sin necesidad de
  interpelación adicional alguna, con más las costas y honorarios del proceso.</p>

  <p class="clausula"><span class="clausula-titulo">QUINTA: CONTINUIDAD DE OBLIGACIONES LOCATIVAS.</span>
  El presente convenio no implica novación del contrato de locación vigente,
  ni suspende las obligaciones corrientes del LOCATARIO. Los cánones locativos
  futuros deberán ser abonados en las fechas pactadas en el contrato de locación,
  de manera independiente y adicional a las cuotas del presente plan. El incumplimiento
  de tales obligaciones dará lugar a las acciones legales que correspondan, incluyendo
  la ejecución del presente título.</p>

  <p class="clausula"><span class="clausula-titulo">SEXTA: DOMICILIOS Y JURISDICCIÓN.</span>
  Las partes constituyen domicilios a los efectos de este instrumento en los indicados
  precedentemente y se someten a la jurisdicción de los Tribunales Ordinarios de la
  ciudad de <strong>${CONFIG.ciudad}</strong>, Provincia de <strong>${CONFIG.provincia}</strong>,
  con renuncia expresa a cualquier otro fuero o jurisdicción que pudiera corresponderles.
  Se labran <strong>tres (3) ejemplares de igual tenor y a un solo efecto</strong>,
  suscribiéndose el presente en ${CONFIG.ciudad}, a los ${fechaDoc}.</p>

  <div class="firmas">
    <div class="firma">
      ${escapeHtml(v.propietario_nombre)}<br>
      D.N.I. ${fmtDNI(v.propietario_dni)}<br>
      <strong>ACREEDOR / LOCADOR</strong>
    </div>
    <div class="firma">
      ${escapeHtml(v.inquilino_nombre)}<br>
      D.N.I. ${fmtDNI(v.inquilino_dni)}<br>
      <strong>DEUDOR / LOCATARIO</strong>
    </div>
    ${garantesArr.map(g => `
    <div class="firma">
      ${escapeHtml(g.nombre)}<br>
      ${g.dni ? 'D.N.I. ' + fmtDNI(g.dni) + '<br>' : ''}
      <strong>FIADOR SOLIDARIO</strong>
    </div>`).join('')}
  </div>

  <div class="sello">
    Certificado y gestionado por: <strong>${INMOBILIARIA.nombre}</strong> — ${INMOBILIARIA.direccion} — ${INMOBILIARIA.telefono}
  </div>
</div>`;
}

function abrirVistaConvenio(c, datos) {
  const v = vistaContrato(c);
  const html = templateConvenio(c, datos);
  const dniInq = normDni(v.inquilino_dni) || c.id;
  abrirModal(`
    <h3>📄 Convenio de Deuda · ${escapeHtml(v.inquilino_nombre)} (${c.id})</h3>
    <div class="preview-doc">${html}</div>
    <div class="form-actions">
      <button class="btn btn-primary" id="btnImpConvenio">🖨️ Imprimir</button>
      <button class="btn btn-secondary" id="btnPdfConvenio">⬇️ Descargar PDF</button>
      <button class="btn btn-ghost" onclick="cerrarModal()">Cerrar</button>
    </div>`);
  $('btnImpConvenio').onclick = () => imprimirDocumento(html);
  $('btnPdfConvenio').onclick = () => descargarPDF(html, `convenio_${dniInq}_${fmtISO(hoy())}.pdf`);
}

function editarContrato(id) {
  const c = getContrato(id);
  resetFormContrato();
  $('contratoId').value = c.id;
  $('tipoContrato').value = esPrestamo(c) ? 'Prestamo' : 'Alquiler';
  actualizarTipoFormulario();
  $('montoInicial').value = c.monto_inicial;
  const fi = parseDMY(c.fecha_inicio); $('fechaInicio').value = fi ? fmtISO(fi) : '';
  if (esPrestamo(c)) {
    $('prestamistaNombre').value = c.prestamista_nombre || ''; $('prestamistaDni').value = c.prestamista_dni || '';
    $('prestatarioNombre').value = c.prestatario_nombre || ''; $('prestatarioDni').value = c.prestatario_dni || '';
    $('prestObjeto').value = c.objeto || ''; $('condicionesPrestamo').value = c.condiciones_prestamo || '';
    const ff = parseDMY(c.fecha_fin); $('fechaFinPrestamo').value = ff ? fmtISO(ff) : '';
  } else {
    poblarSelectsContrato(c.id_propiedad);
    $('contratoPropiedad').value = c.id_propiedad; $('contratoInquilino').value = c.id_inquilino; actualizarPropietarioDerivado();
    $('duracionMeses').value = c.duracion_meses; $('frecuenciaAjuste').value = c.frecuencia_ajuste; $('tipoAjuste').value = c.tipo_ajuste || 'Porcentaje';
    $('diaGracia').value = diaGraciaDe(c); $('tasaInteres').value = c.tasa_interes_diaria;
    $('comision').value = c.comision_inmobiliaria; $('honorariosPct').value = c.honorarios_pct;
    $('deposito').value = c.deposito_garantia || '';
    cargarGarantesEnDOM(c.garantes || []);
  }
  $('btnGuardarContrato').textContent = 'Guardar cambios'; $('btnCancelarEdicion').style.display = '';
  actualizarLiveCalc(); $('seccionGenerador').scrollIntoView({ behavior: 'smooth' });
}

// RENOVAR: precarga el generador con los datos del contrato anterior.
function renovarContrato(id) {
  const c = getContrato(id); const v = vistaContrato(c);
  resetFormContrato();
  $('renuevaDeId').value = c.id; $('tipoContrato').value = 'Alquiler'; actualizarTipoFormulario();
  poblarSelectsContrato(c.id_propiedad);
  $('contratoPropiedad').value = c.id_propiedad; $('contratoInquilino').value = c.id_inquilino; actualizarPropietarioDerivado();
  $('frecuenciaAjuste').value = c.frecuencia_ajuste; $('diaGracia').value = diaGraciaDe(c);
  $('tasaInteres').value = c.tasa_interes_diaria; $('comision').value = c.comision_inmobiliaria; $('honorariosPct').value = c.honorarios_pct;
  $('deposito').value = c.deposito_garantia || '';
  cargarGarantesEnDOM(c.garantes || []);
  const fin = parseDMY(c.fecha_fin); $('fechaInicio').value = fin ? fmtISO(fin) : fmtISO(hoy());
  $('duracionMeses').value = c.duracion_meses; $('montoInicial').value = c.monto_actual;
  $('btnGuardarContrato').textContent = '🔄 Confirmar renovación'; $('btnCancelarEdicion').style.display = '';
  $('renovacionAviso').style.display = ''; $('renovacionAviso').innerHTML = `<div class="aviso-renov">🔄 <strong>Renovando</strong> ${c.id} · ${escapeHtml(v.inquilino_nombre)} (${escapeHtml(v.propiedad_dir)}). Actualizá <strong>fecha de inicio, duración y monto</strong>. Se crea un contrato nuevo (suma honorarios) y el anterior queda <em>Renovado</em>.</div>`;
  actualizarLiveCalc(); $('seccionGenerador').scrollIntoView({ behavior: 'smooth' });
}

function eliminarContrato(id) {
  const c = getContrato(id); const v = vistaContrato(c);
  if (!confirm(`¿Eliminar el contrato ${c.id} de ${v.inquilino_nombre}? No se puede deshacer.`)) return;
  DB.contratos = DB.contratos.filter(x => x.id !== id);
  // si era una renovación, "desmarcar" el anterior
  DB.contratos.forEach(x => { if (x.renovado_por === id) { x.renovado = false; x.estado = 'Vigente'; x.renovado_por = null; } });
  recalcEstados(); guardar(); renderTodo(); toast('Contrato eliminado', 'ok');
}

/* ---- RESCISIÓN (dos modalidades) ---- */
function abrirRescindir(id) {
  const c = getContrato(id); const v = vistaContrato(c);
  abrirModal(`<h3>🛑 Rescindir contrato · ${escapeHtml(v.inquilino_nombre)} (${c.id})</h3>
    <div class="resc-tabs">
      <button class="btn btn-sm btn-secondary" id="tabCausa">⚖️ Por causa (incumplimiento)</button>
      <button class="btn btn-sm btn-ghost" id="tabVol">🚪 Voluntaria (Art. 1221)</button>
    </div>
    <div id="panelResc"></div>`);
  const sel = (modo) => {
    $('tabCausa').className = 'btn btn-sm ' + (modo === 'causa' ? 'btn-secondary' : 'btn-ghost');
    $('tabVol').className = 'btn btn-sm ' + (modo === 'vol' ? 'btn-secondary' : 'btn-ghost');
  };
  $('tabCausa').onclick = () => { sel('causa'); panelRescisionCausa(c, v); };
  $('tabVol').onclick = () => { sel('vol'); panelRescisionVoluntaria(c, v); };
  sel('causa'); panelRescisionCausa(c, v);
}

// Tabla HTML del desglose de deuda pendiente.
function tablaDeuda(d) {
  if (!d.detalle.length) return '<p class="muted">No hay meses impagos a la fecha de corte.</p>';
  return `<table class="resc-tabla"><thead><tr><th>Período</th><th>Días mora</th><th>Alquiler</th><th>Interés</th></tr></thead>
    <tbody>${d.detalle.map(m => `<tr><td>${m.periodo}</td><td>${m.dias}</td><td>${fmt$(m.monto)}</td><td>${fmt$dec(m.interes)}</td></tr>`).join('')}
    <tr style="font-weight:bold;"><td>Totales (${d.meses} meses)</td><td></td><td>${fmt$(d.totalAlquiler)}</td><td>${fmt$dec(d.totalInteres)}</td></tr></tbody></table>`;
}

/* OPCIÓN 1: por causa específica */
function panelRescisionCausa(c, v) {
  $('panelResc').innerHTML = `
    <div class="form-grid">
      <div class="field"><label>Fecha de rescisión</label><input type="date" id="rcFecha" value="${fmtISO(hoy())}"></div>
      <div class="field"><label>Motivo</label><select id="rcMotivo">
        <option>Falta de pago</option><option>Uso indebido del inmueble</option>
        <option>Subarrendamiento no autorizado</option><option>Incumplimiento de cláusulas</option><option value="Otro">Otro</option></select></div>
      <div class="field field-wide" id="rcOtroWrap" style="display:none;"><label>Detalle del motivo</label><input type="text" id="rcOtro" placeholder="Especificar"></div>
    </div>
    <div id="rcDeuda"></div>
    <p class="muted">⚖️ No aplica la penalidad del 10%. Los daños y perjuicios por la causal se canalizan por la vía judicial. Se muestra solo el saldo de alquiler e intereses pendientes.</p>
    <div class="form-actions"><button class="btn btn-danger" id="rcOk">Confirmar rescisión por causa</button><button class="btn btn-ghost" onclick="cerrarModal()">Cancelar</button></div>`;
  const recalc = () => {
    const fc = parseISO($('rcFecha').value) || hoy();
    const d = deudaPendiente(c, fc);
    $('rcDeuda').innerHTML = `<h4>Saldo adeudado al ${fmtDMY(fc)}</h4>${tablaDeuda(d)}
      <div class="modal-resumen"><div><span>Deuda de alquiler</span><strong>${fmt$(d.totalAlquiler)}</strong></div>
      <div><span>Intereses moratorios</span><strong>${fmt$dec(d.totalInteres)}</strong></div>
      <div><span>TOTAL ADEUDADO</span><strong>${fmt$dec(d.total)}</strong></div></div>`;
    return { fc, d };
  };
  $('rcMotivo').onchange = () => { $('rcOtroWrap').style.display = $('rcMotivo').value === 'Otro' ? '' : 'none'; };
  $('rcFecha').onchange = recalc; recalc(); aplicarTooltips();
  $('rcOk').onclick = () => {
    const { fc, d } = recalc();
    let motivo = $('rcMotivo').value; if (motivo === 'Otro') motivo = $('rcOtro').value.trim() || 'Otro';
    const datosDoc = {
      ciudad: CONFIG.ciudad, inquilino: v.inquilino_nombre, locador: v.propietario_nombre, propiedad: v.propiedad_dir,
      fecha_rescision: fmtDMY(fc), motivo,
      deuda_alquiler: fmt$(d.totalAlquiler), intereses_pendientes: fmt$dec(d.totalInteres), total_adeudado: fmt$dec(d.total)
    };
    c.rescindido = true; c.estado = 'Rescindido por causa';
    c.rescision = { tipo: 'causa', titulo: 'Rescindido por causa', fecha: fmtDMY(fc), motivo, deuda_alquiler: d.totalAlquiler, intereses: d.totalInteres, total: d.total, plantilla: 'causa', doc: datosDoc };
    recalcEstados(); guardar(); renderTodo();
    imprimirDocumento(renderPlantilla(PLANTILLA_RESCISION_CAUSA, datosDoc));
    toast(`🛑 Contrato ${c.id} rescindido por causa (${motivo})`, 'ok');
  };
}

/* OPCIÓN 2: voluntaria (Art. 1221) */
function panelRescisionVoluntaria(c, v) {
  $('panelResc').innerHTML = `
    <div class="form-grid">
      <div class="field"><label>Fecha de notificación</label><input type="date" id="rvNotif" value="${fmtISO(hoy())}"></div>
      <div class="field"><label>Fecha efectiva (desocupa)</label><input type="date" id="rvEfectiva" value="${fmtISO(hoy())}"></div>
      <div class="field"><label>% de penalidad</label><input type="number" id="rvPct" step="any" min="0" value="10"></div>
    </div>
    <div id="rvCalc"></div>
    <div class="form-actions"><button class="btn btn-danger" id="rvOk">Confirmar rescisión voluntaria</button><button class="btn btn-ghost" onclick="cerrarModal()">Cancelar</button></div>`;
  const recalc = () => {
    const efectiva = parseISO($('rvEfectiva').value), notif = parseISO($('rvNotif').value);
    const pct = parseFloat($('rvPct').value) || 0;
    const fin = parseDMY(c.fecha_fin);
    const mr = mesesRestantesCeil(efectiva, fin);
    const canon = mr.computados * c.monto_actual;
    const penalidad = (pct / 100) * canon;
    const d = deudaPendiente(c, efectiva || hoy());
    const total = penalidad + d.total;
    $('rvCalc').innerHTML = `
      <p class="resc-paso"><strong>Paso 1.</strong> Quedan <strong>${mr.meses} meses y ${mr.dias} días</strong> hasta ${fmtDMY(fin)} → se computan <strong>${mr.computados} meses completos</strong> (enteros e indivisibles).</p>
      <table class="resc-tabla"><tbody>
        <tr><td>Meses restantes computable</td><td style="text-align:right;"><strong>${mr.computados} meses</strong></td></tr>
        <tr><td>Canon futuro (${mr.computados} × ${fmt$(c.monto_actual)})</td><td style="text-align:right;">${fmt$(canon)}</td></tr>
        <tr><td>Penalidad (${pct}% del canon futuro)</td><td style="text-align:right;">${fmt$dec(penalidad)}</td></tr>
        <tr><td>Deuda de alquiler pendiente</td><td style="text-align:right;">${fmt$(d.totalAlquiler)}</td></tr>
        <tr><td>Intereses moratorios pendientes</td><td style="text-align:right;">${fmt$dec(d.totalInteres)}</td></tr>
        <tr style="font-weight:bold; font-size:1.05em;"><td>TOTAL A ABONAR</td><td style="text-align:right;">${fmt$dec(total)}</td></tr>
      </tbody></table>
      ${d.detalle.length ? '<details><summary>Ver desglose de la deuda</summary>' + tablaDeuda(d) + '</details>' : ''}`;
    return { efectiva, notif, pct, fin, mr, canon, penalidad, d, total };
  };
  ['rvNotif', 'rvEfectiva', 'rvPct'].forEach(id => $(id).oninput = recalc); recalc(); aplicarTooltips();
  $('rvOk').onclick = () => {
    const r = recalc();
    if (!r.efectiva || !r.notif) { toast('Completá las fechas', 'error'); return; }
    if (diffDias(r.notif, r.efectiva) < 0) { toast('La fecha efectiva debe ser ≥ la de notificación', 'error'); return; }
    const datosDoc = {
      ciudad: CONFIG.ciudad, inquilino: v.inquilino_nombre, locador: v.propietario_nombre, propiedad: v.propiedad_dir,
      fecha_notificacion: fmtDMY(r.notif), fecha_efectiva: fmtDMY(r.efectiva),
      meses_restantes: r.mr.computados, canon_futuro: fmt$(r.canon), porcentaje_penalidad: r.pct,
      penalidad: fmt$dec(r.penalidad), deuda_pendiente: fmt$dec(r.d.total), total_a_abonar: fmt$dec(r.total)
    };
    c.rescindido = true; c.estado = 'Rescindido por voluntad del inquilino';
    c.rescision = { tipo: 'voluntaria', titulo: 'Rescindido por voluntad del inquilino', fecha: fmtDMY(r.efectiva), meses_restantes: r.mr.computados, canon_futuro: r.canon, penalidad: r.penalidad, deuda: r.d.total, total: r.total, plantilla: 'voluntaria', doc: datosDoc };
    recalcEstados(); guardar(); renderTodo();
    imprimirDocumento(renderPlantilla(PLANTILLA_RESCISION_VOLUNTARIA, datosDoc));
    toast(`🛑 Contrato ${c.id} rescindido (voluntaria) · Total ${fmt$dec(r.total)}`, 'ok');
  };
}

// Reimprime el documento de rescisión ya generado.
function reimprimirRescision(id) {
  const c = getContrato(id);
  if (!c.rescision || !c.rescision.doc) { toast('No hay documento de rescisión', 'error'); return; }
  const tpl = c.rescision.plantilla === 'voluntaria' ? PLANTILLA_RESCISION_VOLUNTARIA : PLANTILLA_RESCISION_CAUSA;
  imprimirDocumento(renderPlantilla(tpl, c.rescision.doc));
}

/* ============ 9. ENTIDADES: ALTA POR FORMULARIO ============ */
function initFormsEntidades() {
  $('formPropietario').addEventListener('submit', e => {
    e.preventDefault();
    const nombre = $('propNombre').value.trim(), dni = $('propDni').value.trim();
    if (!nombre || !dni) { toast('Nombre y DNI obligatorios', 'error'); return; }
    const dup = DB.propietarios.find(x => normDni(x.dni_cuit) === normDni(dni));
    if (dup) { toast(`Ya existe ese propietario (${dup.id}). Se reutiliza.`, 'error'); }
    upsertPropietario({ nombre, dni, tel: $('propTel').value.trim(), email: $('propEmail').value.trim() });
    guardar(); $('formPropietario').reset(); renderTodo(); toast('Propietario guardado', 'ok');
  });
  $('formInquilino').addEventListener('submit', e => {
    e.preventDefault();
    const nombre = $('inqNombre').value.trim(), dni = $('inqDni').value.trim();
    if (!nombre || !dni) { toast('Nombre y DNI obligatorios', 'error'); return; }
    const dup = DB.inquilinos.find(x => normDni(x.dni_cuit) === normDni(dni));
    if (dup) { toast(`Ya existe ese inquilino (${dup.id}). Se reutiliza.`, 'error'); }
    upsertInquilino({ nombre, dni, tel: $('inqTel').value.trim(), email: $('inqEmail').value.trim() });
    guardar(); $('formInquilino').reset(); renderTodo(); toast('Inquilino guardado', 'ok');
  });
  $('formPropiedad').addEventListener('submit', e => {
    e.preventDefault();
    const idDue = $('propiedadDueno').value, dir = $('propiedadDir').value.trim();
    if (!idDue) { toast('Elegí el propietario', 'error'); return; }
    if (!dir) { toast('Falta la dirección', 'error'); return; }
    crearOReusarPropiedad({ id_propietario: idDue, direccion: dir, tipo: $('propiedadTipo').value, comodidades: $('propiedadComod').value.trim() });
    guardar(); $('formPropiedad').reset(); renderTodo(); toast('Propiedad guardada (Disponible)', 'ok');
  });
}

/* ============ INGRESOS MANUALES (alta) ============ */
function calcNetoIngreso(bruto, tipo, valor) { return tipo === 'pct' ? bruto * (valor / 100) : valor; }
function initFormIngreso() {
  $('ingFecha').value = fmtISO(hoy());
  const live = () => { $('ingNeto').textContent = fmt$(calcNetoIngreso(parseFloat($('ingBruto').value) || 0, $('ingComisionTipo').value, parseFloat($('ingComisionValor').value) || 0)); };
  ['ingBruto', 'ingComisionValor', 'ingComisionTipo'].forEach(id => $(id).addEventListener('input', live)); live();
  $('formIngreso').addEventListener('submit', e => {
    e.preventDefault();
    const bruto = parseFloat($('ingBruto').value), valor = parseFloat($('ingComisionValor').value), fi = parseISO($('ingFecha').value);
    if (!(bruto >= 0) || !(valor >= 0) || !fi) { toast('Datos inválidos', 'error'); return; }
    const tipo = $('ingComisionTipo').value;
    DB.ingresos.push({ id: 'i' + Date.now(), cliente: $('ingCliente').value.trim(), bruto, tipo, valor, neto: calcNetoIngreso(bruto, tipo, valor), fecha: fmtDMY(fi) });
    guardar(); $('formIngreso').reset(); $('ingFecha').value = fmtISO(hoy()); live(); renderIngresos();
    $('balanceMes').value = fi.getMonth(); $('balanceAnio').value = fi.getFullYear(); renderBalance(); toast('Ingreso registrado', 'ok');
  });
}

/* ============ 9b. MANTENIMIENTO ============ */

function validarMantenimiento(data) {
  const errs = [];
  if (!data.id_propiedad) errs.push('Seleccioná una propiedad');
  if (!data.fecha) errs.push('La fecha es obligatoria');
  if (!data.categoria) errs.push('Seleccioná una categoría');
  if (!['Pendiente', 'En curso', 'Resuelto'].includes(data.estado)) errs.push('Estado inválido');
  if (data.costo < 0) errs.push('El costo no puede ser negativo');
  return errs;
}

function guardarMantenimiento(data) {
  const errs = validarMantenimiento(data);
  if (errs.length) { toast(errs[0], 'error'); return false; }
  const idx = DB.mantenimientos.findIndex(m => m.id === data.id);
  if (idx >= 0) {
    DB.mantenimientos[idx] = data;
  } else {
    DB.mantenimientos.push(Object.assign({ id: 'M' + Date.now() }, data));
  }
  guardar();
  return true;
}

function renderMantenimientos(filtroPropiedad) {
  const tbody = $('tablaMantBody');
  if (!tbody) return;

  const busq = ($('mantBusqueda') && $('mantBusqueda').value.trim()) || '';
  const filtEst = ($('mantFiltroEstado') && $('mantFiltroEstado').value) || '';
  const filtCat = ($('mantFiltroCategoria') && $('mantFiltroCategoria').value) || '';

  let lista = DB.mantenimientos.slice();

  if (filtroPropiedad) lista = lista.filter(m => m.id_propiedad === filtroPropiedad);
  if (filtEst) lista = lista.filter(m => m.estado === filtEst);
  if (filtCat) lista = lista.filter(m => m.categoria === filtCat);
  if (busq) {
    const q = normalizar(busq);
    lista = lista.filter(m => {
      const prop = getPropiedad(m.id_propiedad);
      return normalizar(prop ? prop.direccion : '').includes(q) || normalizar(m.descripcion).includes(q);
    });
  }

  lista.sort((a, b) => (b.fecha || '').localeCompare(a.fecha || ''));

  const totalFiltrado = lista.reduce((s, m) => s + (Number(m.costo) || 0), 0);
  const mantTotalEl = $('mantTotal');
  if (mantTotalEl) mantTotalEl.textContent = fmt$dec(totalFiltrado);

  const contadorEl = $('mantenimientoContador');
  if (contadorEl) contadorEl.textContent = `${DB.mantenimientos.length} registro(s)`;

  if (!lista.length) {
    tbody.innerHTML = `<tr id="mantSinDatos"><td colspan="8" class="tabla-vacia">Sin registros de mantenimiento.</td></tr>`;
    return;
  }

  const clasePill = { Pendiente: 'pill-warn', 'En curso': 'pill-busy', Resuelto: 'pill-ok' };
  tbody.innerHTML = lista.map(m => {
    const prop = getPropiedad(m.id_propiedad);
    const dir = escapeHtml(prop ? prop.direccion : m.id_propiedad);
    const pill = clasePill[m.estado] || 'pill-busy';
    return `<tr>
      <td>${dir}</td>
      <td>${escapeHtml(m.fecha || '—')}</td>
      <td>${escapeHtml(m.categoria || '—')}</td>
      <td>${escapeHtml(m.descripcion || '—')}</td>
      <td>${fmt$dec(m.costo || 0)}</td>
      <td><span class="pill ${pill}">${escapeHtml(m.estado)}</span></td>
      <td>${escapeHtml(m.responsable || 'Propietario')}</td>
      <td>
        <button class="btn btn-sm btn-ghost" data-mant-edit="${m.id}" title="Editar">✏️</button>
        <button class="btn btn-sm btn-danger" data-mant-del="${m.id}" title="Eliminar">🗑️</button>
      </td>
    </tr>`;
  }).join('');

  tbody.querySelectorAll('[data-mant-edit]').forEach(b => b.onclick = () => cargarMantEnForm(b.dataset.mantEdit));
  tbody.querySelectorAll('[data-mant-del]').forEach(b => b.onclick = () => eliminarMantenimiento(b.dataset.mantDel));
}

function cargarMantEnForm(id) {
  const m = DB.mantenimientos.find(x => x.id === id);
  if (!m) return;
  $('mantPropiedad').value = m.id_propiedad;
  $('mantFecha').value = m.fecha || '';
  $('mantCategoria').value = m.categoria || '';
  $('mantCosto').value = m.costo != null ? m.costo : '';
  $('mantDescripcion').value = m.descripcion || '';
  $('mantEstado').value = m.estado || 'Pendiente';
  $('mantResponsable').value = m.responsable || 'Propietario';
  $('btnGuardarMant').textContent = '💾 Actualizar';
  $('btnCancelarMant').style.display = '';
  $('formMantenimiento').dataset.editId = id;
}

function eliminarMantenimiento(id) {
  if (!confirm('¿Eliminar este registro de mantenimiento?')) return;
  DB.mantenimientos = DB.mantenimientos.filter(m => m.id !== id);
  guardar(); renderMantenimientos(); toast('Registro eliminado', 'ok');
}

function poblarSelectMantPropiedad() {
  const sel = $('mantPropiedad');
  if (!sel) return;
  sel.innerHTML = `<option value="">— Seleccionar —</option>` +
    DB.propiedades.map(p => `<option value="${p.id}">${escapeHtml(p.direccion)} (${p.id})</option>`).join('');
}

function initMantenimiento() {
  const form = $('formMantenimiento');
  if (!form) return;

  $('mantFecha').value = fmtISO(hoy());
  poblarSelectMantPropiedad();

  ['mantBusqueda', 'mantFiltroEstado', 'mantFiltroCategoria'].forEach(id => {
    const el = $(id); if (el) el.addEventListener('input', () => renderMantenimientos());
  });

  $('btnCancelarMant').onclick = () => {
    form.reset();
    $('mantFecha').value = fmtISO(hoy());
    delete form.dataset.editId;
    $('btnGuardarMant').textContent = '➕ Registrar';
    $('btnCancelarMant').style.display = 'none';
    renderMantenimientos();
  };

  form.addEventListener('submit', e => {
    e.preventDefault();
    const editId = form.dataset.editId || null;
    const data = {
      id: editId || null,
      id_propiedad: $('mantPropiedad').value,
      fecha: $('mantFecha').value,
      categoria: $('mantCategoria').value,
      descripcion: $('mantDescripcion').value.trim(),
      costo: parseFloat($('mantCosto').value) || 0,
      estado: $('mantEstado').value,
      responsable: $('mantResponsable').value || 'Propietario'
    };
    if (!editId) delete data.id;
    if (!guardarMantenimiento(data)) return;
    form.reset();
    $('mantFecha').value = fmtISO(hoy());
    delete form.dataset.editId;
    $('btnGuardarMant').textContent = '➕ Registrar';
    $('btnCancelarMant').style.display = 'none';
    renderMantenimientos();
    toast(editId ? 'Mantenimiento actualizado' : 'Mantenimiento registrado', 'ok');
  });

  renderMantenimientos();
}

/* ============ 10. IMPORTAR / EXPORTAR ============ */
function exportarDatos() { descargar(new Blob([JSON.stringify(DB, null, 2)], { type: 'application/json' }), `backup_inmobiliaria_${fmtISO(hoy())}.json`); toast('Backup exportado', 'ok'); }
function descargar(blob, nombre) { const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); }
function descargarCsvEjemplo() {
  const csv = [
    'inquilino,dni,email_inquilino,locador,locador_dni,email_locador,propiedad,tipo,comodidades,fecha_inicio,fecha_fin,duracion_meses,monto_inicial,dia_gracia,tasa_interes_diaria,comision_inmobiliaria,frecuencia_ajuste,fecha_ultimo_ajuste',
    'Juan Pérez,30123456,juan@mail.com,Carlos Dueño,20111222,carlos@mail.com,Av. Corrientes 1234,Departamento,3 amb,01/01/2025,01/01/2027,24,300000,10,1,5,12,01/01/2025',
    'María Gómez,28987654,maria@mail.com,Carlos Dueño,20111222,carlos@mail.com,San Martín 500,Casa,4 amb cochera,15/03/2025,15/09/2026,18,250000,10,1,5,6,15/03/2025'
  ].join('\n');
  descargar(new Blob([csv], { type: 'text/csv' }), 'ejemplo_contratos.csv'); toast('CSV de ejemplo descargado', 'ok');
}
function importarArchivo(file) { const r = new FileReader(); r.onload = e => { file.name.toLowerCase().endsWith('.json') ? importarJSON(e.target.result) : importarCSV(e.target.result); }; r.readAsText(file); }
function normalizarPropietario(p) {
  return { id: p.id, nombre_completo: p.nombre_completo || p.nombre || '', dni_cuit: p.dni_cuit || p.cuit || p.dni || '', telefono: p.telefono || p.tel || '', email: p.email || '' };
}
function normalizarPropiedad(p) {
  return { id: p.id, id_propietario: p.id_propietario || p.propietario_id || '', direccion: p.direccion || '', tipo: p.tipo || 'Casa', comodidades: p.comodidades || '', estado: p.estado || 'Disponible' };
}
function normalizarInquilino(i) {
  return { id: i.id, nombre_completo: i.nombre_completo || i.nombre || '', dni_cuit: i.dni_cuit || i.cuit || i.dni || '', telefono: i.telefono || i.tel || '', email: i.email || '' };
}
function importarJSON(txt) {
  let d; try { d = JSON.parse(txt); } catch { mostrarImport(['JSON inválido.'], 0); return; }
  if (d && Array.isArray(d.contratos) && (d.propietarios || d.propiedades)) {
    const tieneData = DB.contratos.length > 0 || DB.propietarios.length > 0;
    const accion = tieneData
      ? confirm('¿Desea FUSIONAR este lote con los datos existentes?\n\nAceptar = Fusionar (agrega sin borrar)\nCancelar = Reemplazar todo (borra lo actual)')
      : null; // sin datos existentes, siempre reemplaza

    if (accion === null || accion === false) {
      // Reemplazar (o primer import con DB vacía)
      if (accion === false && !confirm('Esto reemplaza TODOS los datos actuales. ¿Confirmar?')) return;
      Object.assign(DB, { propietarios: (d.propietarios || []).map(normalizarPropietario), propiedades: (d.propiedades || []).map(normalizarPropiedad), inquilinos: (d.inquilinos || []).map(normalizarInquilino), contratos: d.contratos || [], mantenimientos: d.mantenimientos || [], ingresos: d.ingresos || [], ultimoNumeroFactura: d.ultimoNumeroFactura || 0 });
      recalcEstados(); guardar(); renderTodo(); mostrarImport([], DB.contratos.length, true); return;
    }

    // Fusionar: remapear IDs para evitar colisiones
    const maxId = arr => arr.reduce((m, x) => { const n = parseInt(x.id, 10); return Math.max(m, isNaN(n) ? 0 : n); }, 0);
    const offProp  = maxId(DB.propietarios);
    const offPropd = maxId(DB.propiedades);
    const offInq   = maxId(DB.inquilinos);
    const offCont  = maxId(DB.contratos);
    const offMant  = maxId(DB.mantenimientos);
    const offIng   = maxId(DB.ingresos);

    const newPropietarios = (d.propietarios || []).map(p => ({ ...normalizarPropietario(p), id: p.id + offProp }));
    const newPropiedades  = (d.propiedades  || []).map(p => { const n = normalizarPropiedad(p); return { ...n, id: p.id + offPropd, id_propietario: (n.id_propietario || 0) + offProp }; });
    const newInquilinos   = (d.inquilinos   || []).map(i => ({ ...normalizarInquilino(i),   id: i.id + offInq }));
    const newContratos    = (d.contratos    || []).map(c => ({
      ...c,
      id: c.id + offCont,
      id_propiedad: c.id_propiedad + offPropd,
      id_inquilino: c.id_inquilino + offInq,
    }));
    const newMantenimientos = (d.mantenimientos || []).map(m => ({
      ...m,
      id: m.id + offMant,
      id_propiedad: m.id_propiedad != null ? m.id_propiedad + offPropd : m.id_propiedad
    }));
    const newIngresos = (d.ingresos || []).map(i => ({ ...i, id: i.id + offIng }));

    DB.propietarios.push(...newPropietarios);
    DB.propiedades.push(...newPropiedades);
    DB.inquilinos.push(...newInquilinos);
    DB.contratos.push(...newContratos);
    DB.mantenimientos.push(...newMantenimientos);
    DB.ingresos.push(...newIngresos);

    recalcEstados(); guardar(); renderTodo();
    mostrarImport([], newContratos.length, true);
    return;
  }
  if (Array.isArray(d)) { procesarFilas(d); return; }
  mostrarImport(['Formato JSON no reconocido (esperaba un backup o un array de filas).'], 0);
}
function importarCSV(txt) {
  const lineas = txt.split(/\r?\n/).filter(l => l.trim() !== '');
  if (lineas.length < 2) { mostrarImport(['El CSV no tiene filas de datos.'], 0); return; }
  const headers = lineas[0].split(',').map(h => h.trim());
  procesarFilas(lineas.slice(1).map(l => { const cols = l.split(','); const o = {}; headers.forEach((h, i) => o[h] = (cols[i] || '').trim()); return o; }));
}
// Valida y NORMALIZA: crea/reutiliza propietario e inquilino, crea propiedad y contrato.
function procesarFilas(filas) {
  const errores = []; const ok = [];
  filas.forEach((row, idx) => {
    const n = idx + 1;
    const monto = parseFloat(row.monto_inicial), dur = parseInt(row.duracion_meses), fi = parseDMY(row.fecha_inicio);
    let freq = row.frecuencia_ajuste; const mf = { trimestral: 3, cuatrimestral: 4, semestral: 6, anual: 12 }; if (mf[String(freq).toLowerCase()]) freq = mf[String(freq).toLowerCase()]; freq = parseInt(freq);
    let gracia = row.dia_gracia !== undefined && row.dia_gracia !== '' ? parseInt(row.dia_gracia) : 10; if (!Number.isFinite(gracia)) gracia = 10;
    const ef = validarContrato({ tipo: 'Alquiler', fi, monto, inquilino: row.inquilino, propiedad: row.propiedad, locador: row.locador, dur, gracia, freq });
    if (ef.length) { errores.push(`Fila ${n}: ${ef.join('; ')}`); return; }
    ok.push({ row, monto, dur, fi, freq, gracia });
  });
  if (errores.length) { mostrarImport(errores, 0); return; }
  if (!ok.length) { mostrarImport(['No se encontraron filas válidas.'], 0); return; }
  if (!confirm(`Se importarán ${ok.length} contrato(s). Se normalizarán propietarios/propiedades/inquilinos. ¿Confirmar?`)) return;
  ok.forEach(({ row, monto, dur, fi, freq, gracia }) => {
    const idDue = upsertPropietario({ nombre: row.locador, dni: row.locador_dni, tel: row.tel_locador, email: row.email_locador });
    const idInq = upsertInquilino({ nombre: row.inquilino, dni: row.dni, tel: row.tel_inquilino, email: row.email_inquilino });
    const idProp = crearOReusarPropiedad({ id_propietario: idDue, direccion: row.propiedad, tipo: row.tipo || 'Casa', comodidades: row.comodidades });
    const fin = (row.fecha_fin && parseDMY(row.fecha_fin)) ? row.fecha_fin : fmtDMY(addMonths(fi, dur));
    const ult = (row.fecha_ultimo_ajuste && parseDMY(row.fecha_ultimo_ajuste)) ? row.fecha_ultimo_ajuste : fmtDMY(fi);
    DB.contratos.push(contratoAlquilerBase({
      id_propiedad: idProp, id_inquilino: idInq, monto_inicial: monto, monto_actual: monto,
      fecha_inicio: fmtDMY(fi), fecha_fin: fin, duracion_meses: dur, frecuencia_ajuste: freq, fecha_ultimo_ajuste: ult,
      dia_gracia: gracia, tasa_interes_diaria: row.tasa_interes_diaria ? parseFloat(row.tasa_interes_diaria) : 1,
      comision_inmobiliaria: row.comision_inmobiliaria ? parseFloat(row.comision_inmobiliaria) : 5,
      honorarios: calcularHonorarios(monto, dur, 5), computa_honorarios: false  // importados: NO suman honorarios
    }));
  });
  recalcEstados(); guardar(); renderTodo(); mostrarImport([], ok.length, true);
}
function mostrarImport(errores, validos, ok) {
  const div = $('importResultado');
  if (errores.length) div.innerHTML = `<div class="import-errores"><strong>No se importó nada.</strong> ${errores.length} error(es).<br><br>${errores.map(e => '• ' + escapeHtml(e)).join('<br>')}</div>`;
  else if (ok) div.innerHTML = `<div class="import-ok">✅ Se importaron ${validos} contrato(s) y se normalizaron las entidades.</div>`;
}

/* ============ 11. MODAL / TOAST / IMPRESIÓN ============ */
function abrirModal(html) { $('modalContenido').innerHTML = html; $('modalOverlay').style.display = 'flex'; aplicarTooltips(); }
function cerrarModal() { $('modalOverlay').style.display = 'none'; }
window.cerrarModal = cerrarModal;
let toastTimer;
function toast(msg, tipo) { const t = $('toast'); t.textContent = msg; t.className = 'toast no-print show' + (tipo ? ' ' + tipo : ''); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.className = 'toast no-print', 4000); }
function imprimirDocumento(html) { $('areaImpresion').innerHTML = html; cerrarModal(); setTimeout(() => window.print(), 100); }

/* ============ 12. INIT + AUTOTESTS ============ */
function initFechaSimulada() {
  $('fechaSimulada').addEventListener('change', e => { DB.fechaSimulada = e.target.value || null; guardar(); renderTodo(); llenarSelectoresPeriodo(); });
  $('btnLimpiarFechaSim').addEventListener('click', () => {
    DB.fechaSimulada = null;
    $('fechaSimulada').value = fmtISO(hoy());   // muestra la fecha real de hoy (no vacío)
    guardar(); renderTodo(); llenarSelectoresPeriodo();
  });
}
function init() {
  cargar();
  initFechaSimulada();
  llenarSelectoresPeriodo();
  initFormsEntidades();
  initFormContrato();
  initFormIngreso();
  initMantenimiento();
  initCalculadora();
  $('filtroContratos').onchange = renderContratos;
  $('busquedaContratos').oninput = renderContratos;
  $('btnExportar').onclick = exportarDatos;
  $('btnEjemploCsv').onclick = descargarCsvEjemplo;
  $('inputImportar').addEventListener('change', e => { if (e.target.files[0]) importarArchivo(e.target.files[0]); e.target.value = ''; });
  $('modalClose').onclick = cerrarModal;
  $('modalOverlay').addEventListener('click', e => { if (e.target.id === 'modalOverlay') cerrarModal(); });
  renderTodo();
  setTimeout(autotests, 300);
}
document.addEventListener('DOMContentLoaded', init);

function autotests() {
  const out = []; const ok = (c, m) => out.push(`${c ? '✅' : '❌'} ${m}`);
  const c = { dia_vencimiento: 1, dia_gracia: 10, monto_actual: 376300, tasa_interes_diaria: 1, frecuencia_ajuste: 6 };
  let dias = calcularDiasAtraso(c, 2025, 0, parseDMY('10/01/2025'));
  ok(dias === 0, `(a) Paga día 10 (gracia): días=${dias}, interés=$0`);
  dias = calcularDiasAtraso(c, 2025, 0, parseDMY('28/01/2025')); let it = calcularInteres(c.monto_actual, c.tasa_interes_diaria, dias);
  ok(dias === 28 && Math.round(it) === 105364, `(b) $376.300 día 28: días=${dias}, interés=${fmt$dec(it)} (esp. $105.364)`);
  dias = calcularDiasAtraso(c, 2025, 0, parseDMY('11/01/2025'));
  ok(dias === 11, `(c) Paga día 11: días=${dias} (esp. 11, desde el día 1)`);
  ok(calcularTotalContrato(300000, 24) === 7200000 && Math.round(calcularHonorarios(300000, 24, 5)) === 360000, `(d) 24×300.000 → total $7.200.000, honorarios $360.000`);
  ok(nombreFrecuencia(3) === 'Trimestral', `(e) Frecuencia trimestral disponible`);
  // Relacional
  ok(typeof upsertPropietario === 'function' && typeof crearOReusarPropiedad === 'function', `(f) Entidades relacionales activas`);

  // RESCISIÓN (a) voluntaria: fin 31/03/2027, monto 370000, efectiva 15/07/2026, 10%
  const mr = mesesRestantesCeil(parseDMY('15/07/2026'), parseDMY('31/03/2027'));
  const canon = mr.computados * 370000, penal = 0.10 * canon;
  ok(mr.computados === 9 && canon === 3330000 && penal === 333000,
    `(g) Voluntaria: ${mr.meses}m ${mr.dias}d → ${mr.computados} meses; canon ${fmt$(canon)} (esp $3.330.000); penalidad ${fmt$(penal)} (esp $333.000)`);

  // RESCISIÓN (b) por causa: alquiler 464300, 3 meses impagos, corte día 28 del mes más reciente
  const cb = { fecha_inicio: '01/01/2026', monto_actual: 464300, tasa_interes_diaria: 1, dia_vencimiento: 1, dia_gracia: 10, historial_pagos: [] };
  const db = deudaPendiente(cb, parseDMY('28/03/2026'));
  const mar = db.detalle.find(m => m.mes === 2); // marzo (mes más reciente)
  ok(db.meses === 3 && mar && mar.dias === 28 && Math.round(mar.interes) === 130004,
    `(h) Por causa: ${db.meses} meses impagos; marzo ${mar.dias}d → ${fmt$dec(mar.interes)} (esp $130.004,00); deuda total ${fmt$dec(db.total)} (alquiler ${fmt$(db.totalAlquiler)} + intereses ${fmt$dec(db.totalInteres)})`);

  // Fase 0 — validarContrato
  const eOk = validarContrato({ tipo: 'Alquiler', fi: new Date(), monto: 100, id_propiedad: 'P01', id_inquilino: 'INQ01', dur: 24, gracia: 10, freq: 12 });
  ok(eOk.length === 0, '(i) validarContrato: caso válido → 0 errores');
  const eFail = validarContrato({ tipo: 'Alquiler', fi: null, monto: 0, dur: 0, freq: 5 });
  ok(eFail.length >= 3, `(j) validarContrato: caso inválido → ${eFail.length} errores`);

  // Fase 0 — normalizar / buscar
  ok(normalizar('Córdoba') === 'cordoba', '(k) normalizar: Córdoba → cordoba');
  ok(typeof buildSearchIdx === 'function' && Array.isArray(buildSearchIdx()), '(l) buildSearchIdx retorna array');
  ok(typeof buscar === 'function', '(m) buscar existe');

  // Fase 0 — mantenimientos
  ok(Array.isArray(DB.mantenimientos), '(n) DB.mantenimientos inicializado como array');

  console.log('%c=== VERIFICACIÓN (relacional + rescisión + fase-0) ===', 'font-weight:bold;color:#1d4ed8');
  out.forEach(l => console.log(l));
  window.__autotests = out;
}
 /* ============ INYECTOR DE DATOS SEMILLA ============ */
function verificarEInyectarContratosSemilla() {
    if (typeof CONTRATOS_SEED === 'undefined') return;

    // Si ya cargó los 113 exactos, frenamos.
    if (DB.contratos.length >= 113) return;

    // Vaciamos la lista actual para hacer una carga limpia y exacta sin falsos duplicados
    DB.contratos = [];
    let inyectados = 0;

    CONTRATOS_SEED.forEach(seed => {
        let idPropiedad = null;
        let idInquilino = null;

        if (seed.tipo_contrato !== 'Prestamo') {
            if (!seed.inquilino || !seed.propietario || !seed.propiedad) return;

            const idDue = upsertPropietario({ 
                nombre: seed.propietario.nombre, 
                dni: seed.propietario.dni 
            });

            idInquilino = upsertInquilino({ 
                nombre: seed.inquilino.nombre, 
                dni: seed.inquilino.dni,
                email: seed.inquilino.email
            });

            idPropiedad = crearOReusarPropiedad({
                id_propietario: idDue,
                direccion: seed.propiedad.direccion,
                tipo: seed.propiedad.tipo || 'Casa',
                comodidades: seed.propiedad.comodidades || ''
            });
        } else {
            idInquilino = upsertInquilino({
                nombre: seed.prestatario_nombre,
                dni: seed.prestatario_dni
            });
        }

        // Metemos el contrato directo sin filtros restrictivos
        DB.contratos.push({
            id: "C-" + Math.random().toString(36).substr(2, 9).toUpperCase(),
            id_propiedad: idPropiedad,
            id_inquilino: idInquilino,
            tipo_contrato: seed.tipo_contrato || 'Alquiler',
            monto_inicial: Number(seed.monto_inicial) || 0,
            monto_actual: Number(seed.monto_inicial) || 0,
            fecha_inicio: seed.fecha_inicio || '',
            fecha_fin: seed.fecha_fin || '',
            duracion_meses: Number(seed.duracion_meses) || 24,
            frecuencia_ajuste: Number(seed.frecuencia_ajuste) || 4,
            estado: "Vigente",
            garantes: seed.garantes || [],
            historial_facturas: [],
            historial_pagos: [],
            prestamista_nombre: seed.prestamista_nombre || '',
            prestamista_dni: seed.prestamista_dni || '',
            prestatario_nombre: seed.prestatario_nombre || '',
            prestatario_dni: seed.prestatario_dni || '',
            condiciones_prestamo: seed.condiciones_prestamo || '',
            objeto: seed.objeto || ''
        });
        inyectados++;
    });

    if (inyectados > 0) {
        recalcEstados();
        guardar();
        if (typeof renderTodo === 'function') renderTodo();
        console.log(`¡Inyección limpia completada! Se cargaron exactamente ${inyectados} contratos.`);
    }
}