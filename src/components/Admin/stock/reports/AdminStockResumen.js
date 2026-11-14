import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Box, LinearProgress, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowDownToLine, ArrowUpFromLine, Package } from 'lucide-react';
import axios from 'axios';
import TrFiltros from '../../transporte/common/components/TrFiltros';
import { ResumenCard } from '../../venta/list/AdminVentaListToolbar';
import palette from '../../../../theme/palette';

const api = process.env.BACK_HOST || 'https://xpertcont-backend-js-production-50e6.up.railway.app';
const cantidad = new Intl.NumberFormat('es-PE', { maximumFractionDigits: 3 });
const panelSx = { minWidth: 0, p: 1.5, border: `1px solid ${palette.borderSoft}`, borderRadius: palette.radius.listCard, backgroundColor: palette.surface };
const tituloSx = { color: palette.text, fontWeight: 800, mb: 1 };
const celdaSx = { color: palette.text, borderColor: palette.borderSoft, fontSize: 13, fontVariantNumeric: 'tabular-nums' };
const enlaceSx = {
  border: 0, p: 0, color: palette.accent, background: 'transparent', cursor: 'pointer', font: 'inherit', textAlign: 'left',
  '&:hover': { textDecoration: 'underline' },
};

function ultimoDia(periodo) {
  const [anio, mes] = periodo.split('-').map(Number);
  return `${periodo}-${new Date(anio, mes, 0).getDate()}`;
}

function SaldoTabla({ filas, verKardex, minimo }) {
  return (
    <Box sx={{ overflowX: 'auto', maxHeight: 380 }}>
      <Table size="small" stickyHeader aria-label={minimo ? 'Productos en mínimo' : 'Saldos negativos'}>
        <TableHead><TableRow>
          {(minimo ? ['Producto', 'Saldo empresa', 'Mínimo', 'Faltante'] : ['Producto', 'Almacén', 'Saldo']).map((label, i) =>
            <TableCell key={label} align={i >= (minimo ? 1 : 2) ? 'right' : 'left'} sx={{ ...celdaSx, backgroundColor: palette.surfaceAlt, fontWeight: 700 }}>{label}</TableCell>
          )}
        </TableRow></TableHead>
        <TableBody>
          {filas.map((row) => (
            <TableRow key={JSON.stringify([row.id_producto, row.id_almacen])}>
              <TableCell sx={celdaSx}>
                {minimo ? (row.nombre_producto || row.id_producto) : (
                  <Box component="button" type="button" title="Ver Kardex" onClick={() => verKardex(row)} sx={enlaceSx}>
                    {row.nombre_producto || row.id_producto}
                  </Box>
                )}
                <Typography sx={{ fontSize: 11, color: palette.muted }}>{row.id_producto} · {row.cont_und}</Typography>
                {minimo && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                  {row.almacenes.map((almacen) => (
                    <Box key={almacen.id_almacen} component="button" type="button" title={`Ver Kardex · ${almacen.almacen}`}
                      onClick={() => verKardex(almacen)} sx={{ ...enlaceSx, fontSize: 11 }}>
                      {almacen.almacen}: {cantidad.format(almacen.saldo)}
                    </Box>
                  ))}
                </Box>}
              </TableCell>
              <TableCell align={minimo ? 'right' : 'left'} sx={celdaSx}>{minimo ? cantidad.format(row.saldo) : row.almacen}</TableCell>
              <TableCell align="right" sx={celdaSx}>{cantidad.format(minimo ? row.stock_minimo : row.saldo)}</TableCell>
              {minimo && <TableCell align="right" sx={celdaSx}>{cantidad.format(row.stock_minimo - row.saldo)}</TableCell>}
            </TableRow>
          ))}
          {!filas.length && <TableRow><TableCell colSpan={minimo ? 4 : 3} sx={celdaSx}>Sin productos para revisar.</TableCell></TableRow>}
        </TableBody>
      </Table>
    </Box>
  );
}

