import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AdminGreForm from "./AdminGreForm";
import AdminGreEditor from "./AdminGreEditor";
import { apiGre } from "./greConsulta";

jest.mock("./greConsulta", () => ({ ...jest.requireActual("./greConsulta"), apiGre: jest.fn() }));

const row = { periodo: "2026-11", cod: "09", serie: "T001", numero: "0000001" };
const props = { open: true, row, backHost: "http://localhost", idAnfitrion: "titular", idInvitado: "invitado", documentoId: "20123456789", periodo: "2026-11", onClose: jest.fn(), onSaved: jest.fn() };
const guia = {
  ...row, fecha_emision: "2026-11-04", fecha_traslado: "2026-11-05", destinatario_razon_social: "Cliente de destino",
  items: [{ item: 1, descripcion: "Cajas de mercadería", cantidad: "2.00", cont_und: "NIU" }], documentos: [], editable: false, origen: "VENTAS",
};

beforeEach(() => { jest.clearAllMocks(); });

test("consulta una guía de venta con sus ítems sin exponer edición ni anulación", async () => {
  apiGre.mockResolvedValue(guia);
  render(<AdminGreForm {...props} />);
  expect(await screen.findByText(/Cajas de mercadería/)).toBeTruthy();
  expect(screen.getByText("Cliente de destino")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Editar guía" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Anular guía" })).toBeNull();
  expect(apiGre).toHaveBeenCalledTimes(1);
  expect(apiGre.mock.calls[0][1]).toEqual(["comercial", "gre", "titular", "invitado", "20123456789", "guias", "2026-11", "09", "T001", "0000001"]);
  expect(apiGre.mock.calls[0][2].method).toBeUndefined();
});

test("una compra pendiente muestra sus facturas y solicita confirmación antes de anular", async () => {
  apiGre.mockResolvedValueOnce({ ...guia, origen: "COMPRAS", editable: true, estado: "PENDIENTE", version: "v1", documentos: [{ doc_item: 1, prov_razon_social: "Proveedor de compra", prov_doc: "20987654321", doc_serie: "F001", doc_numero: "8", fecha_emision: "2026-11-01", moneda: "PEN", total: "30.00", origen_dato: "SIRE" }] }).mockResolvedValueOnce({ estado: "ANULADA" });
  render(<AdminGreForm {...props} />);
  expect(await screen.findByText(/Proveedor de compra/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Anular guía" }));
  expect(apiGre).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Confirmar anulación" }));
  await waitFor(() => expect(props.onSaved).toHaveBeenCalledWith(expect.objectContaining({ estado: "ANULADA" })));
  expect(apiGre.mock.calls[1][1].at(-1)).toBe("anular");
  expect(apiGre.mock.calls[1][2]).toEqual({ method: "POST", body: { version: "v1" } });
});

test("una guía enviada permanece solo en consulta", async () => {
  apiGre.mockResolvedValue({ ...guia, origen: "COMPRAS", estado: "ENVIADA", editable: false, envio: { estado: "ENVIADA", ticket: "ticket-123" } });
  render(<AdminGreForm {...props} />);
  expect(await screen.findByText(/Ticket: ticket-123/)).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Editar guía" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Anular guía" })).toBeNull();
});

