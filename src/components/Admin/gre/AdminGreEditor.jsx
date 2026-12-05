import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Autocomplete, Box, Button, Checkbox, CircularProgress, Divider, FormControlLabel, IconButton, InputAdornment, MenuItem, TextField as TableTextField, Typography } from "@mui/material";
import DataTable from 'react-data-table-component';
import { Files, FileUp, MapPin, Package, Plus, RefreshCw, Save, Search, Trash2, UserRound, X } from "lucide-react";
import palette from "../../../theme/palette";
import { apiGre, fechaGre, greComprobante, rutaGreComercial } from "./greConsulta";
import { actualizarCacheCompras } from './greComprasCache';
import AdminGreCompraSelector from './AdminGreCompraSelector';
import {leerFacturaCompraXml} from './greCompraXml';
import PortalTokenStatus from '../../ui/PortalTokenStatus';
import {greTableStyles,greTableInputSx} from './greTableUi';

import { GreSection, GreTextField as TextField, buttonSx, dangerButtonSx, footerSx, gridSx, primaryButtonSx, scrollSx, sectionSx } from "./greFormUi";
const emptyDoc = () => ({ origen_dato: "MANUAL", doc_cod: "01", prov_tipo_doc: "6", prov_doc: "", prov_razon_social: "", doc_serie: "", doc_numero: "", fecha_emision: "", moneda: "PEN", total: "" });
const pesoReferencial = peso => String(peso ?? '').trim() === '' ? '1' : peso;
const emptyItem = (docItem = '') => ({ doc_item: docItem, id_producto: "", descripcion: "", cantidad: "1", cont_und: "", peso: "1", cod_proveedor: "" });
const initialForm = (detalle) => ({
  serie: detalle?.serie || "", fecha_traslado: detalle?.fecha_traslado || "", guia_motivo_id: detalle?.guia_motivo_id || "",
  partida_ubigeo: detalle?.partida_ubigeo || "", partida_direccion: detalle?.partida_direccion || "",
  llegada_ubigeo: detalle?.llegada_ubigeo || "", llegada_direccion: detalle?.llegada_direccion || "",
  transp_ruc: detalle?.transp_ruc || "", transp_razon_social: detalle?.transp_razon_social || "", transp_mtc: detalle?.transp_mtc || "",
  destinatario_tipo: detalle?.destinatario_tipo || "6", destinatario_ruc_dni: detalle?.destinatario_ruc_dni || "", destinatario_razon_social: detalle?.destinatario_razon_social || "", glosa: detalle?.glosa || "",
});

