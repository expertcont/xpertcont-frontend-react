import { useId, useMemo } from "react";
import { Box, TextField, Typography } from "@mui/material";
import { createTheme, ThemeProvider, useTheme } from "@mui/material/styles";
import palette, { getStoredThemeId, LIGHT_THEME_ID } from "../../../theme/palette";

// Referencia visual: TrEncomiendaModal y sus campos/secciones de captura.
// Componentes locales: no importan navegación, estado ni lógica de Transporte.
export const sectionSx = {
  p: { xs: 0.5, sm: 0.65 }, display: "grid", gap: 0.5, minWidth: 0,
  bgcolor: palette.overlaySoft, border: `1px solid ${palette.borderSoft}`,
  borderRadius: palette.radius.listCard,
};
export const gridSx = {
  display: "grid", gridTemplateColumns: { xs: "minmax(0,1fr)", md: "repeat(3,minmax(0,1fr))" },
  gap: 0.5, alignItems: "start",
};
export const buttonSx = {
  minHeight: 32, paddingBlock: "3px", paddingInline: "10px", gap: "5px", fontSize: "12px", fontWeight: 800, textTransform: "none",
  borderRadius: palette.radius.control, color: palette.muted,
  backgroundColor: palette.overlaySoft, border: `1px solid ${palette.borderSoft}`, boxShadow: "none",
  "&:hover": { color: palette.text, backgroundColor: palette.accentSoft, borderColor: palette.accent, boxShadow: "none" },
  "&:focus-visible": { outline: `2px solid ${palette.accent}`, outlineOffset: 2 },
  "&.Mui-disabled": { color: palette.muted, borderColor: palette.borderSoft, opacity: 0.5 },
};
export const primaryButtonSx = {
  ...buttonSx, minHeight: 36, minWidth: 132, backgroundColor: palette.accent, color: palette.onAccent, borderColor: palette.accent,
  "&:hover": { backgroundColor: palette.accent, color: palette.onAccent, borderColor: palette.accent, boxShadow: palette.shadowSoft },
  "&.Mui-disabled": { backgroundColor: palette.chip, color: palette.muted, borderColor: palette.borderSoft, opacity: 0.6 },
};
export const dangerButtonSx = {
  ...buttonSx, color: palette.danger,
  "&:hover": { color: palette.danger, backgroundColor: palette.dangerSoft, borderColor: palette.danger },
};
export const footerSx = {
  display: "flex", justifyContent: "flex-end", gap: 0.8, flexWrap: "wrap",
  p: { xs: 0.5, sm: 0.65 }, borderTop: `1px solid ${palette.borderSoft}`, bgcolor: palette.surface, flexShrink: 0,
  "& > button": { flex: { xs: "1 1 auto", sm: "0 0 auto" } },
};
export const scrollSx = {
  scrollbarWidth: "thin", scrollbarColor: `${palette.border} ${palette.overlaySoft}`,
  "&::-webkit-scrollbar": { width: 8, height: 8 },
  "&::-webkit-scrollbar-track": { backgroundColor: palette.overlaySoft },
  "&::-webkit-scrollbar-thumb": { backgroundColor: palette.border, borderRadius: palette.radius.control, border: `2px solid ${palette.surface}` },
};
const popupPaper = {
  backgroundColor: palette.surface, color: palette.text, backgroundImage: "none",
  border: `1px solid ${palette.border}`, borderRadius: palette.radius.listCard, boxShadow: palette.shadowSoft,
};
const option = {
  fontSize: "12.5px", minHeight: 36,
  "&:hover, &.Mui-focused, &[data-focus=true]": { backgroundColor: palette.accentSoft },
  "&.Mui-selected, &[aria-selected=true]": { backgroundColor: palette.chip, color: palette.text },
  "&.Mui-selected:hover, &[aria-selected=true].Mui-focused": { backgroundColor: palette.accentSoft },
};
export function GreFormTheme({ children }) {
  const parent = useTheme();
  const theme = useMemo(() => createTheme(parent, { components: {
    MuiButton: { styleOverrides: { root: buttonSx } },
    MuiMenu: { styleOverrides: { paper: popupPaper, list: { padding: 4 } } },
    MuiMenuItem: { styleOverrides: { root: option } },
    MuiAutocomplete: { defaultProps: { noOptionsText: "Sin resultados", loadingText: "Cargando...", openText: "Abrir opciones", closeText: "Cerrar opciones", clearText: "Limpiar" }, styleOverrides: {
      paper: popupPaper, listbox: { ...scrollSx, padding: 4, "& .MuiAutocomplete-option": option },
      popupIndicator: { color: palette.muted }, clearIndicator: { color: palette.muted },
      noOptions: { color: palette.muted, fontSize: 12 }, loading: { color: palette.muted },
    } },
    MuiCheckbox: { styleOverrides: { root: { color: palette.muted, "&.Mui-checked": { color: palette.accent }, "&.Mui-disabled": { color: palette.muted, opacity: 0.5 } } } },
    MuiFormControlLabel: { styleOverrides: { label: { fontSize: 12, color: palette.muted } } },
    MuiCircularProgress: { styleOverrides: { root: { color: palette.accent } } },
    MuiAlert: { styleOverrides: {
      root: { fontSize: 12, paddingBlock: 2, borderRadius: palette.radius.control, border: `1px solid ${palette.borderSoft}` },
      message: { paddingBlock: 3 }, icon: { paddingBlock: 3 },
      standardInfo: { color: palette.text, backgroundColor: palette.accentSoft, "& .MuiAlert-icon": { color: palette.accent } },
      standardWarning: { color: palette.warning, backgroundColor: palette.warningSoft, "& .MuiAlert-icon": { color: palette.warning } },
      standardError: { color: palette.danger, backgroundColor: palette.dangerSoft, "& .MuiAlert-icon": { color: palette.danger } },
    } },
  } }), [parent]);
  return <ThemeProvider theme={theme}>{children}</ThemeProvider>;
}

