import {actualizarCacheCompras,esperarCarga} from './greComprasCache';
const carga={id_carga:'9',periodo:'2026-11',estado:'CARGANDO'};
test('espera el mismo ticket sin repetir el POST de actualizacion',async()=>{
  const request=jest.fn().mockResolvedValueOnce({carga}).mockResolvedValueOnce({carga})
    .mockResolvedValueOnce({carga:{...carga,estado:'COMPLETA',activa:true}});
  const esperar=jest.fn().mockResolvedValue();
  const result=await actualizarCacheCompras(request,{periodo:'2026-11',signal:new AbortController().signal,esperar});
  expect(result.estado).toBe('COMPLETA');
  expect(request.mock.calls.filter(([,options])=>options.method==='POST')).toHaveLength(1);
  expect(request.mock.calls[2][0]).toEqual(['compras','cargas','9']);
  expect(esperar).toHaveBeenCalledTimes(1);
});
test('reanuda una carga pendiente sin solicitar una nueva propuesta',async()=>{
  const request=jest.fn().mockResolvedValue({carga:{...carga,estado:'COMPLETA'}});
  await actualizarCacheCompras(request,{periodo:'2026-11',carga,signal:new AbortController().signal});
  expect(request.mock.calls[0][0]).toEqual(['compras','cargas','9']);
});
test('un rechazo de SUNAT conserva y muestra el motivo',async()=>{
  const request=jest.fn().mockResolvedValue({carga:{...carga,estado:'ERROR',mensaje_error:'Credenciales SIRE inválidas.'}});
  await expect(actualizarCacheCompras(request,{periodo:'2026-11',signal:new AbortController().signal})).rejects.toThrow('Credenciales SIRE inválidas.');
});
test('detiene el sondeo al cancelar o desmontar el formulario',async()=>{
  const controller=new AbortController();
  const pendiente=esperarCarga(5000,controller.signal);
  controller.abort();
  await expect(pendiente).rejects.toHaveProperty('name','AbortError');
});
test('si SUNAT demora conserva la carga para continuar consultandola',async()=>{
  const request=jest.fn().mockResolvedValue({carga}),onProgress=jest.fn();
  const result=await actualizarCacheCompras(request,{periodo:'2026-11',signal:new AbortController().signal,
    esperar:async()=>{},onProgress});
  expect(result).toBeNull();expect(onProgress).toHaveBeenLastCalledWith(carga);
  expect(request.mock.calls.filter(([,options])=>options.method==='POST')).toHaveLength(1);
});
