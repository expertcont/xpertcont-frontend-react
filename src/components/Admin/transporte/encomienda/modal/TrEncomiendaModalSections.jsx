import React from "react";
import { Box, Button, Grid, IconButton, Typography } from "@mui/material";
import { MapPin, Package, Search, Truck, UserRound } from "lucide-react";

import palette from "../../../../../theme/palette";
import {
  ZonaField,
} from "./TrEncomiendaModalFields";
import {
  CaptureInput,
  ChoiceGroup,
  Field,
  focusByArrow,
  MoneyStepper,
  SectionHeader,
  searchIconButtonSxColgado,
  sectionSx,
} from "./TrEncomiendaModalInputs";
import {
  comprobanteDesdeDocumento,
  documentoTipoDesdeNumero,
  destinoDesdeRuta,
} from "./trEncomiendaModalUtils";
import TimeWheelPicker from "./TimeWheelPicker";

// Pista (placeholder) de los campos de documento: chica, tenue y sin peso visual,
// para que se lea como ayuda y no como un texto fijo dentro de la caja.
const pistaDocumentoSx = {
  fontSize: "10.5px",
  fontWeight: 700,
  letterSpacing: "0.3px",
  opacity: 0.4,
};

const compactSectionSx = {
  ...sectionSx,
  p: { xs: 0.35, md: 0.4 },
};

function CapturePickerButton({ label, value, icon, inputRef, nextRef, onOpen, onClear, disabled = false, readOnly = false, pending = false }) {
  return (
    <Button
      ref={inputRef}
      type="button"
      fullWidth
      disabled={disabled}
      aria-disabled={disabled || readOnly}
      disableRipple={readOnly}
      aria-label={value ? `${label}: ${value}` : label}
      aria-haspopup="dialog"
      onClick={readOnly ? undefined : onOpen}
      onKeyDown={(event) => {
        if (disabled) return;
        if (focusByArrow(event, inputRef)) return;
        if (readOnly) {
          if (["Enter", " ", "+", "Backspace", "Delete"].includes(event.key)) event.preventDefault();
          if (event.key === "Enter") nextRef?.current?.focus();
          return;
        }
        if (event.key === "+") {
          event.preventDefault();
          onOpen();
        }
        if (event.key === "Backspace" || event.key === "Delete") {
          event.preventDefault();
          onClear?.();
        }
      }}
      sx={{
        minWidth: 0, minHeight: 40, height: "100%", px: 1, py: 0.7,
        display: "flex", gap: 0.75, justifyContent: "flex-start",
        border: `1px solid ${pending ? palette.warning : palette.border}`,
        borderRadius: palette.radius.control,
        backgroundColor: pending ? palette.warningSoft : palette.bg,
        color: pending ? palette.warning : value ? palette.text : palette.accent,
        textTransform: "none",
        overflow: "hidden",
        "&::before": {
          content: '""', position: "absolute", inset: 0,
          backgroundColor: "#9bd3ff", opacity: 0.28,
          transform: "scaleX(0)", transformOrigin: "center",
          transition: "transform 220ms ease-out", pointerEvents: "none",
        },
        "&.Mui-disabled": {
          opacity: 1,
          color: pending ? palette.warning : value ? palette.text : palette.accent,
          backgroundColor: pending ? palette.warningSoft : palette.bg,
          borderColor: pending ? palette.warning : palette.border,
        },
        "&:hover": readOnly ? {} : { backgroundColor: palette.accentSoft, borderColor: palette.accent },
        "&:focus": {
          backgroundColor: readOnly ? (pending ? palette.warningSoft : palette.bg) : "#386d9a",
          color: readOnly ? (pending ? palette.warning : palette.text) : "#ffffff",
          borderColor: "var(--encomienda-focus-border)",
          outline: "2px solid var(--encomienda-focus-border)", outlineOffset: 1,
          "&::before": { transform: readOnly ? "scaleX(0)" : "scaleX(1)" },
        },
        "& .MuiTouchRipple-child": { backgroundColor: "#9bd3ff" },
        "@media (prefers-reduced-motion: reduce)": { "&::before": { transition: "none" } },
      }}
    >
      <Box component="span" sx={{ display: "flex", flexShrink: 0 }}>{icon}</Box>
      <Typography component="span" sx={{ fontSize: "13px", fontWeight: 600, minWidth: 0, overflowWrap: "anywhere", textAlign: "left" }}>
        {value || label}
      </Typography>
    </Button>
  );
}

