import {useEffect,useRef,useState} from 'react';
import {Alert,Box,Button,Checkbox,CircularProgress,Dialog,DialogActions,DialogContent,DialogTitle,MenuItem,Typography} from '@mui/material';
import {ArrowLeft,Check,FileUp,X} from 'lucide-react';
import palette from '../../../theme/palette';
import {apiGre,fechaGre,rutaGreComercial} from './greConsulta';
import {leerCompraXml,prepararProductosCompra} from './greCompraXml';
import {GreFormTheme,GreTextField,buttonSx,footerSx,gridSx,primaryButtonSx,scrollSx,sectionSx} from './greFormUi';
const paper={bgcolor:palette.surface,color:palette.text,backgroundImage:'none',border:`1px solid ${palette.border}`,borderRadius:palette.radius.modal,maxHeight:'calc(100dvh - 24px)',m:1};
export default function AdminGreCompraSelector({open,facturas,documentos,unidades,backHost,idAnfitrion,idInvitado,documentoId,onClose,onAccept}) {
  const [factura,setFactura]=useState(null),[productos,setProductos]=useState([]),[loading,setLoading]=useState(false),[error,setError]=useState('');
  const [sesion,setSesion]=useState(null),[etapa,setEtapa]=useState('');
  const controller=useRef(null);
  const misma=(a,b)=>a.prov_doc===b.prov_doc && a.doc_serie===b.doc_serie && a.doc_numero===b.doc_numero;
  useEffect(()=>{
    controller.current?.abort();
    if(open){setFactura(null);setProductos([]);setError('');setLoading(false);setSesion(null);setEtapa('');}
    return ()=>controller.current?.abort();
  },[open,documentoId,idAnfitrion,idInvitado]);
  const cerrar=()=>{controller.current?.abort();onClose();};
  const revisar=async(doc)=>{
    controller.current?.abort();const actual=new AbortController();controller.current=actual;
    setFactura(doc);setProductos([]);setError('');setSesion(null);setLoading(true);
    let paso='Comprobando la sesión del portal';setEtapa(`${paso} para la empresa ${documentoId}...`);
    const base=rutaGreComercial(idAnfitrion,idInvitado,documentoId);
    try {
      let estado=await apiGre(backHost,[...base,'compras','portal','sesion'],{signal:actual.signal});
      if(actual.signal.aborted)return;
      setSesion(estado);
      if(!estado.disponible){
        paso='Obteniendo una sesión del portal';setEtapa('No hay un token vigente disponible en este servidor para esta empresa. Obteniendo una sesión del portal SUNAT...');
        estado=await apiGre(backHost,[...base,'compras','portal','sesion'],{method:'POST',signal:actual.signal});
        if(actual.signal.aborted)return;
        setSesion(estado);
      }
      if(!estado.disponible)throw new Error('El portal no devolvió un token con vigencia válida.');
      paso='Descargando el XML';setEtapa(`Token vigente confirmado. Descargando el XML de ${doc.doc_serie}-${doc.doc_numero} desde SUNAT...`);
      const data=await apiGre(backHost,[...base,'compras','cache',doc.cache_id,'xml'],{signal:actual.signal});
      if(actual.signal.aborted)return;
      paso='Leyendo los productos del XML';setEtapa('XML recibido. Leyendo los productos...');
      setProductos(leerCompraXml(data.xml,doc,documentoId));setEtapa('XML recibido y productos disponibles para revisar.');
    } catch(err){if(!actual.signal.aborted){setError(`${paso}: ${err.message}`);setEtapa('');}}
    finally{if(!actual.signal.aborted)setLoading(false);}
  };
  const cargarArchivo=async(event)=>{
    const file=event.target.files?.[0];event.target.value='';if(!file)return;
    controller.current?.abort();const actual=new AbortController();controller.current=actual;setLoading(false);setError('');setProductos([]);setEtapa('Leyendo el archivo XML del proveedor...');
    try {
      if(file.size>2*1024*1024)throw new Error('El XML debe tener como máximo 2 MB.');
      const xml=await file.text();
      if(!actual.signal.aborted){setProductos(leerCompraXml(xml,factura,documentoId));setEtapa('Productos leídos del archivo del proveedor.');}
    } catch(err){if(!actual.signal.aborted){setError(err.message);setEtapa('');}}
  };
  const cambiar=(index,patch)=>setProductos(prev=>prev.map((p,i)=>i===index?{...p,...patch}:p));
  const aceptar=()=>{
    try {const seleccionados=prepararProductosCompra(productos,unidades);onAccept(factura,seleccionados);cerrar();}
    catch(err){setError(err.message);}
  };
  const volver=()=>{controller.current?.abort();setFactura(null);setProductos([]);setLoading(false);setError('');};
  return <GreFormTheme>
    <Dialog open={open} onClose={cerrar} closeAfterTransition={false} fullWidth maxWidth={factura?'lg':'md'} PaperProps={{sx:paper}} aria-labelledby={factura?'gre-revisar-productos':'gre-seleccionar-factura'}>
      {!factura ? <>
      <DialogTitle id="gre-seleccionar-factura">Seleccionar factura de compra</DialogTitle>
      <DialogContent sx={{...scrollSx,display:'grid',gap:1}}>
        <Typography sx={{fontSize:12,color:palette.muted}}>Selecciona una factura para revisar sus productos antes de incorporarlos a la guía.</Typography>
        {!facturas.length && <Alert severity="info">No hay facturas para esta búsqueda. Revisa el período o actualiza las compras desde SUNAT.</Alert>}
        {facturas.map(doc=><Box key={doc.cache_id || `${doc.sire_periodo}-${doc.prov_doc}-${doc.doc_serie}-${doc.doc_numero}`} sx={{...sectionSx,display:'flex',alignItems:'center',gap:1}}>
          <Box sx={{flex:1,minWidth:0}}><Typography sx={{fontSize:13,fontWeight:700,overflowWrap:'anywhere'}}>{doc.doc_serie}-{doc.doc_numero} · {doc.prov_razon_social}</Typography>
            <Typography sx={{fontSize:12,color:palette.muted}}>RUC {doc.prov_doc} · {fechaGre(doc.fecha_emision)} · {doc.moneda} {doc.total}</Typography>
            <Typography sx={{fontSize:11,color:palette.muted}}>Período: {doc.sire_periodo}</Typography>
          </Box>
          <Button type="button" onClick={()=>revisar(doc)} disabled={documentos.some(d=>misma(d,doc))} sx={buttonSx}>{documentos.some(d=>misma(d,doc))?'Ya agregada':'Ver productos'}</Button>
        </Box>)}
      </DialogContent>
      <DialogActions sx={footerSx}><Button type="button" onClick={cerrar} startIcon={<X size={16}/>} sx={buttonSx}>Cerrar selección</Button></DialogActions>
      </> : <>
      <DialogTitle id="gre-revisar-productos">Productos de la factura {factura?.doc_serie}-{factura?.doc_numero}</DialogTitle>
      <DialogContent sx={{...scrollSx,display:'grid',gap:1}}>
        <Typography sx={{fontSize:12,color:palette.muted}}>{factura?.prov_razon_social} · RUC {factura?.prov_doc}</Typography>
        {sesion && <Alert severity={sesion.disponible?'success':'warning'}>{sesion.disponible
          ? `${sesion.reutilizado?'Token portal vigente encontrado y reutilizado':'Token portal obtenido'}. Empresa ${sesion.documento_id}. Vence: ${sesion.expira_en?new Date(sesion.expira_en).toLocaleString('es-PE',{timeZone:'America/Lima'}):'sin fecha disponible'}.`
          : `No hay un token vigente disponible para la empresa ${documentoId} en este servidor.`}</Alert>}
        {etapa && <Box role="status" sx={{display:'flex',alignItems:'center',gap:1}}>{loading && <CircularProgress size={20}/>}<Typography sx={{fontSize:12}}>{etapa}</Typography></Box>}
        {loading ? <Button type="button" onClick={()=>{controller.current?.abort();setLoading(false);setEtapa('Consulta cancelada. Puedes verificar la sesión y reintentar.');}} sx={{...buttonSx,justifySelf:'start'}}>Cancelar consulta XML</Button>
          : !productos.length && <Button type="button" onClick={()=>revisar(factura)} sx={{...buttonSx,justifySelf:'start'}}>Verificar sesión y reintentar</Button>}
        {error && <Alert severity="error">{error}</Alert>}
        <Typography sx={{fontSize:12,color:palette.muted}}>Revisa los bienes y la cantidad a trasladar. El peso se completa en el detalle de la guía. También puedes cargar el XML original del proveedor.</Typography>
        <Button component="label" startIcon={<FileUp size={16}/>} sx={{...buttonSx,justifySelf:'start'}}>Cargar XML del proveedor<input aria-label="Archivo XML del proveedor" type="file" accept=".xml,application/xml,text/xml" hidden onChange={cargarArchivo}/></Button>
        {productos.map((p,index)=><Box key={p.xml_linea} sx={sectionSx}>
          <Box sx={{display:'flex',alignItems:'center',gap:1}}><Checkbox checked={p.seleccionado} onChange={e=>cambiar(index,{seleccionado:e.target.checked})} inputProps={{'aria-label':`Incluir producto ${index+1}`}}/><Typography sx={{fontSize:12,color:palette.muted}}>Línea {p.xml_linea} · Facturado: {p.cantidad_facturada} {p.cont_und}</Typography></Box>
          <Box sx={gridSx}>
            <GreTextField label={`Descripción ${index+1}`} value={p.descripcion} onChange={e=>cambiar(index,{descripcion:e.target.value})}/>
            <GreTextField label={`Cantidad a trasladar ${index+1}`} type="number" inputProps={{min:0.01,max:p.cantidad_facturada,step:0.01}} value={p.cantidad} onChange={e=>cambiar(index,{cantidad:e.target.value})}/>
            <GreTextField label={`Unidad ${index+1}`} select value={unidades.some(u=>u.codigo===p.cont_und)?p.cont_und:''} onChange={e=>cambiar(index,{cont_und:e.target.value})}>
              <MenuItem value="">Selecciona la unidad</MenuItem>{unidades.map(u=><MenuItem key={u.codigo} value={u.codigo}>{u.codigo} · {u.descripcion}</MenuItem>)}
            </GreTextField>
            <GreTextField label={`Código del proveedor ${index+1}`} value={p.cod_proveedor} onChange={e=>cambiar(index,{cod_proveedor:e.target.value})}/>
          </Box>
        </Box>)}
      </DialogContent>
      <DialogActions sx={footerSx}><Button type="button" onClick={volver} startIcon={<ArrowLeft size={16}/>} sx={buttonSx}>Volver a facturas</Button><Button type="button" onClick={cerrar} sx={buttonSx}>Cancelar productos</Button><Button type="button" onClick={aceptar} disabled={loading || !productos.some(p=>p.seleccionado)} startIcon={<Check size={16}/>} sx={primaryButtonSx}>Agregar productos a la guía</Button></DialogActions>
      </>}
    </Dialog>
  </GreFormTheme>;
}
