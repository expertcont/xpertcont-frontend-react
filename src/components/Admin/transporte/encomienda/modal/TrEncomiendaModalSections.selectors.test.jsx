import React from "react";
import "@testing-library/jest-dom";
import { act, fireEvent, render, screen } from "@testing-library/react";
import TrEncomiendaModalSections from "./TrEncomiendaModalSections";
import { crearDraft, focusableRefs } from "./trEncomiendaModalUtils";

function createProps() {
  const refs = new Proxy({}, {
    get(target, key) {
      if (!target[key]) target[key] = React.createRef();
      return target[key];
    },
  });
  return {
    draft: Object.freeze(crearDraft(null, "2026-11", "2026-11-30")),
    refs,
    updateDraft: jest.fn(), limpiarRuta: jest.fn(), buscarRemitente: jest.fn(),
    buscarDestinatario: jest.fn(), abrirClonePicker: jest.fn(),
    setRutaPickerOpen: jest.fn(), setZonaPickerOpen: jest.fn(), setPlacaPickerOpen: jest.fn(),
  };
}

afterEach(() => { focusableRefs.length = 0; });

test("los botones abren los selectores existentes sin modificar el borrador ni enviar el formulario", () => {
  const props = createProps();
  const submit = jest.fn();
  render(<form onSubmit={submit}><TrEncomiendaModalSections {...props} /></form>);
  expect(screen.getByDisplayValue("0.00")).toHaveValue(0);
  fireEvent.click(screen.getByRole("button", { name: "Destino" }));
  fireEvent.click(screen.getByRole("button", { name: "Placa" }));
  expect(props.setRutaPickerOpen).toHaveBeenCalledWith(true);
  expect(props.setPlacaPickerOpen).toHaveBeenCalledWith(true);
  expect(props.updateDraft).not.toHaveBeenCalled();
  expect(submit).not.toHaveBeenCalled();
  expect(props.refs.rutaRef.current.tagName).toBe("BUTTON");
  expect(props.refs.placaRef.current.tagName).toBe("BUTTON");
});

test("los valores seleccionados y los de una encomienda existente se muestran conservando sus datos", () => {
  const props = createProps();
  const { rerender } = render(<TrEncomiendaModalSections {...props} />);
  const draft = Object.freeze({ ...props.draft, id_ruta: "R1", nombre_ruta: "LIMA - JULIACA", id_punto_venta_dest: "1002", placa: "ABC-123" });
  rerender(<TrEncomiendaModalSections {...props} draft={draft} />);
  expect(screen.getByRole("button", { name: "Destino: JULIACA" }).textContent).toBe("JULIACA");
  expect(screen.getByRole("button", { name: "Placa: ABC-123" }).textContent).toBe("ABC-123");
  expect(screen.queryByText("Obligatorio: escoge el destino.")).toBeNull();
  expect(props.updateDraft).not.toHaveBeenCalled();
  expect(draft.id_ruta).toBe("R1");
  expect(draft.placa).toBe("ABC-123");
});

test("el orden visual y las flechas recorren Destino, Placa y Descripcion", () => {
  const props = createProps();
  render(<TrEncomiendaModalSections {...props} />);
  const destino = props.refs.rutaRef.current;
  const placa = props.refs.placaRef.current;
  const descripcion = props.refs.descripcionRef.current;
  expect(destino.compareDocumentPosition(placa) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(placa.compareDocumentPosition(descripcion) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  focusableRefs.push(props.refs.rutaRef, props.refs.placaRef, props.refs.descripcionRef);
  act(() => destino.focus());
  fireEvent.keyDown(destino, { key: "ArrowDown" });
  expect(placa).toHaveFocus();
  fireEvent.keyDown(placa, { key: "ArrowDown" });
  expect(descripcion).toHaveFocus();
});

test("el modo de solo lectura mantiene ambos selectores bloqueados", () => {
  const props = createProps();
  render(<TrEncomiendaModalSections {...props} soloLectura />);
  expect(screen.getByRole("button", { name: "Destino" }).disabled).toBe(true);
  expect(screen.getByRole("button", { name: "Placa" }).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Destino" }));
  fireEvent.click(screen.getByRole("button", { name: "Placa" }));
  expect(props.setRutaPickerOpen).not.toHaveBeenCalled();
  expect(props.setPlacaPickerOpen).not.toHaveBeenCalled();
});

test("en edicion Backspace y Delete no borran el destino ni la placa guardados", () => {
  const props = createProps();
  const draft = { ...props.draft, id_ruta: "R1", nombre_ruta: "LIMA - JULIACA", placa: "ABC-123" };
  render(<TrEncomiendaModalSections {...props} draft={draft} esEdicion />);
  fireEvent.keyDown(screen.getByRole("button", { name: "Destino: JULIACA" }), { key: "Delete" });
  fireEvent.keyDown(screen.getByRole("button", { name: "Placa: ABC-123" }), { key: "Backspace" });
  expect(props.limpiarRuta).not.toHaveBeenCalled();
  expect(props.updateDraft).not.toHaveBeenCalled();
});

test("en edicion los valores son legibles pero clic, Enter y mas no permiten cambiarlos", () => {
  const props = createProps();
  const draft = { ...props.draft, id_ruta: "R1", nombre_ruta: "LIMA - JULIACA", placa: "ABC-123" };
  render(<TrEncomiendaModalSections {...props} draft={draft} esEdicion />);
  const destino = screen.getByRole("button", { name: "Destino: JULIACA" });
  const placa = screen.getByRole("button", { name: "Placa: ABC-123" });
  expect(destino).toHaveAttribute("aria-disabled", "true");
  expect(placa).toHaveAttribute("aria-disabled", "true");
  fireEvent.click(destino);
  fireEvent.click(placa);
  fireEvent.keyDown(destino, { key: "+" });
  fireEvent.keyDown(placa, { key: "+" });
  fireEvent.keyDown(destino, { key: "Enter" });
  expect(placa).toHaveFocus();
  fireEvent.keyDown(placa, { key: "Enter" });
  expect(props.refs.descripcionRef.current).toHaveFocus();
  expect(props.setRutaPickerOpen).not.toHaveBeenCalled();
  expect(props.setPlacaPickerOpen).not.toHaveBeenCalled();
  expect(props.updateDraft).not.toHaveBeenCalled();
});

test.each([
  [undefined, "0.00"],
  [{}, "0.00"],
  [{ r_monto_total: "" }, "0.00"],
  [{ r_monto_total: "25.50" }, "25.50"],
  [{ precio_neto: "12.00" }, "12.00"],
])("el total inicial muestra cero o conserva el importe existente: %j", (operacion, expected) => {
  expect(crearDraft(operacion, "2026-11", "2026-11-30").r_monto_total).toBe(expected);
});
