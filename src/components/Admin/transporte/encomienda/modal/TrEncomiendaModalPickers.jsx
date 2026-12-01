import React, { useEffect, useRef, useState } from "react";
import { Box, Dialog, IconButton, InputBase, Typography } from "@mui/material";
import { Search, X } from "lucide-react";

import palette from "../../../../../theme/palette";
import { fieldSx, inputSx } from "./TrEncomiendaModalInputs";
import { destinoDesdeRuta } from "./trEncomiendaModalUtils";

function PickerSearch({ inputRef, value, placeholder, onChange, onKeyDown }) {
  return (
    <Box sx={{ ...fieldSx, mb: 0.9 }}>
      <Box sx={{ color: palette.muted, display: "flex", mr: 0.6 }}>
        <Search size={15} />
      </Box>
      <InputBase
        inputRef={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        sx={inputSx}
        autoFocus
      />
    </Box>
  );
}

function PickerLayout({ open, title, subtitle, search, children, onClose, onKeyDown }) {
  return (
    <Dialog open={open} onClose={onClose} onKeyDown={onKeyDown} maxWidth="sm" fullWidth PaperProps={{ sx: { backgroundColor: palette.surface, color: palette.text, border: `1px solid ${palette.border}`, borderRadius: palette.radius.modal } }}>
      <Box sx={{ p: 1.1 }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, mb: 1 }}>
          <Box>
            <Typography sx={{ fontWeight: 800, fontSize: "15px" }}>{title}</Typography>
            <Typography sx={{ color: palette.muted, fontSize: "11px" }}>{subtitle}</Typography>
          </Box>
          <IconButton aria-label="Cerrar selector" onClick={onClose} sx={{ color: palette.muted }}>
            <X size={18} />
          </IconButton>
        </Box>

        {search}
        <Box sx={{ maxHeight: 360, overflowY: "auto", display: "grid", gap: 0.65 }}>
          {children}
        </Box>
      </Box>
    </Dialog>
  );
}

function PickerOption({ selected, onSelect, optionRef, children }) {
  return (
    <Box
      ref={optionRef}
      onClick={onSelect}
      sx={{
        p: 0.85,
        borderRadius: palette.radius.listCard,
        border: `1px solid ${selected ? palette.accent : palette.borderSoft}`,
        backgroundColor: selected ? palette.accentSoft : palette.bg,
        cursor: "pointer",
        transition: "all .16s ease",
        "&:hover": {
          borderColor: palette.accent,
          backgroundColor: palette.surfaceAlt,
        },
      }}
    >
      {children}
    </Box>
  );
}

function handlePickerKeyDown(event, items, selectedIndex, setSelectedIndex, onSelect) {
  if (event.key === "ArrowDown" && items.length > 0) {
    event.preventDefault();
    event.stopPropagation();
    setSelectedIndex(Math.min(selectedIndex + 1, items.length - 1));
    return;
  }

  if (event.key === "ArrowUp" && items.length > 0) {
    event.preventDefault();
    event.stopPropagation();
    setSelectedIndex(Math.max(selectedIndex - 1, 0));
    return;
  }

  if (event.key === "Enter" && items[selectedIndex]) {
    event.preventDefault();
    event.stopPropagation();
    onSelect(items[selectedIndex]);
  }
}