export function GreSection({ title, icon, children, extra, sx = {} }) {
  return <Box sx={{ minWidth: 0, borderRadius: palette.radius.listCard, outline: "2px solid transparent", outlineOffset: 0,
    "&:focus-within": { outlineColor: palette.accent, "& > [data-gre-heading]": { bgcolor: palette.accentSoft } }, ...sx }}>
    <Box data-gre-heading sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 0.8, px: 0.7, py: 0.35, borderRadius: `${palette.radius.listCard} ${palette.radius.listCard} 0 0` }}>
      <Typography component="h3" sx={{ m: 0, display: "flex", alignItems: "center", gap: 0.7, color: palette.text, fontSize: 12, fontWeight: 800 }}>{icon}{title}</Typography>
      {extra}
    </Box>
    <Box sx={sectionSx}>{children}</Box>
  </Box>;
}

export function GreTextField({ label, sx, InputProps, inputProps, InputLabelProps, SelectProps, multiline, ...props }) {
  const generatedId = useId();
  const id = props.id || `gre-${generatedId}`;
  const nativeColorScheme = getStoredThemeId() === LIGHT_THEME_ID ? "light" : "dark";
  return <Box sx={{ display: "flex", alignItems: multiline ? "flex-start" : "center", gap: 0.7,
    minHeight: 34, minWidth: 0, width: "100%", boxSizing: "border-box", px: 0.9, py: multiline ? 0.5 : 0,
    bgcolor: palette.bg, border: `1px solid ${palette.border}`, borderRadius: palette.radius.control,
    transition: "border-color .18s ease, background-color .18s ease",
    "&:hover": { borderColor: palette.accent },
    "&:focus-within": { borderColor: palette.accent, bgcolor: palette.surfaceAlt },
    ...(props.disabled ? { opacity: 0.65 } : {}),
  }}>
    <Typography component="label" htmlFor={id} title={label} sx={{ fontSize: "10px", fontWeight: 500, textTransform: "uppercase", color: `color-mix(in srgb, #54769B 85%, ${palette.muted})`,
      width: { xs: 104, md: 92 }, maxWidth: "44%", flexShrink: 0, lineHeight: 1.25, overflowWrap: "anywhere" }}>{label}</Typography>
    <TextField {...props} id={id} variant="standard" multiline={multiline} hiddenLabel
      InputProps={{ ...InputProps, disableUnderline: true }}
      inputProps={{ ...inputProps, "aria-label": label }}
      SelectProps={{ ...SelectProps, SelectDisplayProps: { ...SelectProps?.SelectDisplayProps, "aria-label": label } }}
      sx={[{ flex: 1, minWidth: 0, borderLeft: `1px solid ${palette.borderSoft}`, pl: 0.75,
        "& .MuiInputBase-root": { color: palette.text, fontSize: "12.5px", p: 0, minHeight: multiline ? undefined : 32 },
        "& input, & textarea": { fontSize: "12.5px", p: "3px 0", color: palette.text, minWidth: 0, colorScheme: nativeColorScheme },
        "& input::placeholder, & textarea::placeholder": { color: palette.muted, opacity: 1 },
        "& .MuiSelect-select": { fontSize: "12.5px", py: 0.75 },
        "& .MuiSelect-icon": { color: palette.muted },
        "& .MuiInputBase-input.Mui-disabled": { WebkitTextFillColor: palette.muted },
        "& .MuiAutocomplete-inputRoot": { flexWrap: "nowrap" },
      }, ...(Array.isArray(sx) ? sx : [sx])]} />
  </Box>;
}
