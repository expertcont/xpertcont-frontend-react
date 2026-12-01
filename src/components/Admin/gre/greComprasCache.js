const abortado = () => new DOMException('Consulta cancelada', 'AbortError');
export function esperarCarga(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(abortado()); return; }
    const cancelar = () => { clearTimeout(timer); signal.removeEventListener('abort', cancelar); reject(abortado()); };
    const timer = setTimeout(() => { signal.removeEventListener('abort', cancelar); resolve(); }, ms);
    signal.addEventListener('abort', cancelar, {once:true});
  });
}

// Consulta el mismo ticket; nunca genera otro POST durante la espera.
export async function actualizarCacheCompras(request, {periodo, signal, carga, onProgress = () => {}, esperar = esperarCarga}) {
  let response = carga?.estado === 'CARGANDO' && carga.periodo === periodo
    ? {carga} : await request(['compras','actualizar'], {method:'POST', body:{periodo}, signal});
  for (let intento=0;intento<24;intento++) {
    if (signal.aborted) throw abortado();
    const actual=response?.carga;
    if (!actual?.id_carga || !['CARGANDO','COMPLETA','ERROR'].includes(actual.estado)) throw new Error('El servidor no devolvió un estado válido de la actualización de compras.');
    onProgress(actual);
    if (actual.estado === 'ERROR') throw new Error(actual.mensaje_error || response.message || 'No se pudo actualizar la caché de compras.');
    if (actual.estado === 'COMPLETA') return actual;
    if (intento>0) await esperar(5000,signal);
    response=await request(['compras','cargas',String(actual.id_carga)], {signal});
  }
  if(response?.carga) onProgress(response.carga);
  // El ticket sigue en servidor. La siguiente acción continúa su consulta.
  if(response?.carga?.estado === 'COMPLETA') return response.carga;
  if(response?.carga?.estado === 'ERROR') throw new Error(response.carga.mensaje_error || 'La actualización de compras falló.');
  return null;
}
