// Construye el contenido de un informe (una "foto" que se puede guardar congelada).
import { S, tabla, porId, nombre, perm, cargoDe, ajuste } from './state.js';
import { indice, interacciones, estrellas, umbrales, contar, suma, promedio } from './stats.js';
import { ESTADOS_CONTENIDO, EJE_PROMOCION } from './constants.js';
import { csv, parseFecha } from './dom.js';

const enRango = (iso, desde, hasta) => {
  if (!iso) return false;
  const t = new Date(iso).getTime();
  if (desde && t < new Date(desde + 'T00:00:00').getTime()) return false;
  if (hasta && t > new Date(hasta + 'T23:59:59').getTime()) return false;
  return true;
};

export function construirInforme(f) {
  const verCostos = perm.costos;
  const u = umbrales();
  const proyDe = (c) => porId('proyectos', c.proyecto_id);
  const ejeDe = (c) => nombre('ejes', proyDe(c)?.eje_id) || 'Sin proyecto';

  const coincide = (c) =>
    (!f.nivel_id || c.nivel_id === f.nivel_id) &&
    (!f.proyecto_id || c.proyecto_id === f.proyecto_id) &&
    (!f.eje_id || proyDe(c)?.eje_id === f.eje_id) &&
    (!f.plataforma_id || (c.plataformas || []).includes(f.plataforma_id));

  const filtrados = tabla('contenidos').filter(coincide);
  const publicados = filtrados.filter((c) => c.estado === 'publicado' && enRango(c.publicado_en, f.desde, f.hasta));
  const creados = filtrados.filter((c) => enRango(c.creado_en, f.desde, f.hasta));
  const delPeriodo = [...new Map([...publicados, ...creados].map((c) => [c.id, c])).values()];
  const res = (c) => tabla('resultados').find((r) => r.contenido_id === c.id);

  const publicaciones = publicados
    .sort((a, b) => (a.publicado_en < b.publicado_en ? -1 : 1))
    .map((c) => {
      const r = res(c); const ix = indice(r);
      return {
        nombre: c.nombre, nivel: nombre('niveles', c.nivel_id), tipo: nombre('tipos_contenido', c.tipo_id),
        plataformas: (c.plataformas || []).map((p) => nombre('plataformas', p)).filter(Boolean),
        eje: ejeDe(c), proyecto: proyDe(c)?.nombre || '', fecha: c.publicado_en,
        alcance: r?.alcance ?? null, reacciones: r?.reacciones ?? null, comentarios: r?.comentarios ?? null, compartidos: r?.compartidos ?? null,
        indice: ix, estrellas: estrellas(ix, u), link: c.link || '',
        responsable: c.responsable || '', elaboro: c.elaboro || '',
        aprobo: c.aprobado_por ? `${porId('perfiles', c.aprobado_por)?.nombre || ''} (${c.aprobado_cargo || 'Sin cargo'})` : '',
      };
    });
  const conRes = publicaciones.filter((p) => p.indice != null);
  const alcance = suma(publicaciones, (p) => p.alcance);
  const inter = suma(publicaciones, (p) => (p.reacciones || 0) + (p.comentarios || 0) + (p.compartidos || 0));
  const alcanceConDatos = suma(conRes, (p) => p.alcance);
  const interConDatos = suma(conRes, (p) => (p.reacciones || 0) + (p.comentarios || 0) + (p.compartidos || 0));
  const indiceGlobal = alcanceConDatos > 0 ? (interConDatos / alcanceConDatos) * 100 : null;
  const mejor = conRes.length ? conRes.reduce((a, b) => (b.indice > a.indice ? b : a)) : null;

  // Tiempos de aprobación y quién aprobó
  const aprobadas = delPeriodo.filter((c) => c.aprobado_en && c.creado_en);
  const dias = promedio(aprobadas.map((c) => (new Date(c.aprobado_en) - new Date(c.creado_en)) / 864e5));

  // Formato e inversión
  const impresos = delPeriodo.filter((c) => c.formato !== 'digital');
  const fin = (c) => tabla('contenido_finanzas').find((x) => x.contenido_id === c.id);
  const inversion = verCostos ? (() => {
    const pub = suma(delPeriodo, (c) => fin(c)?.publicidad_monto);
    const imp = suma(delPeriodo, (c) => fin(c)?.impresion_monto);
    return { publicidad: pub, impresion: imp, total: pub + imp, contenidos_con_monto: delPeriodo.filter((c) => fin(c)).length };
  })() : null;

  // Embudo de promoción
  const proyPromo = tabla('proyectos').filter((p) => {
    const esPromo = [p.eje_id, p.eje_secundario_id].some((e) => nombre('ejes', e) === EJE_PROMOCION);
    if (!esPromo) return false;
    if (f.nivel_id && p.nivel_id !== f.nivel_id) return false;
    if (f.proyecto_id && p.id !== f.proyecto_id) return false;
    const ini = p.inicio ? parseFecha(p.inicio) : null; const fn = p.fin ? parseFecha(p.fin) : null;
    if (f.desde && fn && fn < parseFecha(f.desde)) return false;
    if (f.hasta && ini && ini > parseFecha(f.hasta)) return false;
    return true;
  });
  const embudo = proyPromo.length ? {
    proyectos: proyPromo.map((p) => ({ nombre: p.nombre, alcance: p.embudo_alcance, solicitudes: p.embudo_solicitudes, visitas: p.embudo_visitas, inscripciones: p.embudo_inscripciones })),
    totales: ['alcance', 'solicitudes', 'visitas', 'inscripciones'].reduce((o, k) => {
      const vals = proyPromo.map((p) => p['embudo_' + k]).filter((x) => x != null);
      o[k] = vals.length ? vals.reduce((a, b) => a + b, 0) : null; return o;
    }, {}),
  } : null;

  const cargosFirmas = [...new Set(tabla('perfiles').filter((p) => p.activo && p.puede_aprobar).map((p) => cargoDe(p)).filter(Boolean))];

  const filtrosTexto = [
    f.desde || f.hasta ? `Periodo: ${f.desde || 'inicio'} a ${f.hasta || 'hoy'}` : 'Periodo: todo el historial',
    f.nivel_id ? `Nivel o área: ${nombre('niveles', f.nivel_id)}` : null,
    f.eje_id ? `Eje: ${nombre('ejes', f.eje_id)}` : null,
    f.proyecto_id ? `Proyecto: ${nombre('proyectos', f.proyecto_id)}` : null,
    f.plataforma_id ? `Plataforma: ${nombre('plataformas', f.plataforma_id)}` : null,
  ].filter(Boolean);

  return {
    generado: new Date().toISOString(), institucion: ajuste('institucion', 'Colegio Esvert'), filtros_texto: filtrosTexto, filtros: f, umbrales: u,
    resumen: { publicados: publicaciones.length, con_resultados: conRes.length, alcance: conRes.length ? alcance : null, interacciones: conRes.length ? inter : null, indice: indiceGlobal, estrellas: estrellas(indiceGlobal, u), mejor: mejor && { nombre: mejor.nombre, indice: mejor.indice, estrellas: mejor.estrellas } },
    distribucion: {
      nivel: contar(publicaciones, (p) => p.nivel || 'Sin nivel'), eje: contar(publicaciones, (p) => p.eje),
      plataforma: contar(publicaciones, (p) => (p.plataformas.length ? p.plataformas : ['Sin plataforma'])), tipo: contar(publicaciones, (p) => p.tipo || 'Sin tipo'),
    },
    publicaciones,
    flujo: {
      creados: creados.length, por_estado: contar(creados, (c) => ESTADOS_CONTENIDO[c.estado]?.t || c.estado),
      aprobados: aprobadas.length, dias_aprobacion: dias, aprobaciones: contar(aprobadas, (c) => c.aprobado_cargo || 'Sin cargo'),
    },
    formato: {
      total: delPeriodo.length, digital: delPeriodo.filter((c) => c.formato === 'digital').length,
      impreso: delPeriodo.filter((c) => c.formato === 'impreso').length, ambos: delPeriodo.filter((c) => c.formato === 'ambos').length,
      proveedor: impresos.filter((c) => c.impresion_lugar === 'proveedor').length, escuela: impresos.filter((c) => c.impresion_lugar === 'escuela').length,
      pagos_pendientes: impresos.filter((c) => c.impresion_pago === 'pendiente').length,
      con_publicidad: delPeriodo.filter((c) => c.tiene_publicidad).length,
    },
    inversion, embudo, firmas: cargosFirmas,
  };
}

export function csvPublicaciones(snap) {
  const filas = [['Nombre', 'Nivel o área', 'Tipo', 'Plataformas', 'Eje', 'Proyecto', 'Fecha de publicación', 'Alcance', 'Reacciones', 'Comentarios', 'Compartidos', 'Índice de interacción (%)', 'Estrellas', 'Responsable', 'Elaboró', 'Aprobó', 'Enlace']];
  for (const p of snap.publicaciones) {
    filas.push([p.nombre, p.nivel, p.tipo, p.plataformas.join(' / '), p.eje, p.proyecto, p.fecha ? new Date(p.fecha).toLocaleString('es-MX') : '', p.alcance ?? '', p.reacciones ?? '', p.comentarios ?? '', p.compartidos ?? '', p.indice == null ? '' : p.indice.toFixed(2), p.estrellas ?? '', p.responsable, p.elaboro, p.aprobo, p.link]);
  }
  return csv(filas);
}