test("el formulario nuevo carga catálogos sin consultar ni emitir una guía de venta", async () => {
  apiGre.mockResolvedValue({ fecha: "2026-11-04", unidades: [], ubigeos: [], productos: [], motivos: [{ codigo: "02", descripcion: "Compra" }], series: [{ codigo: "T001" }], compras_disponibles: true });
  render(<AdminGreForm {...props} row={null} />);
  expect(await screen.findByText("Nueva guía de remisión")).toBeTruthy();
  expect(await screen.findByText(/04\/11\/2026/)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Guardar guía de remisión" }).disabled).toBe(true);
  expect(apiGre).toHaveBeenCalledTimes(1);
  expect(apiGre.mock.calls[0][1].at(-1)).toBe("catalogos");
});

const catalogos = {
  fecha: "2026-11-04", guias_disponibles: true,
  motivos: [{codigo:"01",descripcion:"Venta"},{codigo:"02",descripcion:"Compra"},{codigo:"04",descripcion:"Traslado entre establecimientos"}],
  series:[{codigo:"T001"}], productos:[],unidades:[{codigo:"NIU",descripcion:"Unidad"}],
  ubigeos:[{codigo:"150101",descripcion:"Lima"}],
};
const detalleAdicional = {
  ...row, fecha_emision:"2026-11-04", fecha_traslado:"2026-11-05", guia_motivo_id:"04", version:"v1",
  partida_ubigeo:"150101",partida_direccion:"Origen",llegada_ubigeo:"150101",llegada_direccion:"Destino",
  transp_ruc:"20123456789",transp_razon_social:"Transportista",destinatario_tipo:"6",destinatario_ruc_dni:"20123456789",destinatario_razon_social:"Empresa",
  documentos:[],items:[{item:1,doc_item:null,descripcion:"Mercadería propia",cantidad:"2.00",peso:"1.000",cont_und:"NIU"}],
};

test("el motivo controla las facturas de compra y permite agregar ítems en otros motivos",async()=>{
  apiGre.mockResolvedValue(catalogos);
  render(<AdminGreForm {...props} row={null} />);
  await screen.findByText(/04\/11\/2026/);
  const motivo=screen.getByRole("combobox",{name:"Motivo de traslado"});
  fireEvent.mouseDown(motivo);
  fireEvent.click(await screen.findByRole("option",{name:"02 · Compra"}));
  expect(screen.getByText("Facturas de proveedores")).toBeTruthy();
  expect(screen.getByRole("button",{name:"Agregar ítem"}).disabled).toBe(true);
  fireEvent.mouseDown(motivo);
  fireEvent.click(await screen.findByRole("option",{name:"04 · Traslado entre establecimientos"}));
  expect(screen.queryByText("Facturas de proveedores")).toBeNull();
  expect(screen.getByRole("button",{name:"Agregar ítem"}).disabled).toBe(false);
  fireEvent.click(screen.getByRole("button",{name:"Agregar ítem"}));
  expect(screen.getByRole("textbox",{name:"Descripción"})).toBeTruthy();
  expect(screen.queryByRole("combobox",{name:"Factura"})).toBeNull();
},15000);

test("guarda una guía adicional sin facturas desde el endpoint comercial propio",async()=>{
  apiGre.mockResolvedValueOnce(catalogos).mockResolvedValueOnce(detalleAdicional);
  render(<AdminGreEditor {...props} detalle={detalleAdicional} onCancel={props.onClose} />);
  await screen.findByText(/04\/11\/2026/);
  fireEvent.submit(screen.getByRole("form",{name:"Formulario de guía comercial"}));
  await waitFor(()=>expect(props.onSaved).toHaveBeenCalledWith(detalleAdicional));
  const [host,path,request]=apiGre.mock.calls[1];
  expect(host).toBe("http://localhost");
  expect(path.slice(0,2)).toEqual(["comercial","gre"]);
  expect(request.method).toBe("PUT");
  expect(request.body.guia_motivo_id).toBe("04");
  expect(request.body.documentos).toEqual([]);
  expect(request.body.items[0].doc_item).toBeNull();
  expect(request.body.fecha_emision).toBeUndefined();
  expect(request.body.ref_cod).toBeUndefined();
});

test("cambiar de Compra a otro motivo conserva las facturas ya registradas como sustento opcional",async()=>{
  const documentos=[{doc_item:1,doc_cod:"01",doc_serie:"F001",doc_numero:"8",prov_doc:"20987654321",prov_razon_social:"Proveedor",origen_dato:"SIRE"}];
  apiGre.mockResolvedValueOnce(catalogos).mockResolvedValueOnce(detalleAdicional);
  render(<AdminGreEditor {...props} detalle={{...detalleAdicional,guia_motivo_id:"02",documentos,items:[{...detalleAdicional.items[0],doc_item:1}]}} onCancel={props.onClose} />);
  await screen.findByText(/04\/11\/2026/);
  fireEvent.mouseDown(screen.getByRole("combobox",{name:"Motivo de traslado"}));
  fireEvent.click(await screen.findByRole("option",{name:"04 · Traslado entre establecimientos"}));
  expect(screen.getByText("Facturas de compra de sustento (opcional)")).toBeTruthy();
  fireEvent.submit(screen.getByRole("form",{name:"Formulario de guía comercial"}));
  await waitFor(()=>expect(props.onSaved).toHaveBeenCalled());
  expect(apiGre.mock.calls[1][2].body.documentos).toHaveLength(1);
  expect(apiGre.mock.calls[1][2].body.items[0].doc_item).toBe(1);
},15000);

const propsBusqueda={...props,documentoId:'20614126435'};
const compraParaBusqueda={...detalleAdicional,guia_motivo_id:'02',documentos:[],items:[]};
test('busca por RUC con formato explícito y copia la factura sin guardar ni emitir la guía',async()=>{
  const factura={sire_periodo:'2026-10',periodo_origen:'2026-10',periodo_declaracion:'2026-11',origen_dato:'SIRE',doc_cod:'01',doc_serie:'F001',doc_numero:'00000123',prov_doc:'20295458551',prov_razon_social:'Proveedor encontrado',fecha_emision:'2026-10-30',moneda:'PEN',total:'100.00'};
  apiGre.mockResolvedValueOnce(catalogos).mockResolvedValueOnce({data:[factura],meta:{diagnostico:'ENCONTRADAS',total:1}});
  render(<AdminGreEditor {...propsBusqueda} detalle={compraParaBusqueda} onCancel={props.onClose} />);
  await screen.findByText(/04\/11\/2026/);
  const ruc=screen.getByRole('textbox',{name:'RUC proveedor',exact:true});
  fireEvent.change(ruc,{target:{value:'2029'}});
  fireEvent.click(screen.getByRole('button',{name:'Buscar facturas'}));
  expect(screen.getByText(/Ingresa los 11 dígitos/)).toBeTruthy();
  expect(apiGre).toHaveBeenCalledTimes(1);
  fireEvent.change(ruc,{target:{value:'20295458551'}});
  fireEvent.keyDown(ruc,{key:'Enter'});
  expect(await screen.findByText(/Proveedor encontrado/)).toBeTruthy();
  const [,path,request]=apiGre.mock.calls[1];
  expect(path).toEqual(['comercial','gre','titular','invitado','20614126435','compras']);
  expect(request.query).toEqual({periodo:'2026-11',tipo_busqueda:'ruc',incluir_resumen:'1',buscar:'20295458551'});
  expect(request.method).toBeUndefined();
  fireEvent.click(screen.getByRole('button',{name:'Agregar',exact:true}));
  expect(screen.getByText(/Factura 1 · SIRE/)).toBeTruthy();
  expect(props.onSaved).not.toHaveBeenCalled();
},15000);

test('explica que falta cargar la propuesta y permite buscar en todos los períodos cargados',async()=>{
  apiGre.mockResolvedValueOnce(catalogos)
    .mockResolvedValueOnce({data:[],meta:{diagnostico:'SIN_COMPRAS_CARGADAS'}})
    .mockResolvedValueOnce({data:[],meta:{diagnostico:'CONCILIACION_PENDIENTE'}});
  render(<AdminGreEditor {...propsBusqueda} detalle={compraParaBusqueda} onCancel={props.onClose} />);
  await screen.findByText(/04\/11\/2026/);
  fireEvent.change(screen.getByRole('textbox',{name:'RUC proveedor',exact:true}),{target:{value:'20295458551'}});
  fireEvent.click(screen.getByRole('button',{name:'Buscar facturas'}));
  expect(await screen.findByText(/No hay comprobantes cargados/)).toBeTruthy();
  fireEvent.click(screen.getByRole('checkbox',{name:'Todos los períodos cargados'}));
  expect(screen.queryByText(/No hay comprobantes cargados/)).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Buscar facturas'}));
  expect(await screen.findByText(/Hay una propuesta pendiente de conciliación/)).toBeTruthy();
  expect(apiGre.mock.calls[2][2].query.periodo).toBe('*');
},15000);

test('busca la serie y el número por separado y no presenta un error del servidor como lista vacía',async()=>{
  apiGre.mockResolvedValueOnce(catalogos).mockRejectedValueOnce(new Error('Backend comercial no disponible.'));
  render(<AdminGreEditor {...propsBusqueda} detalle={compraParaBusqueda} onCancel={props.onClose} />);
  await screen.findByText(/04\/11\/2026/);
  fireEvent.mouseDown(screen.getByRole('button',{name:'Buscar por'}));
  fireEvent.click(await screen.findByRole('option',{name:'Serie y número de factura'}));
  fireEvent.change(screen.getByRole('textbox',{name:'Serie factura',exact:true}),{target:{value:'f001'}});
  fireEvent.change(screen.getByRole('textbox',{name:'Número factura',exact:true}),{target:{value:'123'}});
  fireEvent.click(screen.getByRole('button',{name:'Buscar facturas'}));
  expect(await screen.findByText('Backend comercial no disponible.')).toBeTruthy();
  expect(screen.queryByText(/No se encontraron facturas/)).toBeNull();
  expect(apiGre.mock.calls[1][2].query).toEqual({periodo:'2026-11',tipo_busqueda:'comprobante',incluir_resumen:'1',buscar:'',serie:'F001',numero:'123'});
},15000);
