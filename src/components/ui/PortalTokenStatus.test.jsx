import {act,fireEvent,render,screen} from '@testing-library/react';
import PortalTokenStatus from './PortalTokenStatus';
const originalFetch=global.fetch;
const vigente=(segundos=3600,empresa='20614126435')=>({disponible:true,estado:'VIGENTE',documento_id:empresa,
  expira_en:new Date(Date.now()+segundos*1000).toISOString(),segundos_restantes:segundos});
const respuesta=data=>({ok:true,json:async()=>data});
beforeEach(()=>{jest.useFakeTimers();jest.setSystemTime(new Date('2026-12-01T15:00:00Z'));global.fetch=jest.fn();});
afterEach(()=>{jest.useRealTimers();global.fetch=originalFetch;});
test('un error de Railway termina la comprobación y se recupera al volver a la ventana',async()=>{
  global.fetch.mockResolvedValueOnce({ok:false,status:404,json:async()=>{throw Error('HTML');}})
    .mockResolvedValueOnce(respuesta(vigente()));
  render(<PortalTokenStatus statusUrl="/estado" generateUrl="/generar"/>);
  expect(await screen.findByText(/Requiere actualizarse en Railway/)).toBeTruthy();
  expect(screen.queryByText('Comprobando vigencia...')).toBeNull();
  expect(screen.getByRole('button',{name:'Generar token portal'}).disabled).toBe(true);
  expect(screen.queryByRole('button',{name:'Actualizar vigencia'})).toBeNull();
  fireEvent.focus(window);
  expect(await screen.findByText(/Tiempo restante 60:00/)).toBeTruthy();
});
test('avisa cuando la sesión guardada está próxima a vencer',async()=>{
  global.fetch.mockResolvedValue(respuesta(vigente(120)));
  render(<PortalTokenStatus statusUrl="/estado" generateUrl="/generar"/>);
  expect(await screen.findByText(/La sesión vencerá en menos de 5 minutos/)).toBeTruthy();
});
test('recupera la vigencia y su contador habilita generar al vencer',async()=>{
  global.fetch.mockResolvedValueOnce(respuesta(vigente(2))).mockResolvedValueOnce(respuesta(vigente()));
  render(<PortalTokenStatus statusUrl="/estado" generateUrl="/generar"/>);
  expect(await screen.findByText(/Tiempo restante 00:02/)).toBeTruthy();
  expect(screen.getByRole('button',{name:'Token portal vigente'}).disabled).toBe(true);
  await act(async()=>{jest.advanceTimersByTime(3000);});
  fireEvent.click(screen.getByRole('button',{name:'Generar nuevo token portal'}));
  expect(await screen.findByText(/Tiempo restante 60:00/)).toBeTruthy();
  expect(global.fetch.mock.calls[1][0]).toBe('/generar');expect(global.fetch.mock.calls[1][1].method).toBe('POST');
});
test('al volver de otra pantalla consulta el estado sin generar otro token',async()=>{
  global.fetch.mockResolvedValueOnce(respuesta({disponible:false,estado:'SIN_TOKEN'})).mockResolvedValueOnce(respuesta(vigente()));
  render(<PortalTokenStatus statusUrl="/estado" generateUrl="/generar"/>);
  expect(await screen.findByText(/No hay un token portal vigente/)).toBeTruthy();
  fireEvent.focus(window);
  expect(await screen.findByText(/Tiempo restante 60:00/)).toBeTruthy();
  expect(global.fetch.mock.calls.every(([,options])=>options.method==='GET')).toBe(true);
});
test('una respuesta tardía de otra empresa no sustituye el estado actual',async()=>{
  let resolver;
  global.fetch.mockImplementationOnce(()=>new Promise(resolve=>{resolver=resolve;})).mockResolvedValueOnce(respuesta(vigente(3600,'20999999999')));
  const view=render(<PortalTokenStatus statusUrl="/empresaA" generateUrl="/generarA"/>);
  const signal=global.fetch.mock.calls[0][1].signal;
  view.rerender(<PortalTokenStatus statusUrl="/empresaB" generateUrl="/generarB"/>);
  expect(await screen.findByText(/Empresa 20999999999/)).toBeTruthy();
  await act(async()=>{resolver(respuesta(vigente()));});
  expect(signal.aborted).toBe(true);expect(screen.queryByText(/Empresa 20614126435/)).toBeNull();
});
test('generar desde SIRE puede cambiar la revisión sin cancelar su actualización',async()=>{
  let terminar;
  const generar=jest.fn(()=>new Promise(resolve=>{terminar=resolve;}));
  global.fetch.mockResolvedValueOnce(respuesta({disponible:false,estado:'SIN_TOKEN'})).mockResolvedValueOnce(respuesta(vigente()));
  const view=render(<PortalTokenStatus statusUrl="/estado" onGenerate={generar}/>);
  await screen.findByText(/No hay un token portal vigente/);
  fireEvent.click(screen.getByRole('button',{name:'Generar token portal'}));
  view.rerender(<PortalTokenStatus statusUrl="/estado" onGenerate={generar} revision={123}/>);
  await act(async()=>{terminar();});
  expect(await screen.findByText(/Tiempo restante 60:00/)).toBeTruthy();
  expect(screen.queryByText('Obteniendo token portal...')).toBeNull();
});
