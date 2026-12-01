import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { PlacaPickerModal, RutaPickerModal } from "./TrEncomiendaModalPickers";

const cases = [
  {
    name: "destino", Component: RutaPickerModal, search: "Buscar destino...", firstLabel: "AREQUIPA",
    itemsProp: "rutas", value: "R2",
    items: [{ id_ruta: "R1", nombre: "LIMA - AREQUIPA" }, { id_ruta: "R2", nombre: "LIMA - JULIACA" }],
  },
  {
    name: "placa", Component: PlacaPickerModal, search: "Buscar placa...", firstLabel: "AAA-111",
    itemsProp: "placas", value: "BBB-222",
    items: [{ placa: "AAA-111" }, { placa: "BBB-222" }],
  },
];

describe.each(cases)("Proteccion de $name en edicion", ({ Component, search, firstLabel, itemsProp, value, items }) => {
  function props(protectedMode = true) {
    return { open: true, [itemsProp]: items, valorActual: value, edicionProtegida: protectedMode, onClose: jest.fn(), onKeep: jest.fn(), onSelect: jest.fn() };
  }

  test("abrir, hacer clic o presionar Enter sin flechas conserva el valor actual", () => {
    const p = props();
    render(<Component {...p} />);
    expect(p.onSelect).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText(firstLabel));
    fireEvent.keyDown(screen.getByPlaceholderText(search), { key: "Enter" });
    expect(p.onSelect).not.toHaveBeenCalled();
    expect(p.onKeep).toHaveBeenCalledTimes(1);
  });

  test("flechas y Enter confirman una sola seleccion partiendo del valor actual", () => {
    const p = props();
    render(<Component {...p} />);
    const input = screen.getByPlaceholderText(search);
    fireEvent.keyDown(input, { key: "ArrowUp" });
    expect(p.onSelect).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Enter" });
    expect(p.onSelect).toHaveBeenCalledTimes(1);
    expect(p.onSelect).toHaveBeenCalledWith(items[0]);
    expect(p.onKeep).not.toHaveBeenCalled();
  });

  test("cambiar la busqueda o reabrir requiere nuevas flechas antes de Enter", () => {
    const p = props();
    const { rerender } = render(<Component {...p} />);
    fireEvent.keyDown(screen.getByPlaceholderText(search), { key: "ArrowUp" });
    fireEvent.change(screen.getByPlaceholderText(search), { target: { value: firstLabel } });
    fireEvent.keyDown(screen.getByPlaceholderText(search), { key: "Enter" });
    expect(p.onSelect).not.toHaveBeenCalled();
    rerender(<Component {...p} open={false} />);
    rerender(<Component {...p} />);
    fireEvent.keyDown(screen.getByPlaceholderText(search), { key: "Enter" });
    expect(p.onSelect).not.toHaveBeenCalled();
    expect(p.onKeep).toHaveBeenCalledTimes(2);
  });

  test("Enter sobre el valor original tras navegar lo conserva sin volver a modificarlo", () => {
    const p = props();
    render(<Component {...p} />);
    const input = screen.getByPlaceholderText(search);
    fireEvent.keyDown(input, { key: "ArrowUp" });
    fireEvent.keyDown(input, { key: "ArrowDown" });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(p.onKeep).toHaveBeenCalledTimes(1);
    expect(p.onSelect).not.toHaveBeenCalled();
  });

  test("Enter con una busqueda sin resultados cierra conservando el valor original", () => {
    const p = props();
    render(<Component {...p} />);
    const input = screen.getByPlaceholderText(search);
    fireEvent.change(input, { target: { value: "NO-EXISTE-999" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(p.onKeep).toHaveBeenCalledTimes(1);
    expect(p.onSelect).not.toHaveBeenCalled();
  });

  test("cerrar despues de navegar no confirma cambios", () => {
    const p = props();
    render(<Component {...p} />);
    fireEvent.keyDown(screen.getByPlaceholderText(search), { key: "ArrowUp" });
    const close = screen.getByRole("button", { name: "Cerrar selector" });
    fireEvent.keyDown(close, { key: "Enter" });
    fireEvent.click(close);
    expect(p.onClose).toHaveBeenCalledTimes(1);
    expect(p.onSelect).not.toHaveBeenCalled();
  });

  test("en nuevos registros sigue funcionando la seleccion con clic", () => {
    const p = props(false);
    render(<Component {...p} />);
    fireEvent.click(screen.getByText(firstLabel));
    expect(p.onSelect).toHaveBeenCalledTimes(1);
    expect(p.onSelect).toHaveBeenCalledWith(items[0]);
  });
});
