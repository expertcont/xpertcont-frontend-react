import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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

  test("abrir o presionar Enter sin flechas conserva el valor actual", () => {
    const p = props();
    render(<Component {...p} />);
    expect(p.onSelect).not.toHaveBeenCalled();

    fireEvent.keyDown(screen.getByPlaceholderText(search), { key: "Enter" });
    expect(p.onSelect).not.toHaveBeenCalled();
    expect(p.onKeep).toHaveBeenCalledTimes(1);
  });

  test.each([true, false])("clic simple o toque selecciona con proteccion %s", (protectedMode) => {
    const p = props(protectedMode);
    render(<Component {...p} />);
    fireEvent.click(screen.getByText(firstLabel));
    expect(p.onSelect).toHaveBeenCalledTimes(1);
    expect(p.onSelect).toHaveBeenCalledWith(items[0]);
    expect(p.onKeep).not.toHaveBeenCalled();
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

  test("la primera seleccion de un nuevo registro sin valor sigue aceptando clic", () => {
    const p = { ...props(false), valorActual: "" };
    render(<Component {...p} />);
    fireEvent.click(screen.getByText(firstLabel));
    expect(p.onSelect).toHaveBeenCalledTimes(1);
    expect(p.onSelect).toHaveBeenCalledWith(items[0]);
  });

  test("una nueva encomienda conserva la primera seleccion al reabrir y continuar con Enter", async () => {
    const key = itemsProp === "rutas" ? "id_ruta" : "placa";
    function NewShipmentPicker() {
      const [current, setCurrent] = React.useState("");
      const [open, setOpen] = React.useState(true);
      return (
        <>
          <output data-testid="current-selection">{current}</output>
          <button type="button" onClick={() => setOpen(true)}>Abrir selector</button>
          <Component
            {...{ [itemsProp]: items }} open={open} valorActual={current} edicionProtegida={Boolean(current)}
            onClose={() => setOpen(false)} onKeep={() => setOpen(false)}
            onSelect={(item) => { setCurrent(item[key]); setOpen(false); }}
          />
        </>
      );
    }
    render(<NewShipmentPicker />);
    fireEvent.click(screen.getByText(firstLabel));
    expect(screen.getByTestId("current-selection").textContent).toBe(items[0][key]);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: "Abrir selector" }));
    expect(screen.getByTestId("current-selection").textContent).toBe(items[0][key]);
    expect(screen.getByTestId("current-selection").textContent).toBe(items[0][key]);
    fireEvent.keyDown(screen.getByPlaceholderText(search), { key: "Enter" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByTestId("current-selection").textContent).toBe(items[0][key]);
    fireEvent.click(screen.getByRole("button", { name: "Abrir selector" }));
    fireEvent.click(screen.getByText(itemsProp === "rutas" ? "JULIACA" : "BBB-222"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByTestId("current-selection").textContent).toBe(items[1][key]);
  });
});