// Solo presentacion: el foco nativo identifica el bloque, sin interceptar teclas.
function CaptureSection({ icon, title, slightlyHeavierInputs = false, children }) {
  return (
    <Box sx={{
      mb: 2,
      borderRadius: palette.radius.listCard,
      outline: "2px solid transparent",
      outlineOffset: 0,
      "& [data-fixed-field-label]": {
        color: `color-mix(in srgb, #54769B 85%, ${palette.muted})`,
        fontWeight: 500,
      },
      "& [data-fixed-field-label] + div": {
        borderLeft: `1px solid ${palette.borderSoft}`,
      },
      ...(slightlyHeavierInputs ? {
        "& .MuiInputBase-root input": { fontWeight: 600, fontSize: "max(13px, 1em)" },
      } : {}),
      "&:last-of-type": { mb: 0 },
      "&:focus-within": {
        outlineColor: palette.accent,
        "& > [data-capture-heading]": { backgroundColor: palette.accentSoft },
      },
    }}>
      <Box data-capture-heading sx={{
        display: "flex", alignItems: "center", justifyContent: "space-between",
        gap: 0.5, px: 0.5, borderRadius: `${palette.radius.listCard} ${palette.radius.listCard} 0 0`,
      }}>
        <SectionHeader icon={icon} title={title} />
      </Box>
      <Box sx={compactSectionSx}>{children}</Box>
    </Box>
  );
}

