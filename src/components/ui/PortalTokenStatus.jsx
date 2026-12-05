import {useEffect,useRef,useState} from 'react';
import {Alert,Box,Button,CircularProgress,Typography} from '@mui/material';
import palette from '../../theme/palette';

export default function PortalTokenStatus(props) {
  return props.statusUrl ? <PortalTokenPanel key={props.statusUrl} {...props}/> : null;
}
function PortalTokenPanel({statusUrl,generateUrl,onGenerate,disabled=false,revision}) {
  const [estado,setEstado]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[ahora,setAhora]=useState(Date.now());
  const consulta=useRef(null),generando=useRef(false),generarRef=useRef(onGenerate);
  const revisionAnterior=useRef(revision);
  generarRef.current=onGenerate;
  const cargarRef=useRef(null);
  const guardar=data=>{
    if(typeof data?.disponible!=='boolean')throw new Error('El servidor no devolvió la vigencia del token portal.');
    const recibido=Date.now();setAhora(recibido);
    setEstado({...data,limite:recibido+Math.max(0,Number(data.segundos_restantes) || 0)*1000});setError('');
  };
  const solicitar=async(url,method,signal)=>{
    const response=await fetch(url,{method,signal,cache:'no-store'});
    const data=await response.json().catch(()=>null);
    if(!response.ok)throw new Error(response.status===404
      ? 'El backend todavía no tiene disponible la consulta de vigencia del portal. Requiere actualizarse en Railway.'
      : data?.message || 'No se pudo consultar la sesión del portal.');
    return data;
  };
  cargarRef.current=async()=>{
    if(generando.current)return;
    consulta.current?.abort();const controller=new AbortController();consulta.current=controller;
    try{const data=await solicitar(statusUrl,'GET',controller.signal);if(!controller.signal.aborted)guardar(data);}
    catch(err){if(!controller.signal.aborted)setError(err.message);}
  };
  useEffect(()=>{
    cargarRef.current();
    const actualizar=()=>{if(document.visibilityState!=='hidden')cargarRef.current();};
    const refresco=setInterval(actualizar,30000),reloj=setInterval(()=>setAhora(Date.now()),1000);
    window.addEventListener('focus',actualizar);document.addEventListener('visibilitychange',actualizar);
    return()=>{consulta.current?.abort();clearInterval(refresco);clearInterval(reloj);window.removeEventListener('focus',actualizar);document.removeEventListener('visibilitychange',actualizar);};
  },[statusUrl]);
  useEffect(()=>{
    if(revisionAnterior.current!==revision){revisionAnterior.current=revision;cargarRef.current();}
  },[revision]);
  const generar=async()=>{
    if(generando.current || disabled)return;
    generando.current=true;setBusy(true);setError('');consulta.current?.abort();
    const controller=new AbortController();consulta.current=controller;
    try{
      if(generarRef.current){
        await generarRef.current();
        if(controller.signal.aborted)return;
        guardar(await solicitar(statusUrl,'GET',controller.signal));
      }else guardar(await solicitar(generateUrl,'POST',controller.signal));
    }catch(err){if(!controller.signal.aborted)setError(err.message);}
    finally{generando.current=false;if(!controller.signal.aborted)setBusy(false);}
  };
  const segundos=Math.max(0,Math.ceil(((estado?.limite || 0)-ahora)/1000));
  const vigente=Boolean(!error && estado?.disponible && segundos>0);
  const tiempo=`${String(Math.floor(segundos/60)).padStart(2,'0')}:${String(segundos%60).padStart(2,'0')}`;
  return <Box component="section" aria-label="Vigencia del token portal" sx={{p:1,border:`1px solid ${palette.borderSoft}`,borderRadius:1,bgcolor:palette.surfaceAlt,display:'grid',gap:0.7,minWidth:0}}>
    <Typography sx={{fontSize:12,fontWeight:800,color:palette.text}}>Sesión del portal SUNAT</Typography>
    <Typography role="status" sx={{fontSize:12,color:vigente?palette.text:palette.warning}}>{busy?'Obteniendo token portal...':error?'No se pudo verificar la vigencia de la sesión.':!estado?'Comprobando vigencia...':vigente?`Token portal vigente · Tiempo restante ${tiempo}`:estado.estado==='VENCIDO' || estado.disponible?'Token portal vencido. Genera una nueva sesión.':'No hay un token portal vigente disponible. Genera uno para descargar XML.'}</Typography>
    {vigente && <Typography sx={{fontSize:11,color:palette.muted}}>Empresa {estado.documento_id} · Vence: {new Date(estado.expira_en).toLocaleString('es-PE',{timeZone:'America/Lima'})} (Lima).</Typography>}
    {vigente && segundos<=300 && <Alert severity="warning">La sesión vencerá en menos de 5 minutos. Podrás generar un nuevo token cuando venza.</Alert>}
    {error && <Alert severity="error">{error}</Alert>}
    <Box sx={{display:'flex',gap:1,flexWrap:'wrap'}}>
      <Button type="button" size="small" variant={vigente?'outlined':'contained'} disabled={disabled || busy || Boolean(error) || vigente || !estado || (!generateUrl && !onGenerate)} onClick={generar} startIcon={busy?<CircularProgress size={14}/>:null} sx={{textTransform:'none',fontWeight:800}}>{vigente?'Token portal vigente':estado?.estado==='VENCIDO' || estado?.disponible?'Generar nuevo token portal':'Generar token portal'}</Button>
    </Box>
  </Box>;
}
