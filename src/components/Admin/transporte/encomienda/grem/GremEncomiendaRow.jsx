import { Box, Checkbox, Typography } from "@mui/material";
import { Calendar, MapPin } from "lucide-react";

import palette from "../../../../../theme/palette";
import { formatMoney } from "../../common/utils/trUtils";
import { destinoDesdeRuta, encomiendaDocumento, tieneGrem } from "./gremUtils";

export default function GremEncomiendaRow({ row, checked, onToggle, disponible: disponibleProp }) {
  const disponible = typeof disponibleProp === "boolean" ? disponibleProp : !tieneGrem(row);
  const comprobante = encomiendaDocumento(row) || "Sin comprobante";
  const destino = destinoDesdeRuta(row);
  const remitente = [row.cliente || "-", row.cliente_documento].filter(Boolean).join(" - ");
  const destinatario = [row.destinatario || "-", row.destinatario_documento].filter(Boolean).join(" - ");
  const textSx = { minWidth: 0, fontSize: 12, lineHeight: "20px" };

  return (
    <Box
      onClick={() => { if (disponible) onToggle(row); }}
      sx={{ width: "100%", minWidth: 0, py: 0.6, display: "flex", alignItems: "center", gap: 0.8,
        cursor: disponible ? "pointer" : "default", opacity: disponible ? 1 : 0.72 }}
    >
      <Checkbox
        checked={checked}
        disabled={!disponible}
        onClick={(event) => event.stopPropagation()}
        onChange={() => onToggle(row)}
        size="small"
        inputProps={{ "aria-label": `Seleccionar ${comprobante}` }}
        sx={{ p: 0.25, flexShrink: 0, color: palette.muted,
          "&.Mui-checked": { color: "#8fc7ff" }, "&.Mui-disabled": { color: palette.border } }}
      />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: "grid", gridTemplateColumns: "auto minmax(0, 1fr) minmax(0, 1fr) auto", gap: 1, alignItems: "center" }}>
          <Typography noWrap title={comprobante} sx={{ ...textSx, color: palette.text, fontWeight: 700 }}>
            {comprobante}
          </Typography>
          <Typography noWrap title={`Remitente: ${remitente}`} sx={{ ...textSx, color: palette.text }}>
            <Box component="span" sx={{ color: palette.muted }}>Rem: </Box>{remitente}
          </Typography>
          <Typography noWrap title={`Destinatario: ${destinatario}`} sx={{ ...textSx, color: palette.accent }}>
            <Box component="span" sx={{ color: palette.muted }}>Dest: </Box>{destinatario}
          </Typography>
          <Typography noWrap sx={{ ...textSx, color: palette.text, fontWeight: 800 }}>
            {formatMoney(row.r_monto_total ?? row.precio_neto)}
          </Typography>
        </Box>
        <Box sx={{ display: "grid", gridTemplateColumns: "minmax(0, 0.8fr) minmax(0, 1.5fr) auto", gap: 1, alignItems: "center", color: palette.muted }}>
          <Typography noWrap title={destino} sx={textSx}>
            <MapPin size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />{destino}
          </Typography>
          <Typography noWrap title={row.descripcion || "-"} sx={textSx}>
            {row.descripcion || "-"}
          </Typography>
          <Typography noWrap sx={textSx}>
            <Calendar size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />{row.fecha || "-"}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