export default function TrEncomiendaModalSections({
  draft,
  error,
  esEdicion,
  rutaSeleccionada,
  updateDraft,
  limpiarRuta,
  buscarRemitente,
  buscarDestinatario,
  abrirClonePicker,
  setRutaPickerOpen,
  setZonaPickerOpen,
  setPlacaPickerOpen,
  buscandoRemitente,
  buscandoDestinatario,
  soloLectura = false,
  puedeEditarMontos = true,
  refs,
}) {
  const remitenteEsEmpresa = String(draft.cliente_documento || "").replace(/\D/g, "").length === 11;
  const mostrarDireccionRemitente = draft.remitente_entrega === "CLIENTE";
  const rutaEdicion = draft.id_ruta ? {
    id_ruta: draft.id_ruta,
    nombre: draft.nombre_ruta || draft.rutaLabel || "",
    id_punto_venta_dest: draft.id_punto_venta_dest,
    punto_venta_dest_nombre: draft.punto_venta_dest_nombre,
  } : null;
  const rutaVisual = rutaSeleccionada || rutaEdicion;
  const montosBloqueados = !puedeEditarMontos;
  const nextRefDesdeDescripcion = montosBloqueados ? refs.condicionPagoRef : refs.totalRef;
  const nextRefDesdeLlegada = montosBloqueados ? refs.contraRef : refs.precioChoferRef;

  return (
    <Box
      sx={{
        "--encomienda-focus-border": "#4c8cbf",
        "& [data-capture-field]:has(input:focus:not(:disabled):not([readonly]), textarea:focus:not(:disabled):not([readonly]))": {
          backgroundColor: "color-mix(in srgb, #9bd3ff 28%, #386d9a)",
          borderColor: "#4c8cbf",
          color: "#ffffff",
          boxShadow: "inset 0 0 0 1px #4c8cbf",
          "& .MuiInputBase-root": { backgroundColor: "transparent", color: "#ffffff" },
          "& input, & textarea": { color: "#ffffff", WebkitTextFillColor: "#ffffff", caretColor: "#ffffff" },
          "& input::placeholder, & textarea::placeholder": { color: "#e2f1ff", WebkitTextFillColor: "#e2f1ff", opacity: 1 },
          "& [data-fixed-field-label]": { color: "#e2f1ff" },
          "& [data-fixed-field-icon], & [data-fixed-field-icon] svg, & [data-fixed-field-icon] .MuiTypography-root": { color: "#e2f1ff" },
          "& [data-fixed-field-label] + div": { borderLeftColor: "rgba(255,255,255,0.3)" },
          "& .MuiIconButton-root:not(.Mui-disabled)": { color: "#e2f1ff" },
        },
        px: { xs: 0.7, md: 0.85 },
        pt: 0.75,
        pb: 0.75,
        flex: 1,
        minHeight: 0,
        overflowY: "auto",
        overscrollBehaviorY: "contain",
        scrollPaddingBlock: "12px",
        "@media (max-width: 767px), (pointer: coarse)": {
          flex: "0 0 auto",
          overflowY: "visible",
        },
        scrollbarWidth: "thin",
        scrollbarColor: `${palette.border} ${palette.overlaySoft}`,
        "&::-webkit-scrollbar": {
          width: 8,
        },
        "&::-webkit-scrollbar-track": {
          backgroundColor: palette.overlaySoft,
          borderRadius: palette.radius.control,
          border: `1px solid ${palette.borderSoft}`,
        },
        "&::-webkit-scrollbar-thumb": {
          backgroundColor: palette.border,
          borderRadius: palette.radius.control,
          border: `2px solid ${palette.surface}`,
        },
        "&::-webkit-scrollbar-thumb:hover": {
          backgroundColor: palette.accent,
        },
      }}
    >
      {soloLectura && (
        <Typography
          sx={{
            color: palette.success,
            backgroundColor: "rgba(121,171,143,0.09)",
            border: "1px solid rgba(121,171,143,0.24)",
            borderRadius: palette.radius.control,
            px: 1,
            py: 0.7,
            mb: 0.75,
            fontSize: "12px",
            fontWeight: 700,
          }}
        >
          Encomienda protegida: puedes visualizar e imprimir, pero no modificar los datos.
        </Typography>
      )}
      {esEdicion && montosBloqueados && !soloLectura && (
        <Typography
          sx={{
            color: palette.muted,
            backgroundColor: "rgba(255,255,255,0.04)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: palette.radius.control,
            px: 1,
            py: 0.55,
            mb: 0.75,
            fontSize: "11px",
            fontWeight: 700,
          }}
        >
          Los montos de la encomienda y del chofer no se pueden modificar con tu usuario.
        </Typography>
      )}
      <Box sx={soloLectura ? { pointerEvents: "none", opacity: 0.82 } : undefined}>
      <CaptureSection icon={<UserRound size={15} />} title="1. Remitente" slightlyHeavierInputs>
        <Grid container columnSpacing={0.65} rowSpacing={0.35}>
          <Grid item xs={12}>
            <Field label="DNI / RUC" labelWidth={104} controlHeight={40}>
              <Box sx={{ position: "relative", display: "flex", alignItems: "center", width: "100%", minWidth: 0 }}>
                <IconButton
                  size="small"
                  onClick={buscarRemitente}
                  disabled={buscandoRemitente}
                  title="Buscar remitente por DNI o RUC"
                  sx={{
                    ...searchIconButtonSxColgado,
                    color: buscandoRemitente ? palette.border : palette.muted,
                  }}
                >
                  <Search />
                </IconButton>
                <CaptureInput
                  value={draft.cliente_documento}
                  onChange={(value) => {
                    updateDraft("cliente_documento", value);
                    updateDraft("id_documento", documentoTipoDesdeNumero(value));
                    updateDraft("r_cod", comprobanteDesdeDocumento(value).r_cod);
                  }}
                  inputRef={refs.remitenteDocRef}
                  nextRef={draft.cliente ? refs.remitenteTelefonoRef : refs.remitenteNombreRef}
                  placeholder="DNI 8 digitos o RUC 11"
                  placeholderSx={pistaDocumentoSx}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  align="right"
                  prominent
                  prominentSize="17px"
                  onPlus={buscarRemitente}
                  onF3={abrirClonePicker}
                />
              </Box>
            </Field>
          </Grid>
          <Grid item xs={12}>
            <Field label="Nombres / Razon" labelWidth={104}>
              <CaptureInput value={draft.cliente} onChange={(value) => updateDraft("cliente", String(value || "").toUpperCase())} inputRef={refs.remitenteNombreRef} nextRef={refs.remitenteTelefonoRef} placeholder="Remitente" highlight align="left" />
            </Field>
          </Grid>
          <Grid item xs={12}>
            <Field label="Telefono" labelWidth={104}>
              <CaptureInput value={draft.cliente_telefono} onChange={(value) => updateDraft("cliente_telefono", value)} inputRef={refs.remitenteTelefonoRef} nextRef={remitenteEsEmpresa ? refs.clienteDireccionFactRef : refs.remitenteEntregaRef} placeholder="Celular" inputMode="numeric" pattern="[0-9]*" prominent prominentSize="14px" highlight align="left" />
            </Field>
          </Grid>
          {remitenteEsEmpresa && (
            <Grid item xs={12}>
              <Field label="Dir Facturacion" labelWidth={104}>
                <CaptureInput
                  value={draft.cliente_direccion_fact}
                  onChange={(value) => updateDraft("cliente_direccion_fact", String(value || "").toUpperCase())}
                  inputRef={refs.clienteDireccionFactRef}
                  nextRef={refs.remitenteEntregaRef}
                  placeholder="Direccion fiscal del RUC"
                  align="left"
                />
              </Field>
            </Grid>
          )}
          <Grid item xs={12}>
            <Field label="" labelWidth={0}>
              <Box sx={{ width: "100%", display: "flex" }}>
                <ChoiceGroup
                  subtleFeedback
                  value={draft.remitente_entrega}
                  inputRef={refs.remitenteEntregaRef}
                  nextRef={mostrarDireccionRemitente ? refs.remitenteZonaRef : refs.destinatarioDocRef}
                  // Se muestra DOMICILIO pero se sigue guardando "CLIENTE": es el valor que
                  // espera el backend y el que ya traen los registros existentes.
                  options={[
                    { value: "OFICINA", label: "OFICINA" },
                    { value: "CLIENTE", label: "DOMICILIO" },
                  ]}
                  onChange={(value) => {
                    updateDraft("remitente_entrega", value);
                    if (value === "OFICINA") {
                      updateDraft("remitente_zona", "");
                      updateDraft("remitente_direccion", "");
                    }
                  }}
                />
              </Box>
            </Field>
          </Grid>
          {mostrarDireccionRemitente && (
            <>
              <Grid item xs={12}>
                <Field label="Zona" labelWidth={104}>
                  {/* Zonas filtradas por id_punto_venta de origen; se guarda nombre de zona. */}
                  <ZonaField
                    value={draft.remitente_zona}
                    onClear={() => updateDraft("remitente_zona", "")}
                    onOpen={() => setZonaPickerOpen("remitente")}
                    inputRef={refs.remitenteZonaRef}
                    nextRef={refs.remitenteDireccionRef}
                    placeholder="Escoger zona"
                  />
                </Field>
              </Grid>
              <Grid item xs={12}>
                <Field label="Direccion" labelWidth={104}>
                  <CaptureInput
                    value={draft.remitente_direccion}
                    onChange={(value) => updateDraft("remitente_direccion", String(value || "").toUpperCase())}
                    inputRef={refs.remitenteDireccionRef}
                    nextRef={refs.destinatarioDocRef}
                    placeholder="Direccion si envia desde casa"
                    align="left"
                  />
                </Field>
              </Grid>
            </>
          )}
        </Grid>
      </CaptureSection>

      <CaptureSection icon={<UserRound size={15} />} title="2. Destinatario" slightlyHeavierInputs>
        <Grid container columnSpacing={0.65} rowSpacing={0.35}>
          <Grid item xs={12}>
            <Field label="DNI" labelWidth={104} controlHeight={40}>
              <Box sx={{ position: "relative", display: "flex", alignItems: "center", width: "100%", minWidth: 0 }}>
                <IconButton
                  size="small"
                  onClick={buscarDestinatario}
                  disabled={buscandoDestinatario}
                  sx={{
                    ...searchIconButtonSxColgado,
                    color: buscandoDestinatario ? palette.border : palette.muted,
                  }}
                >
                  <Search />
                </IconButton>
                <CaptureInput
                  value={draft.destinatario_documento}
                  onChange={(value) => updateDraft("destinatario_documento", value)}
                  inputRef={refs.destinatarioDocRef}
                  nextRef={draft.destinatario ? refs.destinatarioTelefonoRef : refs.destinatarioNombreRef}
                  placeholder="DNI 8 digitos"
                  placeholderSx={pistaDocumentoSx}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  align="right"
                  prominent
                  prominentSize="17px"
                  onPlus={buscarDestinatario}
                />
              </Box>
            </Field>
          </Grid>
          <Grid item xs={12}>
            <Field label="NOMBRES AP." labelWidth={104}>
              <CaptureInput value={draft.destinatario} onChange={(value) => updateDraft("destinatario", String(value || "").toUpperCase())} inputRef={refs.destinatarioNombreRef} nextRef={refs.destinatarioTelefonoRef} placeholder="Destinatario" highlight align="left" />
            </Field>
          </Grid>
          <Grid item xs={12}>
            <Field label="Telefono" labelWidth={104}>
              <CaptureInput value={draft.destinatario_telefono} onChange={(value) => updateDraft("destinatario_telefono", value)} inputRef={refs.destinatarioTelefonoRef} nextRef={refs.destinatarioEntregaRef} placeholder="Celular" inputMode="numeric" pattern="[0-9]*" prominent prominentSize="14px" highlight align="left" />
            </Field>
          </Grid>
          <Grid item xs={12}>
            <Field label="" labelWidth={0}>
              <Box sx={{ width: "100%", display: "flex" }}>
                <ChoiceGroup
                  subtleFeedback
                  value={draft.destinatario_entrega}
                  inputRef={refs.destinatarioEntregaRef}
                  nextRef={draft.destinatario_entrega === "CLIENTE" ? refs.destinatarioZonaRef : refs.rutaRef}
                  options={[
                    { value: "OFICINA", label: "OFICINA" },
                    { value: "CLIENTE", label: "DOMICILIO" },
                  ]}
                  onChange={(value) => {
                    updateDraft("destinatario_entrega", value);
                    if (value === "OFICINA") {
                      updateDraft("destinatario_zona", "");
                      updateDraft("destinatario_direccion", "");
                    }
                  }}
                />
              </Box>
            </Field>
          </Grid>
          {draft.destinatario_entrega === "CLIENTE" && (
            <>
              <Grid item xs={12}>
                <Field label="Zona" labelWidth={104}>
                  {/* Zonas filtradas por id_punto_venta_dest de la ruta elegida; se guarda nombre de zona. */}
                  <ZonaField
                    value={draft.destinatario_zona}
                    onClear={() => updateDraft("destinatario_zona", "")}
                    onOpen={() => rutaVisual?.id_ruta ? setZonaPickerOpen("destinatario") : setRutaPickerOpen(true)}
                    inputRef={refs.destinatarioZonaRef}
                    nextRef={refs.destinatarioDireccionRef}
                    placeholder="Escoger zona"
                  />
                </Field>
              </Grid>
              <Grid item xs={12}>
                <Field label="Direccion" labelWidth={104}>
                  <CaptureInput
                    value={draft.destinatario_direccion}
                    onChange={(value) => updateDraft("destinatario_direccion", String(value || "").toUpperCase())}
                    inputRef={refs.destinatarioDireccionRef}
                    nextRef={refs.rutaRef}
                    placeholder="Direccion si recibe en casa"
                    align="left"
                  />
                </Field>
              </Grid>
            </>
          )}
        </Grid>
      </CaptureSection>

      <CaptureSection icon={<Package size={15} />} title="3. Encomienda">
        <Grid container columnSpacing={0.65} rowSpacing={0.35}>
          <Grid item xs={6}>
            <CapturePickerButton
              label="Destino"
              value={rutaVisual ? destinoDesdeRuta(rutaVisual) : ""}
              icon={<MapPin size={16} />}
              inputRef={refs.rutaRef}
              nextRef={refs.placaRef}
              readOnly={esEdicion}
              onOpen={() => setRutaPickerOpen(true)}
              onClear={esEdicion ? undefined : limpiarRuta}
              pending={!rutaVisual?.id_ruta}
              disabled={soloLectura}
            />
          </Grid>
          <Grid item xs={6}>
            <CapturePickerButton
              label="Placa"
              value={draft.placa}
              icon={<Truck size={16} />}
              inputRef={refs.placaRef}
              nextRef={refs.descripcionRef}
              readOnly={esEdicion}
              onOpen={() => setPlacaPickerOpen(true)}
              onClear={esEdicion ? undefined : () => updateDraft("placa", "")}
              disabled={soloLectura}
            />
          </Grid>
          {!rutaVisual?.id_ruta && (
            <Grid item xs={12}>
              <Typography sx={{ color: palette.warning, fontSize: "11px", px: 0.9, pt: 0.25 }}>
                Obligatorio: escoge el destino.
              </Typography>
            </Grid>
          )}
          <Grid item xs={12}>
            <Field label="DESCRIPCION" labelWidth={104} controlHeight={40}>
              <CaptureInput
                value={draft.descripcion}
                onChange={(value) => updateDraft("descripcion", String(value || "").toUpperCase())}
                inputRef={refs.descripcionRef}
                nextRef={nextRefDesdeDescripcion}
                placeholder="Paquete, sobre, caja..."
                prominent
                align="left"
              />
            </Field>
          </Grid>
          <Grid item xs={12}>
            <Field label="Total S/" controlHeight={40}>
              <MoneyStepper
                value={draft.r_monto_total}
                onChange={(value) => updateDraft("r_monto_total", value)}
                inputRef={refs.totalRef}
                nextRef={refs.condicionPagoRef}
                prominent
                align="center"
                tone={draft.condicion_pago === "POR_COBRAR" ? "porCobrar" : "default"}
                disabled={montosBloqueados}
              />
            </Field>
          </Grid>
          <Grid item xs={12}>
            <Field label="" tall labelWidth={0}>
              <ChoiceGroup
                subtleFeedback
                value={draft.condicion_pago}
                inputRef={refs.condicionPagoRef}
                nextRef={refs.llegadaRef}
                onChange={(value) => updateDraft("condicion_pago", value)}
                options={[
                  { value: "PAGADO", label: "PAGADO" },
                  { value: "POR_COBRAR", label: "POR COBRAR" },
                ]}
              />
            </Field>
          </Grid>
          <Grid item xs={12}>
            <Field label="" labelWidth={0} plain>
              <TimeWheelPicker
                value={draft.llegada_aprox}
                onChange={(value) => updateDraft("llegada_aprox", value)}
                inputRef={refs.llegadaRef}
                nextRef={nextRefDesdeLlegada}
                minuteStep={5}
                label="Llegada"
                valueFontSize={{ xs: "18px", md: "16px" }}
              />
            </Field>
          </Grid>
          <Grid item xs={6} sx={{ "& .MuiInputBase-root input": { fontSize: "13px", fontWeight: 600, textAlign: "center" } }}>
            <Field icon={(
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.25 }}>
                <UserRound size={15} />
                <Typography component="span" sx={{ fontSize: "10px", fontWeight: 800, lineHeight: 1 }}>
                  S/
                </Typography>
              </Box>
            )} label="" labelWidth={0} controlHeight={34}>
              <MoneyStepper
                value={draft.precio_chofer}
                onChange={(value) => updateDraft("precio_chofer", value)}
                inputRef={refs.precioChoferRef}
                nextRef={refs.contraRef}
                align="center"
                disabled={montosBloqueados}
              />
            </Field>
          </Grid>
          <Grid item xs={6}>
            <Field label="" labelWidth={0} controlHeight={34}>
              <CaptureInput
                value={draft.contra}
                onChange={(value) => updateDraft("contra", String(value || "").toUpperCase())}
                inputRef={refs.contraRef}
                nextRef={refs.grabarRef}
                placeholder="Contraseña"
                type="password"
                align="center"
              />
            </Field>
          </Grid>
        </Grid>
      </CaptureSection>

      {error && (
        <Typography sx={{ color: palette.danger, fontSize: "12px", mt: 0.85 }}>
          {error}
        </Typography>
      )}
      </Box>
    </Box>
  );
}