export default function AdminGreEditor({ detalle, backHost, idAnfitrion, idInvitado, documentoId, periodo, onSaved, onCancel }) {
  const [form, setForm] = useState(() => initialForm(detalle));
  const [documentos, setDocumentos] = useState(() => (detalle?.documentos || []).map((d) => ({ ...d, guardado: true })));
  const [items, setItems] = useState(() => (detalle?.items || []).map(item=>({...item,peso:pesoReferencial(item.peso)})));
  const [catalogos, setCatalogos] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [buscandoDocumentos,setBuscandoDocumentos]=useState({});
  const [erroresDocumento,setErroresDocumento]=useState({});
  const consultasDocumento=useRef({});
  const timersDocumento=useRef({});
  const [buscando, setBuscando] = useState(false);
  const [buscar, setBuscar] = useState("");
  const [periodoSire, setPeriodoSire] = useState(periodo);
  const [resultados, setResultados] = useState([]);
  const [selectorAbierto,setSelectorAbierto] = useState(false);
  const [compraXml,setCompraXml]=useState(null);
  const [cargandoXml,setCargandoXml]=useState(false);
  const archivoXmlController=useRef(null);
  const [busquedaRealizada, setBusquedaRealizada] = useState(false);
  const [tipoBusqueda,setTipoBusqueda] = useState('ruc');
  const [serieBusqueda,setSerieBusqueda] = useState('');
  const [numeroBusqueda,setNumeroBusqueda] = useState('');
  const [todosPeriodos,setTodosPeriodos] = useState(false);
  const [resumenBusqueda,setResumenBusqueda] = useState(null);
  const [errorBusqueda,setErrorBusqueda] = useState('');
  const busquedaController = useRef(null);
  const cargaController = useRef(null);
  const [actualizando,setActualizando] = useState(false);
  const [cargaActual,setCargaActual] = useState(null);
  const [mensajeCarga,setMensajeCarga] = useState('');
  const [errorCarga,setErrorCarga] = useState('');
  const [vincularFacturas, setVincularFacturas] = useState(Boolean(detalle?.documentos?.length));
  const esCompra = form.guia_motivo_id === '02';
  const mostrarFacturas = esCompra || vincularFacturas || documentos.length > 0;
  const esquemaDisponible = catalogos?.guias_disponibles ?? catalogos?.compras_disponibles;

  useEffect(() => {
    const controller = new AbortController();
    apiGre(backHost, [...rutaGreComercial(idAnfitrion,idInvitado,documentoId), "catalogos"], { signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setCatalogos(data);
        setForm((prev) => ({ ...prev, serie: prev.serie || data.series?.[0]?.codigo || "", fecha_traslado: prev.fecha_traslado || data.fecha }));
      }).catch((err) => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [backHost,idAnfitrion,idInvitado,documentoId]);
  useEffect(()=>()=>busquedaController.current?.abort(),[]);
  useEffect(()=>()=>archivoXmlController.current?.abort(),[idAnfitrion,idInvitado,documentoId]);
  useEffect(()=>()=>{
    Object.values(consultasDocumento.current).forEach(controller=>controller.abort());
    Object.values(timersDocumento.current).forEach(clearTimeout);
  },[backHost,idAnfitrion,idInvitado,documentoId]);
  useEffect(()=>{
    setCargaActual(null);setMensajeCarga('');setErrorCarga('');setActualizando(false);
    setSelectorAbierto(false);setResultados([]);setResumenBusqueda(null);setBusquedaRealizada(false);
    return ()=>{cargaController.current?.abort();busquedaController.current?.abort();};
  },[backHost,idAnfitrion,idInvitado,documentoId,periodoSire]);

  const pesoTotal = useMemo(() => items.reduce((sum,item) => sum + (Number(item.peso) || 0),0).toFixed(3), [items]);
  const update = (key,value) => setForm((prev) => ({...prev,[key]:value}));
  const input = (key,label,extra = {}) => <TextField key={key} label={label} value={form[key]} onChange={(e) => update(key,e.target.value)} size="small" fullWidth {...extra} />;
  const selectCatalog = (key,label,options) => <Autocomplete key={key} options={options || []} value={(options || []).find((o) => String(o.codigo) === String(form[key])) || null} onChange={(_,option) => update(key,option?.codigo || "")} getOptionLabel={(o) => `${o.codigo} · ${o.descripcion}`} isOptionEqualToValue={(a,b)=>a.codigo===b.codigo} renderInput={(p) => <TextField {...p} label={label} size="small" required />} />;
  const changeDoc = (index,key,value) => setDocumentos((prev) => prev.map((doc,i) => i===index ? {...doc,[key]:value} : doc));
  const changeItem = (index,patch) => setItems((prev) => prev.map((item,i) => i===index ? {...item,...patch} : item));
  const consultarDocumento=async(tipo,numero)=>{
    clearTimeout(timersDocumento.current[tipo]);
    if(saving)return;
    const esTransportista=tipo==='transportista';
    const campoDoc=esTransportista?'transp_ruc':'destinatario_ruc_dni';
    const campoNombre=esTransportista?'transp_razon_social':'destinatario_razon_social';
    if(!(esTransportista?/^\d{11}$/:/^(?:\d{8}|\d{11})$/).test(numero))return;
    consultasDocumento.current[tipo]?.abort();
    const controller=new AbortController();consultasDocumento.current[tipo]=controller;
    setBuscandoDocumentos(prev=>({...prev,[tipo]:true}));
    setErroresDocumento(prev=>({...prev,[tipo]:''}));
    try{
      const data=await apiGre(backHost,['correntistagenera'],{method:'POST',body:{ruc:numero},signal:controller.signal});
      if(controller.signal.aborted)return;
      const nombre=String(data.nombre_o_razon_social || data.razon_social || '').trim();
      if(!nombre)throw new Error('No se encontraron datos. Puedes completar el nombre manualmente.');
      setForm(prev=>prev[campoDoc]===numero && !String(prev[campoNombre] || '').trim()?{...prev,[campoNombre]:nombre,
        ...(!esTransportista?{destinatario_tipo:numero.length===8?'1':'6'}:{})}:prev);
    }catch(err){if(!controller.signal.aborted)setErroresDocumento(prev=>({...prev,[tipo]:err.message}));}
    finally{if(!controller.signal.aborted)setBuscandoDocumentos(prev=>({...prev,[tipo]:false}));}
  };
  const cambiarDocumento=(tipo,valor)=>{
    const numero=valor.replace(/\D/g,'').slice(0,11),esTransportista=tipo==='transportista';
    clearTimeout(timersDocumento.current[tipo]);consultasDocumento.current[tipo]?.abort();
    setBuscandoDocumentos(prev=>({...prev,[tipo]:false}));setErroresDocumento(prev=>({...prev,[tipo]:''}));
    setForm(prev=>({...prev,...(esTransportista?{transp_ruc:numero,transp_razon_social:''}
      :{destinatario_ruc_dni:numero,destinatario_razon_social:'',destinatario_tipo:numero.length===8?'1':'6'})}));
    if(esTransportista?numero.length===11:numero.length===8 || numero.length===11){
      timersDocumento.current[tipo]=setTimeout(()=>consultarDocumento(tipo,numero),600);
    }
  };
  const textoItem = valor => <Typography sx={{fontSize:12.5,overflowWrap:'anywhere'}}>{valor || '—'}</Typography>;
  const columnasItems=[
    {name:'Ítem',width:'60px',center:true,selector:r=>r.indice+1},
    ...(mostrarFacturas ? [{name:esCompra?'Factura':'Factura de sustento',minWidth:'165px',cell:r=>esCompra
      ? textoItem(documentos[Number(r.doc_item)-1] ? `${documentos[Number(r.doc_item)-1].doc_serie}-${documentos[Number(r.doc_item)-1].doc_numero}` : '')
      : <TableTextField select size="small" value={r.doc_item ?? ''}
      onChange={e=>changeItem(r.indice,{doc_item:e.target.value===''?'':Number(e.target.value)})} required={esCompra} sx={greTableInputSx}
      SelectProps={{displayEmpty:true,SelectDisplayProps:{'aria-label':esCompra?'Factura':'Factura de sustento (opcional)'}}}>
      <MenuItem value="" disabled={esCompra}>{esCompra?'Selecciona factura':'Sin factura asociada'}</MenuItem>
      {documentos.map((doc,i)=><MenuItem key={i} value={i+1}>{i+1} · {doc.doc_serie}-{doc.doc_numero}</MenuItem>)}
    </TableTextField>}] : []),
    {name:'Descripción del producto',minWidth:'300px',grow:2,cell:r=>esCompra ? textoItem(r.descripcion) : <TableTextField size="small" multiline maxRows={3}
      value={r.descripcion} onChange={e=>changeItem(r.indice,{descripcion:e.target.value})}
      required inputProps={{'aria-label':'Descripción'}} sx={greTableInputSx}/>},
    {name:'Código proveedor',minWidth:'145px',cell:r=>esCompra ? textoItem(r.cod_proveedor) : <TableTextField size="small" value={r.cod_proveedor || ''} onChange={e=>changeItem(r.indice,{cod_proveedor:e.target.value})}
      inputProps={{'aria-label':'Código del proveedor (opcional)'}} sx={greTableInputSx}/>},
    {name:'Cantidad',width:'115px',cell:r=>esCompra ? textoItem(new Intl.NumberFormat('es-PE',{maximumFractionDigits:2}).format(Number(r.cantidad))) : <TableTextField size="small" type="number" value={r.cantidad} onChange={e=>changeItem(r.indice,{cantidad:e.target.value})}
      required inputProps={{min:0.01,step:0.01,'aria-label':'Cantidad'}} sx={greTableInputSx}/>},
    {name:'Unidad',minWidth:'185px',cell:r=>esCompra
      ? textoItem([r.cont_und,(catalogos?.unidades || []).find(u=>u.codigo===r.cont_und)?.descripcion].filter(Boolean).join(' · '))
      : <Autocomplete size="small" sx={{width:'100%',minWidth:0}} options={catalogos?.unidades || []}
      value={(catalogos?.unidades || []).find(u=>u.codigo===r.cont_und) || null} onChange={(_,u)=>changeItem(r.indice,{cont_und:u?.codigo || ''})}
      getOptionLabel={u=>`${u.codigo} · ${u.descripcion}`} isOptionEqualToValue={(a,b)=>a.codigo===b.codigo}
      renderInput={p=><TableTextField {...p} required inputProps={{...p.inputProps,'aria-label':'Unidad'}} sx={greTableInputSx}/>}/>},
    {name:'Peso referencial (kg)',width:'150px',cell:r=><TableTextField size="small" type="number" value={r.peso ?? ''} onChange={e=>changeItem(r.indice,{peso:e.target.value})}
      required inputProps={{min:0.001,step:0.001,'aria-label':'Peso del ítem (kg)'}} sx={greTableInputSx}/>},
    {name:'',width:'56px',center:true,cell:r=><Button type="button" title="Quitar ítem" aria-label="Quitar ítem" onClick={()=>setItems(prev=>prev.filter((_,i)=>i!==r.indice))}
      sx={{...dangerButtonSx,minWidth:32,p:0.7}}><Trash2 size={16}/></Button>},
  ];

  const agregarProductosFactura = (doc,productos) => {
    if (documentos.some((d) => d.prov_doc===doc.prov_doc && d.doc_serie===doc.doc_serie && d.doc_numero===doc.doc_numero)) { setError("La factura ya está agregada."); return; }
    setDocumentos((prev) => [...prev,doc]);
    setItems(prev=>[...prev,...productos.map(p=>({...p,peso:pesoReferencial(p.peso),doc_item:documentos.length+1}))]);
    setError("");
  };
  const cargarFacturaXml=async event=>{
    const file=event.target.files?.[0];event.target.value='';if(!file)return;
    archivoXmlController.current?.abort();
    const controller=new AbortController();archivoXmlController.current=controller;
    setCargandoXml(true);setError('');
    try{
      if(file.size>2*1024*1024)throw new Error('El XML debe tener como máximo 2 MB.');
      const xml=await file.text();if(controller.signal.aborted)return;
      const compra=leerFacturaCompraXml(xml,documentoId);
      const doc=compra.documento;
      if(documentos.some(d=>d.prov_doc===doc.prov_doc && String(d.doc_serie).toUpperCase()===doc.doc_serie.toUpperCase()
        && String(d.doc_numero).replace(/^0+(?=\d)/,'')===String(doc.doc_numero).replace(/^0+(?=\d)/,''))){
        throw new Error('Esta factura ya está agregada a la guía.');
      }
      setCompraXml(compra);setSelectorAbierto(true);
    }catch(err){if(!controller.signal.aborted)setError(err.message);}
    finally{if(!controller.signal.aborted)setCargandoXml(false);}
  };
  const quitarFactura = (index) => {
    if (items.some((item) => Number(item.doc_item)===index+1)) { setError("Quita primero los ítems asociados a esa factura."); return; }
    setDocumentos((prev) => prev.filter((_,i)=>i!==index));
    setItems((prev) => prev.map((item)=>({...item,doc_item:Number(item.doc_item)>index+1 ? Number(item.doc_item)-1 : item.doc_item})));
  };
  const cambiarBusqueda = (setter,value) => {
    if(actualizando)return;
    busquedaController.current?.abort();
    setter(value);setResultados([]);setResumenBusqueda(null);setBusquedaRealizada(false);setErrorBusqueda('');setBuscando(false);
  };
  const buscarFacturas = async () => {
    setCompraXml(null);
    setErrorBusqueda('');setResultados([]);setResumenBusqueda(null);setBusquedaRealizada(false);
    if(!todosPeriodos && !/^\d{4}-(0[1-9]|1[0-2])$/.test(periodoSire)){setErrorBusqueda('Selecciona el período SIRE de las compras.');return;}
    if(tipoBusqueda==='ruc' && !/^\d{11}$/.test(buscar.trim())){setErrorBusqueda('Ingresa los 11 dígitos del RUC del proveedor, sin espacios ni guiones.');return;}
    if(tipoBusqueda==='proveedor' && buscar.trim().length<2){setErrorBusqueda('Escribe al menos dos letras del nombre del proveedor.');return;}
    if(tipoBusqueda==='comprobante' && (!/^[A-Z0-9]{1,20}$/i.test(serieBusqueda.trim()) || !/^\d{1,30}$/.test(numeroBusqueda.trim()))){setErrorBusqueda('Ingresa la serie y el número por separado; por ejemplo F001 y 123.');return;}
    busquedaController.current?.abort();
    const controller=new AbortController();busquedaController.current=controller;setBuscando(true);
    try {
      const response = await apiGre(backHost,[...rutaGreComercial(idAnfitrion,idInvitado,documentoId),"compras","cache"],{
        signal:controller.signal,query:{periodo:todosPeriodos ? '*' : periodoSire,tipo_busqueda:tipoBusqueda,incluir_resumen:'1',
          buscar:tipoBusqueda==='comprobante' ? '' : buscar.trim(),
          ...(tipoBusqueda==='comprobante' ? {serie:serieBusqueda.trim().toUpperCase(),numero:numeroBusqueda.trim()} : {})},
      });
      if(controller.signal.aborted)return;
      if(Array.isArray(response))throw new Error('El servidor usa una versión anterior del buscador. Actualiza el backend comercial para habilitar los filtros de búsqueda.');
      const data=response?.data;
      if(!Array.isArray(data))throw new Error('El servidor no devolvió un listado válido de facturas.');
      setResultados(data);setResumenBusqueda(response?.meta || null);setBusquedaRealizada(true);setSelectorAbierto(data.length>0);
    } catch(err) { if(!controller.signal.aborted)setErrorBusqueda(err.message); }
    finally { if(!controller.signal.aborted)setBuscando(false); }
  };
  const actualizarCompras = async () => {
    if(actualizando)return;
    if(todosPeriodos || !/^\d{4}-(0[1-9]|1[0-2])$/.test(periodoSire)){setErrorCarga('Selecciona un período concreto para actualizar las compras.');return;}
    busquedaController.current?.abort();setBuscando(false);setResultados([]);setResumenBusqueda(null);setBusquedaRealizada(false);setErrorBusqueda('');
    cargaController.current?.abort();
    const controller=new AbortController();cargaController.current=controller;
    setActualizando(true);setErrorCarga('');setMensajeCarga('Solicitando la propuesta de compras a SUNAT...');
    try {
      const carga=await actualizarCacheCompras(
        (path,options)=>apiGre(backHost,[...rutaGreComercial(idAnfitrion,idInvitado,documentoId),...path],options),
        {periodo:periodoSire,signal:controller.signal,carga:cargaActual,onProgress:actual=>{
          if(controller.signal.aborted)return;
          setCargaActual(actual);
          setMensajeCarga(`SUNAT está preparando las compras de ${periodoSire}. La última carga disponible se conserva durante la actualización.`);
        }});
      if(controller.signal.aborted)return;
      if(!carga){setMensajeCarga('SUNAT continúa preparando la propuesta. Pulsa Consultar actualización para continuar con el mismo ticket.');return;}
      setCargaActual(carga);
      setMensajeCarga(carga.activa ? `Compras actualizadas: ${carga.cantidad_registros} comprobante(s) del período ${periodoSire}.`
        : 'Ya hay una actualización más reciente disponible. La búsqueda usará esa carga.');
      const filtroValido=tipoBusqueda==='ruc' ? /^\d{11}$/.test(buscar.trim()) : tipoBusqueda==='proveedor' ? buscar.trim().length>=2
        : /^[A-Z0-9]{1,20}$/i.test(serieBusqueda.trim()) && /^\d{1,30}$/.test(numeroBusqueda.trim());
      if(filtroValido)await buscarFacturas();
    } catch(err) {if(!controller.signal.aborted){setErrorCarga(err.message);setMensajeCarga('');}}
    finally {if(!controller.signal.aborted)setActualizando(false);}
  };
  const enterBusqueda=(event)=>{if(event.key==='Enter'){event.preventDefault();if(!buscando && !actualizando)buscarFacturas();}};
  const alcanceBusqueda=todosPeriodos ? 'todos los períodos cargados' : `el período ${periodoSire}`;
  const mensajeSinResultados=()=>{
    switch(resumenBusqueda?.diagnostico){
      case 'SIN_COMPRAS_CARGADAS':return `No hay comprobantes cargados en la caché comercial para ${alcanceBusqueda} de esta empresa. Selecciona el período y pulsa Actualizar compras SUNAT para obtener la propuesta.`;
      case 'SIN_FACTURAS_DISPONIBLES':return `Hay comprobantes cargados para ${alcanceBusqueda}, pero no hay facturas de compra disponibles en la caché comercial.`;
      case 'OTRO_PERIODO':return `No hay coincidencias en ${periodoSire}. Hay facturas coincidentes en: ${resumenBusqueda.periodos_con_coincidencias.join(', ')}. Activa Todos los períodos cargados para consultarlas.`;
      default:return `No se encontraron facturas para esta búsqueda en ${alcanceBusqueda}. Revisa el RUC y el período; pulsa Actualizar compras SUNAT para traer las compras más recientes.`;
    }
  };
  const guardar = async (event) => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const path = [...rutaGreComercial(idAnfitrion,idInvitado,documentoId),"guias", ...(detalle ? [detalle.periodo,detalle.cod,detalle.serie,detalle.numero] : [])];
      const payload = { ...form, documentos: documentos.map(({guardado,desdeXml,...d},i)=>({...d,doc_item:i+1})),
        items: items.map(({item,doc_item,id_producto,descripcion,cantidad,cont_und,peso,cod_proveedor})=>({item,doc_item:doc_item === '' ? null : doc_item,id_producto,descripcion,cantidad,cont_und,peso,cod_proveedor})),
        ...(detalle ? {version:detalle.version} : {}) };
      const data = await apiGre(backHost,path,{method:detalle ? "PUT" : "POST",body:payload});
      onSaved(data);
    } catch(err) { setError(err.message); }
    finally { setSaving(false); }
  };

  return <Box component="form" aria-label="Formulario de guía comercial" onSubmit={guardar} sx={{display:"flex",flexDirection:"column",gap:0.5,flex:1,minHeight:0,overflow:"hidden"}}>
    {error && <Alert severity="error">{error}</Alert>}
    {!catalogos && !error && <CircularProgress size={24} aria-label="Cargando catálogos" />}
    {catalogos?.aviso && <Alert severity="warning">{catalogos.aviso}</Alert>}
    {catalogos && !esquemaDisponible && <Alert severity="warning">Falta habilitar el esquema de guías comerciales en esta base de datos.</Alert>}
    <Box sx={{...scrollSx,minWidth:0,minHeight:0,flex:1,overflowY:"auto",p:0.3,overscrollBehaviorY:"contain"}}>
    <Box component="fieldset" disabled={saving} sx={{border:0,p:0,m:0,minWidth:0,display:"grid",gap:0.65}}>
      <GreSection icon={<MapPin size={15} />} title="Datos del traslado">
        <Typography sx={{fontSize:12,color:palette.muted}}>Emisión: {fechaGre(detalle?.fecha_emision || catalogos?.fecha)} · El número se asigna al guardar · Transporte público</Typography>
        <Box sx={gridSx}>
          {input("serie","Serie GRE",{select:true,required:true,disabled:Boolean(detalle),children:[...new Set([form.serie,...(catalogos?.series || []).map((s)=>s.codigo)].filter(Boolean))].map((serie)=><MenuItem key={serie} value={serie}>{serie}</MenuItem>)})}
          {input("fecha_traslado","Fecha de traslado",{type:"date",required:true,InputLabelProps:{shrink:true},inputProps:{min:detalle?.fecha_emision || catalogos?.fecha}})}
          {selectCatalog("guia_motivo_id","Motivo de traslado",catalogos?.motivos)}
        </Box>
        <Typography sx={{fontSize:12,color:palette.muted}}>{!form.guia_motivo_id ? "Selecciona el motivo de esta guía comercial." : esCompra ? "Compra: agrega las facturas de proveedores y asocia cada ítem a su factura." : "Registra los bienes del traslado. Las facturas de proveedores son un sustento opcional."}</Typography>
        <Box sx={{...gridSx,gridTemplateColumns:{xs:"1fr",md:"1fr 2fr"}}}>
          {selectCatalog("partida_ubigeo","Ubigeo de partida",catalogos?.ubigeos)}{input("partida_direccion","Dirección de partida",{required:true})}
          {selectCatalog("llegada_ubigeo","Ubigeo de llegada",catalogos?.ubigeos)}{input("llegada_direccion","Dirección de llegada",{required:true})}
        </Box>
      </GreSection>
      <GreSection icon={<UserRound size={15} />} title="Transportista y destinatario">
        <Box sx={{...gridSx,gridTemplateColumns:{xs:'minmax(0,1fr)',md:'minmax(0,1fr) minmax(0,1fr) 180px'}}}>
          {['transportista','destinatario'].map(tipo=>{
            const esTransportista=tipo==='transportista',campoDoc=esTransportista?'transp_ruc':'destinatario_ruc_dni';
            const campoNombre=esTransportista?'transp_razon_social':'destinatario_razon_social';
            const buscandoDoc=Boolean(buscandoDocumentos[tipo]);
            return <Box key={tipo} sx={{minWidth:0,display:'grid',gap:0.25}}>
              {input(campoDoc,esTransportista?'RUC transportista':'DNI / RUC destinatario',{
                required:true,placeholder:esTransportista?'11 dígitos':'8 u 11 dígitos',
                inputProps:{maxLength:11,inputMode:'numeric',pattern:esTransportista?'[0-9]{11}':'(?:[0-9]{8}|[0-9]{11})'},
                onChange:e=>cambiarDocumento(tipo,e.target.value),
                onKeyDown:e=>{if(e.key==='Enter'){e.preventDefault();consultarDocumento(tipo,form[campoDoc]);}},
                InputProps:{endAdornment:<InputAdornment position="end"><IconButton type="button" size="small"
                  title={`Buscar ${tipo}`} aria-label={`Buscar ${tipo}`} disabled={buscandoDoc || saving}
                  onClick={()=>consultarDocumento(tipo,form[campoDoc])} sx={{color:palette.accent,p:0.4}}>
                  {buscandoDoc?<CircularProgress size={16}/>:<Search size={16}/>}</IconButton></InputAdornment>},
              })}
              {input(campoNombre,esTransportista?'Razón social':'Nombre / razón social',{
                required:true,placeholder:buscandoDoc?'Buscando…':'Completa o corrige el nombre',
              })}
              {erroresDocumento[tipo] && <Alert severity="warning">{erroresDocumento[tipo]}</Alert>}
            </Box>;
          })}
          {input('transp_mtc','Registro MTC',{placeholder:'Opcional'})}
        </Box>
      </GreSection>
      {form.guia_motivo_id && !esCompra && <FormControlLabel control={<Checkbox checked={mostrarFacturas} disabled={documentos.length>0} onChange={(e)=>setVincularFacturas(e.target.checked)} sx={{color:palette.muted}} />} label="Vincular facturas de compra como sustento (opcional)" />}
      {mostrarFacturas && <GreSection icon={<Files size={15} />} title={esCompra ? "Facturas de proveedores" : "Facturas de compra de sustento (opcional)"}>
        <PortalTokenStatus statusUrl={`${backHost}/${[...rutaGreComercial(idAnfitrion,idInvitado,documentoId),'compras','portal','sesion'].map(encodeURIComponent).join('/')}`}
          generateUrl={`${backHost}/${[...rutaGreComercial(idAnfitrion,idInvitado,documentoId),'compras','portal','sesion'].map(encodeURIComponent).join('/')}`}
          disabled={saving || actualizando} revision={selectorAbierto}/>
        <Typography sx={{fontSize:12,color:palette.muted}}>Actualiza las compras del período desde SUNAT y busca las facturas en la caché comercial de esta empresa.</Typography>
        <Box component="fieldset" disabled={actualizando} sx={{border:0,p:0,m:0,minWidth:0,display:'grid',gap:0.5}}>
        <Box sx={gridSx}>
          <TextField type="month" label="Período SIRE" value={periodoSire} disabled={todosPeriodos || actualizando} onChange={(e)=>cambiarBusqueda(setPeriodoSire,e.target.value)} size="small" InputLabelProps={{shrink:true}} />
          <TextField label="Buscar por" select disabled={actualizando} value={tipoBusqueda} onChange={(e)=>cambiarBusqueda(setTipoBusqueda,e.target.value)}><MenuItem value="ruc">RUC del proveedor</MenuItem><MenuItem value="proveedor">Nombre del proveedor</MenuItem><MenuItem value="comprobante">Serie y número de factura</MenuItem></TextField>
          <FormControlLabel control={<Checkbox checked={todosPeriodos} disabled={actualizando} onChange={(e)=>cambiarBusqueda(setTodosPeriodos,e.target.checked)} />} label="Todos los períodos cargados" />
        </Box>
        <Box sx={{...gridSx,gridTemplateColumns:{xs:'minmax(0,1fr)',md:tipoBusqueda==='comprobante' ? 'minmax(0,1fr) minmax(0,1fr) auto' : 'minmax(0,1fr) auto'}}}>
          {tipoBusqueda==='comprobante' ? <><TextField label="Serie factura" placeholder="Ej. F001" value={serieBusqueda} onChange={(e)=>cambiarBusqueda(setSerieBusqueda,e.target.value.toUpperCase())} onKeyDown={enterBusqueda} inputProps={{maxLength:20}} /><TextField label="Número factura" placeholder="Ej. 123 o 00000123" value={numeroBusqueda} onChange={(e)=>cambiarBusqueda(setNumeroBusqueda,e.target.value)} onKeyDown={enterBusqueda} inputProps={{inputMode:'numeric',maxLength:30}} /></>
            : <TextField label={tipoBusqueda==='ruc' ? 'RUC proveedor' : 'Proveedor'} placeholder={tipoBusqueda==='ruc' ? 'Ej. 20123456789 (11 dígitos)' : 'Ej. Comercial del Norte'} value={buscar} onChange={(e)=>cambiarBusqueda(setBuscar,e.target.value)} onKeyDown={enterBusqueda} inputProps={{inputMode:tipoBusqueda==='ruc' ? 'numeric' : 'text',maxLength:tipoBusqueda==='ruc' ? 11 : 100}} />}
          <Button type="button" onClick={buscarFacturas} disabled={buscando} startIcon={<Search size={16} />} sx={{...buttonSx,minHeight:34}}>{buscando ? "Buscando..." : "Buscar facturas"}</Button>
        </Box>
        </Box>
        <Button type="button" onClick={actualizarCompras} disabled={actualizando || buscando || todosPeriodos} startIcon={actualizando ? <CircularProgress size={16} /> : <RefreshCw size={16} />} sx={{...buttonSx,justifySelf:'start',minHeight:34}}>{actualizando ? 'Actualizando compras...' : cargaActual?.estado==='CARGANDO' ? 'Consultar actualización' : 'Actualizar compras SUNAT'}</Button>
        {mensajeCarga && <Alert severity={cargaActual?.estado==='COMPLETA' ? 'success' : 'info'}>{mensajeCarga}</Alert>}
        {errorCarga && <Alert severity="error">{errorCarga}</Alert>}
        {resumenBusqueda?.cargas?.map(carga=><Typography key={carga.id_carga} sx={{fontSize:11,color:palette.muted}}>Caché {carga.periodo}: {carga.cantidad_registros} comprobante(s) · Actualizada: {carga.fecha_activacion ? new Date(carga.fecha_activacion).toLocaleString('es-PE',{timeZone:'America/Lima'}) : '—'}</Typography>)}
        <Typography sx={{fontSize:11,color:palette.muted}}>{tipoBusqueda==='ruc' ? 'Ingresa solo el RUC de 11 dígitos, sin guiones ni espacios.' : tipoBusqueda==='proveedor' ? 'Ingresa una parte del nombre o razón social; mínimo dos letras.' : 'Escribe serie y número en sus campos. No necesitas completar los ceros iniciales del número.'}</Typography>
        {errorBusqueda && <Alert severity="error">{errorBusqueda}</Alert>}
        {busquedaRealizada && !resultados.length && <Alert severity="info">{mensajeSinResultados()}</Alert>}
        {busquedaRealizada && resultados.length>0 && <Typography sx={{fontSize:12,color:palette.text}}>{resultados.length} factura(s) encontrada(s) en {alcanceBusqueda}.{resumenBusqueda?.truncado ? ` Se muestran las primeras ${resumenBusqueda.limite} de ${resumenBusqueda.total}; precisa la búsqueda.` : ''}</Typography>}
        {resultados.length>0 && <Button type="button" onClick={()=>setSelectorAbierto(true)} disabled={actualizando || buscando} startIcon={<Plus size={16}/>} sx={{...buttonSx,justifySelf:'start'}}>Seleccionar otra factura</Button>}
        <Divider sx={{borderColor:palette.borderSoft}} />
        {documentos.map((doc,index)=><Box key={index} sx={{...sectionSx,p:0.4,bgcolor:palette.surfaceAlt}}>
          <Box sx={{display:'flex',alignItems:'center',gap:0.75,minWidth:0}}>
            <Box sx={{flex:1,minWidth:0,overflowX:'auto'}}>
              <Typography sx={{fontSize:12,whiteSpace:'nowrap',lineHeight:1.4}}>
                <Box component="span" sx={{fontWeight:800}}>{doc.doc_serie}-{doc.doc_numero}</Box> · {doc.prov_doc} · {doc.prov_razon_social} · {fechaGre(doc.fecha_emision)} · {doc.moneda} {doc.total}
              </Typography>
            </Box>
            <Button type="button" aria-label={`Quitar factura ${doc.doc_serie}-${doc.doc_numero}`} onClick={()=>quitarFactura(index)} sx={{...dangerButtonSx,minWidth:28,minHeight:28,p:0.4,flexShrink:0}}><Trash2 size={14}/></Button>
          </Box>
          {doc.origen_dato!=="SIRE" && !doc.desdeXml && <Box sx={gridSx}>{[["prov_doc","RUC proveedor"],["prov_razon_social","Razón social"],["doc_serie","Serie factura"],["doc_numero","Número factura"],["fecha_emision","Emisión factura"],["moneda","Moneda"],["total","Total factura"]].map(([key,label])=><TextField key={key} label={label} value={doc[key]} onChange={(e)=>changeDoc(index,key,e.target.value)} type={key==="fecha_emision" ? "date" : "text"} InputLabelProps={key==="fecha_emision" ? {shrink:true} : undefined} required size="small" />)}</Box>}
        </Box>)}
        <Box sx={{display:'flex',gap:0.5,flexWrap:'wrap'}}>
          <Button component="label" disabled={saving || actualizando || buscando || cargandoXml} startIcon={cargandoXml?<CircularProgress size={15}/>:<FileUp size={16}/>}
            sx={buttonSx}>{cargandoXml?'Leyendo XML…':'Cargar desde XML'}
            <input hidden type="file" accept=".xml,application/xml,text/xml" aria-label="Cargar factura desde XML"
              disabled={saving || actualizando || buscando || cargandoXml} onChange={cargarFacturaXml}/>
          </Button>
          <Button onClick={()=>setDocumentos((prev)=>[...prev,emptyDoc()])} startIcon={<Plus size={16} />} sx={buttonSx}>Agregar factura manual</Button>
        </Box>
      </GreSection>}
      <GreSection icon={<Package size={15} />} title="Ítems de la guía" extra={<Typography sx={{fontSize:12,fontWeight:700,color:palette.accent,whiteSpace:"nowrap"}}>Peso: {pesoTotal} kg</Typography>}>
        <Box sx={{minWidth:0}}><DataTable theme="transportesDark" columns={columnasItems} data={items.map((item,indice)=>({...item,indice}))}
          keyField="indice" customStyles={greTableStyles} responsive highlightOnHover
          noDataComponent={<Typography sx={{py:3,fontSize:12,color:palette.muted}}>Agrega los productos que se trasladarán en esta guía.</Typography>}/></Box>
        {!esCompra && <Button onClick={()=>setItems((prev)=>[...prev,emptyItem()])} disabled={!form.guia_motivo_id} startIcon={<Plus size={16} />} sx={{...buttonSx,justifySelf:"start"}}>Agregar ítem</Button>}
      </GreSection>
      {input("glosa","Observaciones",{multiline:true,minRows:1})}
    </Box>
    </Box>
    <AdminGreCompraSelector open={selectorAbierto} facturas={resultados} documentos={documentos} unidades={catalogos?.unidades || []}
      compraXml={compraXml}
      backHost={backHost} idAnfitrion={idAnfitrion} idInvitado={idInvitado} documentoId={documentoId}
      onClose={()=>{setSelectorAbierto(false);setCompraXml(null);}} onAccept={agregarProductosFactura}/>
    <Box sx={footerSx}>
      <Button onClick={onCancel} disabled={saving} startIcon={<X size={16} />} sx={{...buttonSx,minHeight:36}}>Cancelar</Button>
      <Button type="submit" startIcon={<Save size={16} />} disabled={saving || actualizando || Object.values(buscandoDocumentos).some(Boolean) || !form.transp_razon_social || !form.destinatario_razon_social || !esquemaDisponible || !form.guia_motivo_id || !catalogos?.motivos?.length || (esCompra && !documentos.length) || !items.length} sx={primaryButtonSx}>{saving ? "Guardando..." : detalle ? `Guardar ${greComprobante(detalle)}` : "Guardar guía de remisión"}</Button>
    </Box>
  </Box>;
}