function usePickerState(open, itemsLength, initialIndex = 0) {
  const [busqueda, setBusqueda] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const busquedaRef = useRef(null);
  const selectedOptionRef = useRef(null);

  useEffect(() => {
    if (open) {
      setBusqueda("");
      setSelectedIndex(initialIndex);
      window.setTimeout(() => {
        busquedaRef.current?.focus();
        busquedaRef.current?.select?.();
      }, 80);
    }
  }, [open, initialIndex]);

  useEffect(() => {
    setSelectedIndex(busqueda ? 0 : initialIndex);
  }, [busqueda, initialIndex]);

  useEffect(() => {
    if (selectedIndex >= itemsLength) {
      setSelectedIndex(Math.max(0, itemsLength - 1));
    }
  }, [itemsLength, selectedIndex]);

  useEffect(() => {
    selectedOptionRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [selectedIndex]);

  return { busqueda, setBusqueda, selectedIndex, setSelectedIndex, busquedaRef, selectedOptionRef };
}

function useProtectedPicker(open, items, valueKey, valorActual, edicionProtegida) {
  const initialIndex = edicionProtegida
    ? Math.max(0, items.findIndex((item) => String(item[valueKey]) === String(valorActual)))
    : 0;
  const state = usePickerState(open, items.length, initialIndex);
  const navigated = useRef(false);

  useEffect(() => {
    navigated.current = false;
  }, [open, state.busqueda, initialIndex, edicionProtegida]);

  const handleKeyDown = (event, filtered, index, onSelect, onKeep) => {
    if (event.defaultPrevented) return;
    if (event.target.closest?.("button")) return;
    if (["ArrowUp", "ArrowDown"].includes(event.key) && filtered.length) navigated.current = true;
    if (edicionProtegida && event.key === "Enter" && (
      !navigated.current || !filtered[index] || String(filtered[index][valueKey]) === String(valorActual)
    )) {
      event.preventDefault();
      event.stopPropagation();
      onKeep();
      return;
    }
    handlePickerKeyDown(event, filtered, index, state.setSelectedIndex, onSelect);
  };

  return { ...state, handleKeyDown };
}

export function RutaPickerModal({ open, rutas, onClose, onSelect, onKeep, edicionProtegida = false, valorActual = "" }) {
  const state = useProtectedPicker(open, rutas, "id_ruta", valorActual, edicionProtegida);
  const filtradas = rutas.filter((ruta) => [
    ruta.nombre,
    ruta.id_punto_venta_dest,
    ruta.punto_venta_dest_nombre,
    ruta.punto_venta_destino_nombre,
    ruta.destino_nombre,
  ].some((field) => String(field || "").toLowerCase().includes(state.busqueda.toLowerCase())));
  const indexFinal = Math.min(state.selectedIndex, Math.max(0, filtradas.length - 1));
  const handleKeyDown = (event) => state.handleKeyDown(event, filtradas, indexFinal, onSelect, onKeep || onClose);

  return (
    <PickerLayout
      open={open}
      title="Escoger destino"
      subtitle={edicionProtegida ? "Enter conserva y continua. Para cambiar, usa las flechas y confirma con Enter." : "La ruta queda registrada internamente"}
      onClose={onClose}
      onKeyDown={handleKeyDown}
      search={(
        <PickerSearch
          inputRef={state.busquedaRef}
          value={state.busqueda}
          onChange={state.setBusqueda}
          placeholder="Buscar destino..."
          onKeyDown={handleKeyDown}
        />
      )}
    >
      {filtradas.map((ruta, index) => {
        const destinoNombre = destinoDesdeRuta(ruta);
        return (
          <PickerOption
            key={ruta.id_ruta}
            selected={index === indexFinal}
            optionRef={index === indexFinal ? state.selectedOptionRef : null}
            onSelect={() => { if (!edicionProtegida) onSelect(ruta); }}
          >
            <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, alignItems: "center" }}>
              <Typography sx={{ color: palette.text, fontWeight: 800, fontSize: "13px" }}>{destinoNombre}</Typography>
              <Typography sx={{ color: palette.accent, fontWeight: 800, fontSize: "11px" }}>{ruta.id_punto_venta_dest}</Typography>
            </Box>
            {ruta.nombre && ruta.nombre !== destinoNombre && (
              <Typography sx={{ color: palette.muted, fontSize: "11px", mt: 0.25 }}>
                {ruta.nombre}
              </Typography>
            )}
          </PickerOption>
        );
      })}

      {filtradas.length === 0 && (
        <Typography sx={{ color: palette.muted, fontSize: "12px", py: 3, textAlign: "center" }}>
          Sin destinos disponibles
        </Typography>
      )}
    </PickerLayout>
  );
}

export function ZonaPickerModal({ open, titulo, zonas, onClose, onSelect }) {
  const state = usePickerState(open, zonas.length);
  const filtradas = zonas.filter((zona) => [
    zona.id_zona,
    zona.nombre,
    zona.descripcion,
  ].some((field) => String(field || "").toLowerCase().includes(state.busqueda.toLowerCase())));
  const indexFinal = Math.min(state.selectedIndex, Math.max(0, filtradas.length - 1));

  return (
    <PickerLayout
      open={open}
      title={titulo}
      subtitle="Se guarda el nombre de la zona"
      onClose={onClose}
      search={(
        <PickerSearch
          inputRef={state.busquedaRef}
          value={state.busqueda}
          onChange={state.setBusqueda}
          placeholder="Buscar zona..."
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" && filtradas.length > 0) {
              event.preventDefault();
              state.setSelectedIndex((prev) => Math.min(prev + 1, filtradas.length - 1));
              return;
            }
            if (event.key === "ArrowUp" && filtradas.length > 0) {
              event.preventDefault();
              state.setSelectedIndex((prev) => Math.max(prev - 1, 0));
              return;
            }
            if (event.key === "Enter" && filtradas[indexFinal]) {
              event.preventDefault();
              onSelect(filtradas[indexFinal]);
            }
          }}
        />
      )}
    >
      {filtradas.map((zona, index) => (
        <PickerOption
          key={`${zona.id_punto_venta}-${zona.id_zona}`}
          selected={index === indexFinal}
          optionRef={index === indexFinal ? state.selectedOptionRef : null}
          onSelect={() => onSelect(zona)}
        >
          <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, alignItems: "center" }}>
            <Typography sx={{ color: palette.text, fontWeight: 800, fontSize: "13px" }}>{zona.nombre}</Typography>
            <Typography sx={{ color: palette.accent, fontWeight: 800, fontSize: "11px" }}>{zona.id_zona}</Typography>
          </Box>
          <Typography sx={{ color: palette.muted, fontSize: "11px", mt: 0.25 }}>
            {zona.descripcion || "Sin descripcion"}
          </Typography>
        </PickerOption>
      ))}

      {filtradas.length === 0 && (
        <Typography sx={{ color: palette.muted, fontSize: "12px", py: 3, textAlign: "center" }}>
          Sin zonas disponibles
        </Typography>
      )}
    </PickerLayout>
  );
}

