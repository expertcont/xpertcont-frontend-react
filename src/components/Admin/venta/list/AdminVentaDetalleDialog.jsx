import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import palette from '../../../../theme/palette';
import { esNotaCredito, montoDocumento, numeroComprobanteVisible } from './AdminVentaTableColumns';

const monto = (value) => value == null ? '—' : Number(value).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const columnas = '32px minmax(0, 1fr) 75px 100px 110px';

export default function AdminVentaDetalleDialog({ venta, periodo, documentoId, idAnfitrion, backHost, onClose }) {
  const [items, setItems] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setCargando(true);
    setItems([]);
    setError('');
    const segmentos = [periodo, idAnfitrion, documentoId, venta.r_cod, venta.r_serie, venta.r_numero, venta.elemento];
    axios.get(`${backHost}/ad_ventadet/${segmentos.map(encodeURIComponent).join('/')}`, { signal: controller.signal })
      .then(({ data }) => {
        if (!Array.isArray(data)) throw new Error('Respuesta de detalle inválida');
        if (!controller.signal.aborted) setItems(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('No se pudo cargar el detalle de la venta.');
      })
      .finally(() => { if (!controller.signal.aborted) setCargando(false); });
    return () => controller.abort();
  }, [backHost, periodo, idAnfitrion, documentoId, venta, intento]);

  const moneda = venta.r_moneda || 'PEN';
  const nc = esNotaCredito(venta);
  return <Dialog open onClose={onClose} maxWidth="sm" fullWidth disableScrollLock
    aria-labelledby="venta-detalle-titulo"
    PaperProps={{ sx: { m: { xs: 1, sm: 3 }, width: { xs: 'calc(100% - 16px)', sm: '100%' }, maxHeight: '90dvh', backgroundColor: palette.surface, color: palette.text, border: `1px solid ${palette.borderSoft}`, borderRadius: palette.radius.listCard } }}>
    <DialogTitle id="venta-detalle-titulo" sx={{ px: { xs: 1.5, sm: 2 }, py: 1, borderBottom: `1px solid ${palette.borderSoft}` }}>
      <Typography component="span" sx={{ fontSize: '14px', lineHeight: 1.3 }}>Detalle de {numeroComprobanteVisible(venta)}</Typography>
      <Typography sx={{ color: palette.muted, fontSize: '12px', mt: 0.25, lineHeight: 1.3, overflowWrap: 'anywhere' }}>{venta.r_razon_social || 'Sin cliente'} · {moneda}</Typography>
    </DialogTitle>
    <DialogContent sx={{ px: { xs: 1.5, sm: 2 }, py: 0.5, '&.MuiDialogContent-root': { pt: 0.5 } }}>
      {cargando ? <Box role="status" sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 1, py: 2 }}><CircularProgress size={22} /><Typography>Cargando productos…</Typography></Box>
        : error ? <Alert severity="error" action={<Button onClick={() => setIntento(value => value + 1)}>Reintentar</Button>}>{error}</Alert>
          : !items.length ? <Typography sx={{ color: palette.muted, py: 1.5 }}>Sin detalle registrado.</Typography>
            : <Box>
              <Box sx={{ display: { xs: 'none', sm: 'grid' }, gridTemplateColumns: columnas, gap: 0.75, py: 0.5, color: palette.muted }}>
                {['Item', 'Producto', 'Cantidad', 'P. unitario', 'Importe'].map((label, index) => <Typography key={label} sx={{ fontSize: '11px', textAlign: index > 1 ? 'right' : 'left' }}>{label}</Typography>)}
              </Box>
              {items.map((item, index) => <Box key={item.item ?? index} sx={{ display: 'grid', gridTemplateColumns: { xs: '32px repeat(3, minmax(0, 1fr))', sm: columnas }, columnGap: 0.75, rowGap: 0.25, py: 0.5, borderBottom: `1px solid ${palette.borderSoft}`, alignItems: 'start' }}>
                <Typography sx={{ gridRow: { xs: '1 / span 2', sm: 'auto' }, fontSize: '12px', lineHeight: 1.3, fontVariantNumeric: 'tabular-nums', color: palette.muted, overflowWrap: 'anywhere' }}>{item.item ?? index + 1}</Typography>
                <Box sx={{ gridColumn: { xs: '2 / -1', sm: 'auto' }, minWidth: 0 }}>
                  <Typography sx={{ fontSize: '12px', lineHeight: 1.3, overflowWrap: 'anywhere' }}>{item.descripcion || 'Sin descripción'}</Typography>
                  {item.id_producto && <Typography sx={{ color: palette.muted, fontSize: '10.5px', overflowWrap: 'anywhere', mt: 0.125, lineHeight: 1.2 }}>{item.id_producto}</Typography>}
                </Box>
                {[
                  ['Cantidad', item.cantidad == null ? '—' : Number(item.cantidad)],
                  ['P. unitario', monto(item.precio_unitario)],
                  ['Importe', monto(item.precio_neto == null ? null : nc ? -Math.abs(Number(item.precio_neto)) : item.precio_neto)],
                ].map(([label, value], columna) => <Box key={label} sx={{ gridColumn: { xs: columna + 2, sm: 'auto' }, minWidth: 0, textAlign: { xs: 'left', sm: 'right' } }}>
                  <Typography sx={{ display: { xs: 'block', sm: 'none' }, color: palette.muted, fontSize: '10px' }}>{label}</Typography>
                  <Typography sx={{ fontSize: '12px', lineHeight: 1.3, fontVariantNumeric: 'tabular-nums', overflowWrap: 'anywhere' }}>{value}</Typography>
                </Box>)}
              </Box>)}
            </Box>}
    </DialogContent>
    <DialogActions sx={{ px: { xs: 1.5, sm: 2 }, py: 0.5, justifyContent: 'space-between', borderTop: `1px solid ${palette.borderSoft}`, gap: 1 }}>
      <Typography sx={{ color: nc ? palette.danger : palette.text, fontVariantNumeric: 'tabular-nums', fontSize: '13px' }}>Total: {monto(montoDocumento(venta))} {moneda}</Typography>
      <Button onClick={onClose} size="small" sx={{ color: palette.accent, minHeight: 28, py: 0.25 }}>Cerrar</Button>
    </DialogActions>
  </Dialog>;
}
