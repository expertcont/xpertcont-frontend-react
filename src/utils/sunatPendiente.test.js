import { ejecutarFlujoSunat } from './sunatPendiente';
const pendiente = { ok:false,data:{nivel:'PENDIENTE',cdr_pendiente:'1'} };
const noExiste = { ok:false,data:{nivel:'PENDIENTE',cdr_pendiente:'1',puede_reenviar:true} };
const aceptado = { ok:true,data:{nivel:'ACEPTADO',cdr_pendiente:'0'} };
test('envio normal no pregunta ni reintenta',async()=>{
  const acciones=[];const result=await ejecutarFlujoSunat({solicitar:async(a)=>{acciones.push(a);return aceptado;},confirmar:async()=>{throw Error('no preguntar');}});
  expect(acciones).toEqual(['ENVIAR']);expect(result).toBe(aceptado);
});
test('pendiente consulta y reenvia solamente con ambas confirmaciones',async()=>{
  const acciones=[];const respuestas=[pendiente,noExiste,aceptado];
  const result=await ejecutarFlujoSunat({solicitar:async(a)=>{acciones.push(a);return respuestas.shift();},confirmar:async()=>({isConfirmed:true})});
  expect(acciones).toEqual(['ENVIAR','CONSULTAR','REENVIAR']);expect(result).toBe(aceptado);
});
test('cancelar consulta conserva pendiente sin reenviar',async()=>{
  const acciones=[];await ejecutarFlujoSunat({solicitar:async(a)=>{acciones.push(a);return pendiente;},confirmar:async()=>({isConfirmed:false})});expect(acciones).toEqual(['ENVIAR']);
});
test('cancelar reenvio solo consulta',async()=>{
  const acciones=[];await ejecutarFlujoSunat({accionInicial:'CONSULTAR',solicitar:async(a)=>{acciones.push(a);return noExiste;},confirmar:async()=>({isConfirmed:false})});expect(acciones).toEqual(['CONSULTAR']);
});
test('error temporal no ofrece reenvio',async()=>{
  const acciones=[];await ejecutarFlujoSunat({accionInicial:'CONSULTAR',solicitar:async(a)=>{acciones.push(a);return pendiente;},confirmar:async()=>{throw Error('no reenviar');}});expect(acciones).toEqual(['CONSULTAR']);
});
test('reenvio que queda pendiente no inicia un ciclo automatico',async()=>{
  const acciones=[];const respuestas=[noExiste,pendiente];await ejecutarFlujoSunat({accionInicial:'CONSULTAR',solicitar:async(a)=>{acciones.push(a);return respuestas.shift();},confirmar:async()=>({isConfirmed:true})});expect(acciones).toEqual(['CONSULTAR','REENVIAR']);
});