function Actividad({ serie, corte, verMovimientos }) {
  const porDia = new Map(serie.map((fila) => [fila.dia, fila]));
  const maximo = Math.max(1, ...serie.flatMap((fila) => [fila.entradas, fila.salidas]));
  return (
    <Box sx={{ overflowX: 'auto' }}>
      <Box sx={{ display: 'flex', gap: 0.65, minWidth: Number(corte.slice(-2)) * 26 }}>
        {Array.from({ length: Number(corte.slice(-2)) }, (_, i) => {
          const dia = i + 1;
          const { entradas = 0, salidas = 0 } = porDia.get(dia) || {};
          const fecha = `${corte.slice(0, 8)}${String(dia).padStart(2, '0')}`;
          const etiqueta = `Día ${dia} · ${entradas} entradas · ${salidas} salidas`;
          return (
            <Box key={dia} component="button" type="button" aria-label={etiqueta} title={etiqueta}
              onClick={() => verMovimientos('', fecha, true)}
              sx={{ ...enlaceSx, flex: 1, display: 'grid', gap: 0.5, minWidth: 21, textAlign: 'center' }}>
              <Box component="span" sx={{ height: 108, display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: '2px', borderBottom: `1px solid ${palette.borderSoft}` }}>
                <Box component="span" sx={{ width: '34%', height: `${100 * entradas / maximo}%`, bgcolor: palette.success }} />
                <Box component="span" sx={{ width: '34%', height: `${100 * salidas / maximo}%`, bgcolor: palette.warning }} />
              </Box>
              <Box component="span" sx={{ color: palette.muted, fontSize: 11 }}>{dia}</Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );
}

export default function AdminStockResumen() {
  const { id_anfitrion, id_invitado } = useParams();
  const navigate = useNavigate();
  const hoy = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Lima' }).format(new Date());
  const [periodos, setPeriodos] = useState([]);
  const [empresas, setEmpresas] = useState([]);
  const [periodo, setPeriodo] = useState('');
  const [empresa, setEmpresa] = useState('');
  const [corte, setCorte] = useState('');
  const [datos, setDatos] = useState(null);
  const [errorCatalogo, setErrorCatalogo] = useState(false);
  const [errorConsulta, setErrorConsulta] = useState(false);
  const [alerta, setAlerta] = useState('minimo');
  const cambiarPeriodo = (value) => {
    setPeriodo(value);
    setCorte(value === hoy.slice(0, 7) ? hoy : ultimoDia(value));
  };

  useEffect(() => {
    const controller = new AbortController();
    const config = { signal: controller.signal };
    Promise.all([
      axios.get(`${api}/usuario/periodos/${id_anfitrion}`, config),
      axios.get(`${api}/usuario/contabilidades/${id_anfitrion}/${id_invitado}`, config),
    ]).then(([{ data: periodos }, { data: empresas }]) => {
      if (controller.signal.aborted) return;
      const periodoGuardado = sessionStorage.getItem('periodo_trabajo');
      const empresaGuardada = sessionStorage.getItem('contabilidad_trabajo');
      const periodoInicial = periodos.find((item) => item.periodo === periodoGuardado)?.periodo || periodos[0]?.periodo;
      setPeriodos(periodos);
      setEmpresas(empresas);
      if (periodoInicial) {
        setPeriodo(periodoInicial);
        setCorte(periodoInicial === hoy.slice(0, 7) ? hoy : ultimoDia(periodoInicial));
      }
      setEmpresa(empresas.find((item) => item.documento_id === empresaGuardada)?.documento_id || empresas[0]?.documento_id || '');
      setErrorCatalogo(!periodos.length || !empresas.length);
    }).catch(() => {
      if (!controller.signal.aborted) setErrorCatalogo(true);
    });
    return () => controller.abort();
  }, [id_anfitrion, id_invitado, hoy]);

  useEffect(() => {
    setDatos(null);
    setErrorConsulta(false);
    if (!periodo || !empresa || !corte || corte.slice(0, 7) !== periodo) return;
    const controller = new AbortController();
    axios.get(`${api}/ad_stockresumen/${periodo}/${id_anfitrion}/${empresa}/${corte}`, { signal: controller.signal })
      .then(({ data }) => {
        if (!Array.isArray(data.inventario) || !Array.isArray(data.serie) || !Array.isArray(data.recientes)) throw new Error('Respuesta inválida');
        if (!controller.signal.aborted) setDatos(data);
      }).catch(() => {
        if (!controller.signal.aborted) setErrorConsulta(true);
      });
    return () => controller.abort();
  }, [periodo, empresa, corte, id_anfitrion]);

  const saldos = useMemo(() => {
    const consolidados = new Map();
    const negativos = [];
    for (const row of datos?.inventario ?? []) {
      const saldo = Number(row.saldo);
      if (saldo < 0) negativos.push({ ...row, saldo });
      const anterior = consolidados.get(row.id_producto);
      if (anterior) {
        anterior.saldo += saldo;
        anterior.almacenes.push(row);
      } else {
        consolidados.set(row.id_producto, { ...row, saldo, almacenes: [row] });
      }
    }
    const minimos = [...consolidados.values()].filter((row) =>
      Number(row.stock_minimo) > 0 && row.saldo >= 0 && row.saldo <= Number(row.stock_minimo));
    return { minimos, negativos: negativos.sort((a, b) => a.saldo - b.saldo) };
  }, [datos]);

  const verKardex = (row) => navigate(`/ad_stockrepkardex/${id_anfitrion}/${periodo}/${empresa}/${corte.slice(-2)}/${encodeURIComponent(row.id_producto)}/${encodeURIComponent(row.id_almacen)}`);
  const verMovimientos = (tipo, fecha = corte, soloDia = false) => {
    const filtros = new URLSearchParams({ periodo, corte: fecha, tipo });
    if (soloDia) filtros.set('dia', fecha.slice(-2));
    navigate(`/ad_stock/${id_anfitrion}/${id_invitado}/${empresa}?${filtros}`);
  };
  const entradas = datos?.serie.reduce((total, dia) => total + dia.entradas, 0);
  const salidas = datos?.serie.reduce((total, dia) => total + dia.salidas, 0);

  return (
    <Box sx={{ width: '100%', maxWidth: 1440, mx: 'auto', minWidth: 0, p: { xs: 1, md: 1.5, xl: 2 } }}>
      <Typography component="h1" sx={{ color: palette.text, fontWeight: 800, fontSize: 22, mb: 1 }}>Resumen de stocks</Typography>
      <TrFiltros compact periodoTrabajo={periodo} periodoSelect={periodos} contabilidadTrabajo={empresa} contabilidadSelect={empresas}
        onPeriodoSelect={(value) => { if (value !== 'default') cambiarPeriodo(value); }}
        onContabilidadSelect={(value) => { if (value !== 'default') setEmpresa(value); }} />
      {periodo && (
        <TextField label="Fecha de corte" type="date" size="small" value={corte}
          InputLabelProps={{ shrink: true }}
          inputProps={{ min: `${periodo}-01`, max: periodo === hoy.slice(0, 7) ? hoy : ultimoDia(periodo) }}
          onChange={(event) => { if (event.target.value && event.target.validity.valid) setCorte(event.target.value); }}
          sx={{ mb: 1.5, '& .MuiInputBase-root': { color: palette.text, backgroundColor: palette.surface, colorScheme: 'dark' },
            '& .MuiInputLabel-root': { color: palette.muted }, '& fieldset': { borderColor: palette.border } }} />
      )}
      {(errorCatalogo || errorConsulta) && <Alert severity="error">{errorCatalogo ? 'No se encontraron períodos y empresas disponibles para consultar.' : 'No se pudo cargar el resumen de stocks.'}</Alert>}
      {!datos && !errorCatalogo && !errorConsulta && <LinearProgress aria-label="Cargando resumen" />}
      {datos && (
        <Box sx={{ display: 'grid', gap: 1.25 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: 0.75 }}>
            <ResumenCard label="En mínimo o por debajo" value={saldos.minimos.length} icon={Package} color={palette.warning} soft={palette.warningSoft} filter active={alerta === 'minimo'} onClick={() => setAlerta('minimo')} />
            <ResumenCard label="Saldos negativos" value={saldos.negativos.length} icon={AlertTriangle} color={palette.danger} soft={palette.dangerSoft} filter active={alerta === 'negativo'} onClick={() => setAlerta('negativo')} />
            <ResumenCard label="Entradas" value={entradas} icon={ArrowDownToLine} color={palette.success} soft={palette.successSoft} onClick={() => verMovimientos('entrada')} />
            <ResumenCard label="Salidas" value={salidas} icon={ArrowUpFromLine} color={palette.warning} soft={palette.warningSoft} onClick={() => verMovimientos('salida')} />
          </Box>
          <Box sx={panelSx}>
            <Typography component="h2" sx={tituloSx}>Entradas y salidas por día</Typography>
            <Typography sx={{ fontSize: 12, color: palette.muted, mb: 1 }}>Comprobantes vigentes · <Box component="span" sx={{ color: palette.success }}>Entradas</Box> · <Box component="span" sx={{ color: palette.warning }}>Salidas</Box></Typography>
            <Actividad serie={datos.serie} corte={corte} verMovimientos={verMovimientos} />
          </Box>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 1.25 }}>
            <Box sx={panelSx}>
              <Typography component="h2" sx={tituloSx}>{alerta === 'minimo' ? 'Productos en mínimo' : 'Saldos negativos por almacén'}</Typography>
              <SaldoTabla filas={alerta === 'minimo' ? saldos.minimos : saldos.negativos} verKardex={verKardex} minimo={alerta === 'minimo'} />
            </Box>
            <Box sx={panelSx}>
              <Typography component="h2" sx={tituloSx}>Últimos movimientos</Typography>
              <Box sx={{ overflowX: 'auto' }}>
                <Table size="small" aria-label="Últimos movimientos">
                  <TableHead><TableRow>{['Fecha', 'Comprobante', 'Motivo', 'Almacén'].map((label) =>
                    <TableCell key={label} sx={{ ...celdaSx, fontWeight: 700 }}>{label}</TableCell>
                  )}</TableRow></TableHead>
                  <TableBody>
                    {datos.recientes.map((row) => (
                      <TableRow key={row.comprobante}>
                        <TableCell sx={celdaSx}>{row.fecha.split('-').reverse().join('/')}</TableCell>
                        <TableCell sx={celdaSx}>
                          <Box component="button" type="button" sx={enlaceSx} onClick={() => navigate(`/ad_stock/${id_anfitrion}/${id_invitado}/${periodo}/${empresa}/${row.comprobante}/view`)}>{row.comprobante}</Box>
                        </TableCell>
                        <TableCell sx={celdaSx}>{row.motivo}</TableCell>
                        <TableCell sx={celdaSx}>{row.almacen}</TableCell>
                      </TableRow>
                    ))}
                    {!datos.recientes.length && <TableRow><TableCell colSpan={4} sx={celdaSx}>Sin movimientos en el período al corte.</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </Box>
            </Box>
          </Box>
        </Box>
      )}
    </Box>
  );
}