export function PlacaPickerModal({ open, placas, onClose, onSelect, onKeep, edicionProtegida = false, valorActual = "" }) {
  const state = useProtectedPicker(open, placas, "placa", valorActual, edicionProtegida);
  const filtradas = placas.filter((item) => [
    item.placa,
    item.marca,
    item.certificado,
  ].some((field) => String(field || "").toLowerCase().includes(state.busqueda.toLowerCase())));
  const indexFinal = Math.min(state.selectedIndex, Math.max(0, filtradas.length - 1));
  const handleKeyDown = (event) => state.handleKeyDown(event, filtradas, indexFinal, onSelect, onKeep || onClose);

  return (
    <PickerLayout
      open={open}
      title="Escoger placa"
      subtitle={edicionProtegida ? "Enter conserva y continua. Para cambiar, usa las flechas y confirma con Enter." : "Busca por placa, marca o certificado"}
      onClose={onClose}
      onKeyDown={handleKeyDown}
      search={(
        <PickerSearch
          inputRef={state.busquedaRef}
          value={state.busqueda}
          onChange={state.setBusqueda}
          placeholder="Buscar placa..."
          onKeyDown={handleKeyDown}
        />
      )}
    >
      {filtradas.map((item, index) => (
        <PickerOption
          key={item.placa}
          selected={index === indexFinal}
          optionRef={index === indexFinal ? state.selectedOptionRef : null}
          onSelect={() => { if (!edicionProtegida) onSelect(item); }}
        >
          <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, alignItems: "center" }}>
            <Typography sx={{ color: palette.text, fontWeight: 800, fontSize: "13px" }}>{item.placa}</Typography>
            <Typography sx={{ color: palette.accent, fontWeight: 800, fontSize: "11px" }}>{item.certificado || "Sin certificado"}</Typography>
          </Box>
          <Typography sx={{ color: palette.muted, fontSize: "11px", mt: 0.25 }}>
            {item.marca || "Sin marca"}
          </Typography>
        </PickerOption>
      ))}

      {filtradas.length === 0 && (
        <Typography sx={{ color: palette.muted, fontSize: "12px", py: 3, textAlign: "center" }}>
          Sin placas disponibles
        </Typography>
      )}
    </PickerLayout>
  );
}

export function LicenciaPickerModal({ open, licencias, onClose, onSelect }) {
  const state = usePickerState(open, licencias.length);
  const nombreLicencia = (item) => String(item?.nombre || `${item?.nombres || ""} ${item?.apellidos || ""}`.trim()).trim();
  const filtradas = licencias.filter((item) => [
    item.licencia,
    item.nombres,
    item.apellidos,
    nombreLicencia(item),
    item.dni,
    item.descripcion,
  ].some((field) => String(field || "").toLowerCase().includes(state.busqueda.toLowerCase())));
  const indexFinal = Math.min(state.selectedIndex, Math.max(0, filtradas.length - 1));
  const handleKeyDown = (event) => handlePickerKeyDown(
    event,
    filtradas,
    indexFinal,
    state.setSelectedIndex,
    onSelect
  );

  return (
    <PickerLayout
      open={open}
      title="Escoger licencia"
      subtitle="Busca por licencia, nombre, DNI o descripcion"
      onClose={onClose}
      onKeyDown={handleKeyDown}
      search={(
        <PickerSearch
          inputRef={state.busquedaRef}
          value={state.busqueda}
          onChange={state.setBusqueda}
          placeholder="Buscar licencia..."
          onKeyDown={handleKeyDown}
        />
      )}
    >
      {filtradas.map((item, index) => (
        <PickerOption
          key={item.licencia}
          selected={index === indexFinal}
          optionRef={index === indexFinal ? state.selectedOptionRef : null}
          onSelect={() => onSelect(item)}
        >
          <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1, alignItems: "center" }}>
            <Typography sx={{ color: palette.text, fontWeight: 800, fontSize: "13px" }}>{item.licencia}</Typography>
            <Typography sx={{ color: palette.accent, fontWeight: 800, fontSize: "11px" }}>{item.dni || "Sin DNI"}</Typography>
          </Box>
          <Typography sx={{ color: palette.text, fontSize: "12.5px", mt: 0.35 }}>{nombreLicencia(item) || "Sin nombre"}</Typography>
          <Typography sx={{ color: palette.muted, fontSize: "11px", mt: 0.25 }}>
            {item.descripcion || "Sin descripcion"}
          </Typography>
        </PickerOption>
      ))}

      {filtradas.length === 0 && (
        <Typography sx={{ color: palette.muted, fontSize: "12px", py: 3, textAlign: "center" }}>
          Sin licencias disponibles
        </Typography>
      )}
    </PickerLayout>
  );
}
