import {leerCompraXml,leerFacturaCompraXml,prepararProductosCompra} from './greCompraXml';
const doc={doc_serie:'F001',doc_numero:'123',prov_doc:'20295458551'};
const xml=(cambios='')=>`<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2" xmlns:c="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2" xmlns:a="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2">
<c:ID>F001-000123</c:ID><c:InvoiceTypeCode>01</c:InvoiceTypeCode>
<a:AccountingSupplierParty><a:Party><a:PartyIdentification><c:ID>20295458551</c:ID></a:PartyIdentification></a:Party></a:AccountingSupplierParty>
<a:AccountingCustomerParty><a:Party><a:PartyIdentification><c:ID>20614126435</c:ID></a:PartyIdentification></a:Party></a:AccountingCustomerParty>
<a:InvoiceLine><c:ID>1</c:ID><c:InvoicedQuantity unitCode="NIU">10.000</c:InvoicedQuantity><a:Item><c:Description>Cajas &amp; bolsas</c:Description><a:SellersItemIdentification><c:ID>P01</c:ID></a:SellersItemIdentification></a:Item></a:InvoiceLine>${cambios}</Invoice>`;
test('lee UBL por namespace, conserva el codigo proveedor y no inventa peso',()=>{
  const [p]=leerCompraXml(xml(),doc,'20614126435');
  expect(p.descripcion).toBe('Cajas & bolsas');expect(p.cantidad).toBe('10');expect(p.cod_proveedor).toBe('P01');expect(p.peso).toBe('');
  expect(prepararProductosCompra([{...p,cantidad:'3.50'}],[{codigo:'NIU'}])[0].cantidad).toBe('3.50');
});
test('carga factura y productos desde archivo XML sin seleccionar comprobante SIRE',()=>{
  const contenido=xml('<c:IssueDate>2026-11-15</c:IssueDate><c:DocumentCurrencyCode>PEN</c:DocumentCurrencyCode><a:LegalMonetaryTotal><c:PayableAmount>118.00</c:PayableAmount></a:LegalMonetaryTotal>')
    .replace('<a:PartyIdentification><c:ID>20295458551</c:ID></a:PartyIdentification>','<a:PartyIdentification><c:ID>20295458551</c:ID></a:PartyIdentification><a:PartyLegalEntity><c:RegistrationName>Proveedor XML</c:RegistrationName></a:PartyLegalEntity>');
  const resultado=leerFacturaCompraXml(contenido,'20614126435');
  expect(resultado.documento).toMatchObject({origen_dato:'MANUAL',doc_serie:'F001',doc_numero:'000123',prov_doc:'20295458551',prov_razon_social:'Proveedor XML',total:'118.00',moneda:'PEN'});
  expect(resultado.productos[0].descripcion).toBe('Cajas & bolsas');
  expect(()=>leerFacturaCompraXml(contenido,'20999999999')).toThrow();
});
test('rechaza XML de otro proveedor, receptor o comprobante y declaraciones externas',()=>{
  for(const contenido of [xml().replace('20295458551','20999999999'),xml().replace('20614126435','20999999999'),xml().replace('F001-000123','F002-1'),`<!DOCTYPE x>${xml()}`,'<Invoice>']) {
    expect(()=>leerCompraXml(contenido,doc,'20614126435')).toThrow();
  }
});
test('exige seleccion y unidades y valida el traslado parcial sin redondear cantidades',()=>{
  const [p]=leerCompraXml(xml(),doc,'20614126435');
  for(const patch of [{seleccionado:false},{cantidad:'11'},{cantidad:'0'},{cantidad:'1.001'},{cont_und:'OTRO'}]) {
    expect(()=>prepararProductosCompra([{...p,...patch}],[{codigo:'NIU'}])).toThrow();
  }
});
