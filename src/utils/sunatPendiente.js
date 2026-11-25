// Comparte el flujo entre el icono SUNAT y la accion de enviar encomienda.
// solicitar devuelve { ok, data }; no se reintenta sin confirmacion del usuario.
export async function ejecutarFlujoSunat({ solicitar, confirmar, comprobante, accionInicial = 'ENVIAR' }) {
  let resultado = await solicitar(accionInicial);
  if (accionInicial === 'ENVIAR' && resultado.data?.cdr_pendiente === '1') {
    const decision = await confirmar({ title:'Envío por confirmar',
      message:comprobante + '\n' + (resultado.data.mensaje_usuario || 'Consulte el estado para completar la operación.'),
      icon:'info',confirmText:'CONSULTAR ESTADO',cancelText:'CERRAR' });
    if (!decision.isConfirmed) return resultado;
    resultado = await solicitar('CONSULTAR');
  }
  if (resultado.data?.puede_reenviar === true) {
    const decision = await confirmar({ title:'Reintentar envío',
      message:comprobante + '\nSUNAT no encontró el comprobante en esta consulta. ¿Desea reintentar el envío de la misma serie y número?',
      icon:'warning',confirmText:'REINTENTAR ENVÍO',cancelText:'CERRAR' });
    if (decision.isConfirmed) resultado = await solicitar('REENVIAR');
  }
  return resultado;
}
