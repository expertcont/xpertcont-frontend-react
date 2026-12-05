import {useEffect,useRef,useState} from 'react';
import {Alert,Box,Button,Checkbox,CircularProgress,Dialog,DialogActions,DialogContent,DialogTitle,MenuItem,TextField,Typography} from '@mui/material';
import DataTable from 'react-data-table-component';
import {ArrowLeft,Check,CloudDownload,FileUp,X} from 'lucide-react';
import palette from '../../../theme/palette';
import {apiGre,fechaGre,rutaGreComercial} from './greConsulta';
import {leerCompraXml,prepararProductosCompra} from './greCompraXml';
import {GreFormTheme,buttonSx,footerSx,primaryButtonSx,scrollSx,sectionSx} from './greFormUi';
import {greTableStyles as tableStyles,greTableInputSx as cellInputSx} from './greTableUi';
const paper={bgcolor:palette.surface,color:palette.text,backgroundImage:'none',border:`1px solid ${palette.border}`,borderRadius:palette.radius.modal,maxHeight:'calc(100dvh - 24px)',m:1};
const formatoCantidad=new Intl.NumberFormat('es-PE',{maximumFractionDigits:2});
export default function AdminGreCompraSelector({open,facturas,documentos,unidades,backHost,idAnfitrion,idInvitado,documentoId,onClose,onAccept,compraXml}) {
  const [factura,setFactura]=useState(null),[productos,setProductos]=useState([]),[loading,setLoading]=useState(false),[error,setError]=useState('');
  const [sesion,setSesion]=useState(null),[etapa,setEtapa]=useState('');
  const [terceros,setTerceros]=useState(false);
  const controller=useRef(null);
  const misma=(a,b)=>a.prov_doc===b.prov_doc && a.doc_serie===b.doc_serie && a.doc_numero===b.doc_numero;
  useEffect(()=>{
    controller.current?.abort();
    if(open){
      setFactura(compraXml?.documento || null);
      setProductos((compraXml?.productos || []).map(p=>({...p,unidad_facturada:p.cont_und})));
      setError('');setLoading(false);setSesion(null);
      setEtapa(compraXml?'Factura y productos leídos del archivo XML. Revisa y confirma su incorporación.':'');
    }
    return ()=>controller.current?.abort();
  },[open,documentoId,idAnfitrion,idInvitado,compraXml]);
  const cerrar=()=>{controller.current?.abort();onClose();};
  const revisar=async(doc,usarTerceros=false)=>{
    controller.current?.abort();const actual=new AbortController();controller.current=actual;
    setFactura(doc);setProductos([]);setError('');setSesion(null);setLoading(true);setTerceros(usarTerceros);
    let paso=usarTerceros?'Descargando el XML mediante ApiPeru (terceros)':'Comprobando la sesión del portal';setEtapa(`${paso} para la empresa ${documentoId}...`);
    const base=rutaGreComercial(idAnfitrion,idInvitado,documentoId);
    try {
      if(usarTerceros){
        const data=await apiGre(backHost,[...base,'compras','cache',doc.cache_id,'xml-tercero'],{method:'POST',signal:actual.signal});
        if(actual.signal.aborted)return;
        paso='Leyendo los productos del XML';
        setProductos(leerCompraXml(data.xml,doc,documentoId).map(p=>({...p,unidad_facturada:p.cont_und})));
        setEtapa('XML recibido mediante ApiPeru (terceros). Productos disponibles para revisar.');
        return;
      }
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
      setProductos(leerCompraXml(data.xml,doc,documentoId).map(p=>({...p,unidad_facturada:p.cont_und})));setEtapa('XML recibido y productos disponibles para revisar.');
    } catch(err){if(!actual.signal.aborted){setError(`${paso}: ${err.message}`);setEtapa('');}}
    finally{if(!actual.signal.aborted)setLoading(false);}
  };
  const cargarArchivo=async(event)=>{
    const file=event.target.files?.[0];event.target.value='';if(!file)return;
    controller.current?.abort();const actual=new AbortController();controller.current=actual;setLoading(false);setError('');setProductos([]);setEtapa('Leyendo el archivo XML del proveedor...');
    try {
      if(file.size>2*1024*1024)throw new Error('El XML debe tener como máximo 2 MB.');
      const xml=await file.text();
      if(!actual.signal.aborted){setProductos(leerCompraXml(xml,factura,documentoId).map(p=>({...p,unidad_facturada:p.cont_und})));setEtapa('Productos leídos del archivo del proveedor.');}
    } catch(err){if(!actual.signal.aborted){setError(err.message);setEtapa('');}}
  };
  const cambiar=(index,patch)=>setProductos(prev=>prev.map((p,i)=>i===index?{...p,...patch}:p));
  const seleccionados=productos.filter(p=>p.seleccionado).length;
  const columnasProductos=[
    {name:<Checkbox checked={productos.length>0 && seleccionados===productos.length} indeterminate={seleccionados>0 && seleccionados<productos.length}
      onChange={e=>{const seleccionado=e.target.checked;setProductos(prev=>prev.map(p=>({...p,seleccionado})));}}
      inputProps={{'aria-label':'Incluir todos los productos'}}/>,width:'58px',center:true,
      cell:p=><Checkbox checked={p.seleccionado} onChange={e=>cambiar(p.indice,{seleccionado:e.target.checked})} inputProps={{'aria-label':`Incluir producto ${p.indice+1}`}}/>},
    {name:'Línea',selector:p=>p.xml_linea,width:'70px',center:true},
    {name:'Descripción del producto',minWidth:'260px',grow:2,
      cell:p=><TextField size="small" multiline maxRows={3} value={p.descripcion} onChange={e=>cambiar(p.indice,{descripcion:e.target.value})} inputProps={{'aria-label':`Descripción ${p.indice+1}`}} sx={cellInputSx}/>},
    {name:'Facturado',minWidth:'115px',right:true,cell:p=><Box sx={{fontVariantNumeric:'tabular-nums'}}>{formatoCantidad.format(Number(p.cantidad_facturada))} {p.unidad_facturada}</Box>},
    {name:'A trasladar',width:'145px',cell:p=><TextField size="small" type="number" value={p.cantidad} onChange={e=>cambiar(p.indice,{cantidad:e.target.value})}
      inputProps={{min:0.01,max:p.cantidad_facturada,step:0.01,'aria-label':`Cantidad a trasladar ${p.indice+1}`}} sx={cellInputSx}/>},
    {name:'Unidad',minWidth:'185px',cell:p=><TextField select size="small" value={unidades.some(u=>u.codigo===p.cont_und)?p.cont_und:''}
      onChange={e=>cambiar(p.indice,{cont_und:e.target.value})} SelectProps={{displayEmpty:true,SelectDisplayProps:{'aria-label':`Unidad ${p.indice+1}`}}} sx={cellInputSx}>
      <MenuItem value="">Selecciona</MenuItem>{unidades.map(u=><MenuItem key={u.codigo} value={u.codigo}>{u.codigo} · {u.descripcion}</MenuItem>)}</TextField>},
    {name:'Código proveedor',minWidth:'150px',cell:p=><TextField size="small" value={p.cod_proveedor} onChange={e=>cambiar(p.indice,{cod_proveedor:e.target.value})}
      inputProps={{'aria-label':`Código del proveedor ${p.indice+1}`}} sx={cellInputSx}/>},
  ];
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
        {facturas.map(doc=><Box key={doc.cache_id || `${doc.sire_periodo}-${doc.prov_doc}-${doc.doc_serie}-${doc.doc_numero}`} sx={{...sectionSx,display:'flex',alignItems:'center',gap:1,flexWrap:'wrap'}}>
          <Box sx={{flex:1,minWidth:0}}><Typography sx={{fontSize:13,fontWeight:700,overflowWrap:'anywhere'}}>{doc.doc_serie}-{doc.doc_numero} · {doc.prov_razon_social}</Typography>
            <Typography sx={{fontSize:12,color:palette.muted}}>RUC {doc.prov_doc} · {fechaGre(doc.fecha_emision)} · {doc.moneda} {doc.total}</Typography>
            <Typography sx={{fontSize:11,color:palette.muted}}>Período: {doc.sire_periodo}</Typography>
          </Box>
          <Box sx={{display:'flex',gap:0.5,flexWrap:'wrap'}}>
            <Button type="button" onClick={()=>revisar(doc)} disabled={documentos.some(d=>misma(d,doc))} sx={buttonSx}>{documentos.some(d=>misma(d,doc))?'Ya agregada':'Ver productos'}</Button>
            <Button type="button" onClick={()=>revisar(doc,true)} disabled={documentos.some(d=>misma(d,doc))} startIcon={<CloudDownload size={15}/>}
              title="ApiPeru · Consume 2 consultas del plan" sx={buttonSx}>Ver productos (terceros)</Button>
          </Box>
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
        {loading ? <Button type="button" onClick={()=>{controller.current?.abort();setLoading(false);setEtapa('Consulta cancelada. Puedes reintentar.');}} sx={{...buttonSx,justifySelf:'start'}}>Cancelar consulta XML</Button>
          : !productos.length && factura.cache_id && <Box sx={{display:'flex',gap:0.5,flexWrap:'wrap'}}>
            <Button type="button" onClick={()=>revisar(factura,terceros)} sx={buttonSx}>{terceros?'Reintentar con terceros':'Verificar sesión y reintentar'}</Button>
            {!terceros && <Button type="button" onClick={()=>revisar(factura,true)} startIcon={<CloudDownload size={15}/>} title="ApiPeru · Consume 2 consultas del plan" sx={buttonSx}>Ver productos (terceros)</Button>}
          </Box>}
        {error && <Alert severity="error">{error}</Alert>}
        <Typography sx={{fontSize:12,color:palette.muted}}>Revisa los bienes y la cantidad a trasladar. El peso se completa en el detalle de la guía. También puedes cargar el XML original del proveedor.</Typography>
        <Button component="label" startIcon={<FileUp size={16}/>} sx={{...buttonSx,justifySelf:'start'}}>Cargar XML del proveedor<input aria-label="Archivo XML del proveedor" type="file" accept=".xml,application/xml,text/xml" hidden onChange={cargarArchivo}/></Button>
        {productos.length>0 && <Box sx={{minWidth:0}}>
          <Typography sx={{fontSize:12,fontWeight:700,mb:1}}>{productos.length} productos · {seleccionados} seleccionados para la guía</Typography>
          <DataTable theme="transportesDark" columns={columnasProductos} data={productos.map((p,indice)=>({...p,indice}))}
            keyField="xml_linea" customStyles={tableStyles} responsive highlightOnHover pagination paginationPerPage={10} paginationRowsPerPageOptions={[10,20,50]}
            paginationComponentOptions={{rowsPerPageText:'Productos por página',rangeSeparatorText:'de'}}/>
        </Box>}
      </DialogContent>
      <DialogActions sx={footerSx}>{!compraXml && <Button type="button" onClick={volver} startIcon={<ArrowLeft size={16}/>} sx={buttonSx}>Volver a facturas</Button>}<Button type="button" onClick={cerrar} sx={buttonSx}>Cancelar productos</Button><Button type="button" onClick={aceptar} disabled={loading || !productos.some(p=>p.seleccionado)} startIcon={<Check size={16}/>} sx={primaryButtonSx}>Agregar productos a la guía</Button></DialogActions>
      </>}
    </Dialog>
  </GreFormTheme>;
}
