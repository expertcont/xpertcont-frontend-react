const UBL_INVOICE='urn:oasis:names:specification:ubl:schema:xsd:Invoice-2';
const CAC='urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2';
const CBC='urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2';
const hijos=(node,ns,name)=>Array.from(node?.children || []).filter(n=>n.namespaceURI===ns && n.localName===name);
const hijo=(node,ns,name)=>hijos(node,ns,name)[0];
const texto=node=>node?.textContent?.trim() || '';
const numero=v=>String(v).replace(/^0+(?=\d)/,'');
function rucParte(root,parte) {
  const accounting=hijo(root,CAC,parte),party=hijo(accounting,CAC,'Party');
  return texto(hijo(hijo(party,CAC,'PartyIdentification'),CBC,'ID'))
    || texto(hijo(hijo(party,CAC,'PartyTaxScheme'),CBC,'CompanyID'))
    || texto(hijo(accounting,CBC,'CustomerAssignedAccountID'));
}
function raizFacturaXml(xml) {
  if(typeof xml!=='string' || new Blob([xml]).size>2*1024*1024)throw new Error('El XML debe tener como máximo 2 MB.');
  if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw new Error('El XML contiene declaraciones no admitidas.');
  const parsed=new DOMParser().parseFromString(xml,'application/xml'),root=parsed.documentElement;
  if(parsed.getElementsByTagNameNS('*','parsererror').length || root?.localName!=='Invoice' || root?.namespaceURI!==UBL_INVOICE)throw new Error('El archivo no es una factura XML UBL válida.');
  return root;
}
export function leerCompraXml(xml,documento,empresa) {
  const root=raizFacturaXml(xml);
  const id=texto(hijo(root,CBC,'ID')),tipo=texto(hijo(root,CBC,'InvoiceTypeCode'));
  const guion=id.lastIndexOf('-'),serie=id.slice(0,guion),correlativo=id.slice(guion+1);
  if(tipo!=='01' || guion<1 || serie.toUpperCase()!==documento.doc_serie.toUpperCase() || numero(correlativo)!==numero(documento.doc_numero)
    || rucParte(root,'AccountingSupplierParty')!==documento.prov_doc || rucParte(root,'AccountingCustomerParty')!==empresa) {
    throw new Error('El XML no corresponde a la factura seleccionada, su proveedor o la empresa receptora.');
  }
  const lineas=hijos(root,CAC,'InvoiceLine');
  if(!lineas.length || lineas.length>1000)throw new Error('La factura debe contener entre 1 y 1000 productos.');
  return lineas.map((linea,index)=>{
    const item=hijo(linea,CAC,'Item'),cantidad=hijo(linea,CBC,'InvoicedQuantity');
    return {xml_linea:index+1,seleccionado:true,descripcion:hijos(item,CBC,'Description').map(texto).join(' ') || texto(hijo(item,CBC,'Name')),
      cantidad:texto(cantidad).replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,''),cantidad_facturada:texto(cantidad),cont_und:cantidad?.getAttribute('unitCode') || '',
      cod_proveedor:texto(hijo(hijo(item,CAC,'SellersItemIdentification'),CBC,'ID')),id_producto:'',peso:''};
  });
}

export function leerFacturaCompraXml(xml,empresa) {
  const root=raizFacturaXml(xml),id=texto(hijo(root,CBC,'ID')),guion=id.lastIndexOf('-');
  const party=hijo(hijo(root,CAC,'AccountingSupplierParty'),CAC,'Party');
  const documento={origen_dato:'MANUAL',desdeXml:true,doc_cod:'01',prov_tipo_doc:'6',
    prov_doc:rucParte(root,'AccountingSupplierParty'),
    prov_razon_social:texto(hijo(hijo(party,CAC,'PartyLegalEntity'),CBC,'RegistrationName'))
      || texto(hijo(hijo(party,CAC,'PartyName'),CBC,'Name')),
    doc_serie:id.slice(0,guion),doc_numero:id.slice(guion+1),
    fecha_emision:texto(hijo(root,CBC,'IssueDate')),moneda:texto(hijo(root,CBC,'DocumentCurrencyCode')),
    total:texto(hijo(hijo(root,CAC,'LegalMonetaryTotal'),CBC,'PayableAmount')),
  };
  if(!/^\d{11}$/.test(documento.prov_doc) || !documento.prov_razon_social
    || !/^\d{4}-\d{2}-\d{2}$/.test(documento.fecha_emision) || !/^[A-Z]{3}$/.test(documento.moneda)
    || !/^\d+(?:\.\d+)?$/.test(documento.total)) {
    throw new Error('El XML debe incluir RUC y nombre del proveedor, fecha de emisión, moneda e importe total.');
  }
  return {documento,productos:leerCompraXml(xml,documento,empresa)};
}

export function prepararProductosCompra(productos,unidades) {
  const seleccionados=productos.filter(p=>p.seleccionado);
  if(!seleccionados.length)throw new Error('Selecciona al menos un producto para trasladar.');
  return seleccionados.map(p=>{
    if(!p.descripcion.trim() || p.descripcion.trim().length>500)throw new Error('Revisa la descripción de los productos (máximo 500 caracteres).');
    if(!/^\d{1,12}(?:\.\d{1,2})?$/.test(p.cantidad) || Number(p.cantidad)<=0 || !Number.isFinite(Number(p.cantidad_facturada))
      || Number(p.cantidad)>Number(p.cantidad_facturada))throw new Error('Revisa las cantidades: deben ser positivas, tener hasta 2 decimales y no superar lo facturado.');
    if(!unidades.some(u=>u.codigo===p.cont_und))throw new Error('Selecciona una unidad del catálogo para cada producto.');
    if(p.cod_proveedor.length>50)throw new Error('El código del proveedor admite hasta 50 caracteres.');
    return {id_producto:'',descripcion:p.descripcion.trim(),cantidad:p.cantidad,cont_und:p.cont_und,cod_proveedor:p.cod_proveedor,peso:''};
  });
}
