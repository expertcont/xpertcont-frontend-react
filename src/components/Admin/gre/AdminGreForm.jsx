import { useEffect, useState } from "react";
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from "@mui/material";
import { Files, Package, Pencil, X } from "lucide-react";
import DataTable from 'react-data-table-component';
import palette from "../../../theme/palette";
import { apiGre, destinatarioGre, estadoGre, fechaGre, greComprobante, rutaGreComercial } from "./greConsulta";
import AdminGreEditor from "./AdminGreEditor";
import {greTableStyles} from './greTableUi';
import { GreFormTheme, GreSection, buttonSx, dangerButtonSx, footerSx, primaryButtonSx, scrollSx, sectionSx } from "./greFormUi";

export default function AdminGreForm({ open, row, backHost, idAnfitrion, idInvitado, documentoId, periodo, onClose, onSaved }) {
  const [detalle, setDetalle] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const [anulando, setAnulando] = useState(false);
  const [confirmarAnulacion, setConfirmarAnulacion] = useState(false);

  useEffect(() => {
    setDetalle(null);
    setError("");
    setEditing(false);
    setConfirmarAnulacion(false);
    if (!open || !row) return undefined;
    const controller = new AbortController();
    setLoading(true);
    apiGre(backHost, [...rutaGreComercial(idAnfitrion,idInvitado,documentoId),"guias", row.periodo || periodo, row.cod, row.serie, row.numero], {signal:controller.signal})
      .then((data) => { if (!controller.signal.aborted) setDetalle(data); })
      .catch((err) => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [open, row, backHost, idAnfitrion, idInvitado, documentoId, periodo]);

  const anular = async () => {
    setAnulando(true); setError("");
    try {
      await apiGre(backHost,[...rutaGreComercial(idAnfitrion,idInvitado,documentoId),"guias",detalle.periodo,detalle.cod,detalle.serie,detalle.numero,"anular"],{method:"POST",body:{version:detalle.version}});
      onSaved({...detalle,estado:"ANULADA"});
    } catch(err) { setError(err.message); }
    finally { setAnulando(false); setConfirmarAnulacion(false); }
  };
  const editorVisible = open && (!row || editing);
  const cantidadLegible=new Intl.NumberFormat('es-PE',{maximumFractionDigits:2});
  const pesoLegible=new Intl.NumberFormat('es-PE',{maximumFractionDigits:3});
  const columnasItems=[
    {name:'Ítem',selector:r=>r.item,width:'65px',center:true},
    {name:'Descripción del producto',selector:r=>r.descripcion,minWidth:'250px',grow:2,wrap:true},
    {name:'Producto',selector:r=>r.id_producto || '—',minWidth:'110px'},
    {name:'Código proveedor',selector:r=>r.cod_proveedor || '—',minWidth:'140px'},
    {name:'Cantidad',selector:r=>cantidadLegible.format(Number(r.cantidad)),right:true,width:'110px'},
    {name:'Unidad',selector:r=>r.cont_und,width:'95px'},
    {name:'Peso (kg)',selector:r=>r.peso==null?'—':pesoLegible.format(Number(r.peso)),right:true,width:'120px'},
    {name:'Factura',selector:r=>{
      const doc=detalle?.documentos?.[Number(r.doc_item)-1];
      return doc?`${doc.doc_serie}-${doc.doc_numero}`:r.doc_item?`Factura ${r.doc_item}`:'—';
    },minWidth:'145px'},
  ];

  const fields = detalle ? [
    ["Emisión", `${fechaGre(detalle.fecha_emision)} ${detalle.hora_emision || ""}`],
    ["Fecha de traslado", fechaGre(detalle.fecha_traslado)],
    ["Destinatario", destinatarioGre(detalle)],
    ["Documento del destinatario", detalle.destinatario_ruc_dni],
    ["Motivo de traslado (código)", detalle.guia_motivo_id],
    ["Modalidad de traslado (código)", detalle.guia_modalidad_id],
    ["Punto de partida", [detalle.partida_ubigeo, detalle.partida_direccion].filter(Boolean).join(" · ")],
    ["Punto de llegada", [detalle.llegada_ubigeo, detalle.llegada_direccion].filter(Boolean).join(" · ")],
    ["Transportista", [detalle.transp_ruc, detalle.transp_razon_social].filter(Boolean).join(" · ")],
    ["Registro MTC", detalle.transp_mtc],
    ["Conductor", [detalle.conductor_dni, detalle.conductor_nombres, detalle.conductor_apellidos].filter(Boolean).join(" ")],
    ["Licencia / placa", [detalle.conductor_licencia, detalle.vehiculo_placa].filter(Boolean).join(" / ")],
    ["Peso total registrado", detalle.peso_total],
    ["Venta vinculada", [detalle.ref_cod, detalle.ref_serie, detalle.ref_numero].filter(Boolean).join("-")],
    ["Observaciones", detalle.glosa],
  ] : [];

  return (
    <GreFormTheme>
    <Dialog open={Boolean(open)} onClose={editorVisible || anulando ? undefined : onClose} fullWidth maxWidth={editorVisible ? "lg" : "md"} PaperProps={{ sx: {
      bgcolor: palette.surface, backgroundImage:"none", color: palette.text, border: `1px solid ${palette.border}`,
      borderRadius: palette.radius.modal, m:{xs:0.75,sm:2}, width:{xs:"calc(100% - 12px)",sm:"calc(100% - 32px)"}, maxHeight:"calc(100dvh - 24px)", overflow:"hidden", boxShadow:palette.shadowSoft,
    } }}>
      <DialogTitle component="div" sx={{p:{xs:0.65,sm:0.8},borderBottom:`1px solid ${palette.borderSoft}`,flexShrink:0}}>
        <Box sx={{display:"flex",gap:1,alignItems:"center"}}>
          <Box sx={{width:38,height:38,flexShrink:0,display:"grid",placeItems:"center",color:palette.accent,bgcolor:palette.accentSoft,border:`1px solid ${palette.accent}`,borderRadius:palette.radius.control}}><Files size={18} /></Box>
          <Box sx={{minWidth:0,flex:1}}>
            <Typography component="h2" sx={{m:0,color:palette.accent,fontWeight:900,fontSize:{xs:18,sm:20},lineHeight:1.1}}>{row ? `Guía de remisión ${greComprobante(row)}` : "Nueva guía de remisión"}</Typography>
            <Typography sx={{ color: palette.muted, fontSize: 11, mt: 0.4 }}>{editorVisible ? "Guía comercial adicional · Transporte público" : `Consulta · ${estadoGre(detalle || row || {})}`}</Typography>
          </Box>
          <Box component="span" sx={{px:0.8,py:0.45,borderRadius:palette.radius.control,bgcolor:editorVisible && row ? palette.warningSoft : palette.accentSoft,color:editorVisible && row ? palette.warning : palette.accent,fontSize:10,fontWeight:800,flexShrink:0}}>{editorVisible ? row ? "EDITAR" : "NUEVA" : "CONSULTA"}</Box>
        </Box>
      </DialogTitle>
      <DialogContent sx={{...scrollSx,p:{xs:0.6,sm:0.8},"&.MuiDialogContent-root":{pt:0.5},overscrollBehaviorY:"contain",...(editorVisible ? {display:"flex",flexDirection:"column",overflow:"hidden"} : {})}}>
        {editorVisible && <AdminGreEditor detalle={editing ? detalle : null} backHost={backHost} idAnfitrion={idAnfitrion} idInvitado={idInvitado} documentoId={documentoId} periodo={periodo} onSaved={onSaved} onCancel={editing ? ()=>setEditing(false) : onClose} />}
        {!editorVisible && loading && <Box role="status" sx={{ p: 4, textAlign: "center" }}><CircularProgress size={28} aria-label="Cargando guía" /></Box>}
        {error && <Alert severity="error">{error}</Alert>}
        {!editorVisible && detalle && <GreSection title="Datos de la guía" icon={<Files size={15} />}><Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 0.7 }}>
          {fields.map(([label, value]) => <Box key={label} sx={{...sectionSx,bgcolor:palette.bg,p:0.9}}>
            <Typography sx={{ color: palette.muted, fontSize: 10,textTransform:"uppercase",fontWeight:700 }}>{label}</Typography>
            <Typography sx={{ fontSize: 12.5, mt: 0.4, overflowWrap: "anywhere" }}>{value === null || value === undefined || value === "" ? "—" : value}</Typography>
          </Box>)}
        </Box></GreSection>}
        {!editorVisible && detalle && <Box sx={{mt:0.65,display:"grid",gap:0.65}}>
          <GreSection title={`Facturas relacionadas (${detalle.documentos?.length || 0})`} icon={<Files size={15} />}>
          {detalle.documentos?.map((doc)=><Box key={doc.doc_item} sx={{...sectionSx,p:0.5,bgcolor:palette.bg,overflowX:'auto'}}>
            <Typography sx={{fontSize:12,whiteSpace:'nowrap',lineHeight:1.4}}>
              <Box component="span" sx={{fontWeight:800}}>{doc.doc_serie}-{doc.doc_numero}</Box> · {doc.prov_doc} · {doc.prov_razon_social} · {fechaGre(doc.fecha_emision)} · {doc.moneda} {doc.total}
            </Typography>
          </Box>)}
          {!detalle.documentos?.length && <Typography sx={{fontSize:13,color:palette.muted}}>Sin facturas de compra asociadas.</Typography>}
          </GreSection>
          <GreSection title={`Ítems (${detalle.items?.length || 0})`} icon={<Package size={15} />}>
          <Box sx={{minWidth:0}}><DataTable theme="transportesDark" columns={columnasItems} data={detalle.items || []} keyField="item"
            customStyles={greTableStyles} responsive highlightOnHover pagination paginationPerPage={10} paginationRowsPerPageOptions={[10,20,50]}
            paginationComponentOptions={{rowsPerPageText:'Productos por página',rangeSeparatorText:'de'}}
            noDataComponent={<Typography sx={{py:3,fontSize:12,color:palette.muted}}>Sin ítems registrados.</Typography>}/></Box>
          </GreSection>
          {detalle.envio && <Alert severity="info">Estado: {detalle.envio.estado}{detalle.envio.ticket ? ` · Ticket: ${detalle.envio.ticket}` : ""}{detalle.envio.mensaje_respuesta ? ` · ${detalle.envio.mensaje_respuesta}` : ""}</Alert>}
        </Box>}
        {confirmarAnulacion && <Alert severity="warning" sx={{mt:2}} action={<Button onClick={anular} disabled={anulando} color="inherit">{anulando ? "Anulando..." : "Confirmar anulación"}</Button>}>Se anulará localmente esta guía pendiente. Su número seguirá consumido.</Alert>}
      </DialogContent>
      {!editorVisible && <DialogActions sx={footerSx}>
        {detalle?.editable && <><Button onClick={()=>setConfirmarAnulacion((v)=>!v)} disabled={anulando} sx={dangerButtonSx}>Anular guía</Button><Button onClick={()=>setEditing(true)} disabled={anulando} startIcon={<Pencil size={16} />} sx={primaryButtonSx}>Editar guía</Button></>}
        <Button onClick={onClose} disabled={anulando} startIcon={<X size={16} />} sx={buttonSx}>Cerrar</Button>
      </DialogActions>}
    </Dialog>
    </GreFormTheme>
  );
}
