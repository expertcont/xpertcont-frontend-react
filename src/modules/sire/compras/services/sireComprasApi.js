import axios from "axios";
const backHost = process.env.REACT_APP_BACK_HOST || process.env.BACK_HOST || "https://xpertcont-backend-js-production-50e6.up.railway.app";
const endpoint = backHost + "/sire/compras/propuesta";
export const sireComprasApi = {
  sesionPortalUrl: contexto => endpoint + '/sesion-portal/' + contexto,
  recuperarPresentacion: contexto => axios.get(backHost + '/sire/compras/presentacion/' + contexto),
  presentar: (accion,payload) => axios.post(backHost + '/sire/compras/presentacion/' + accion,payload,{timeout:120000}),
  descargarReemplazo: (id,contexto) => axios.get(backHost + '/sire/compras/presentacion/reemplazo/archivo/' + encodeURIComponent(id) + '/' + contexto,{responseType:'blob'}),
  revisarConciliacion: (ticket, contexto) => axios.get(backHost + '/sire/compras/personalizada/conciliacion/' + encodeURIComponent(ticket) + '/' + contexto),
  confirmarConciliacion: (ticket, payload) => axios.post(backHost + '/sire/compras/personalizada/conciliar/' + encodeURIComponent(ticket), payload),
  listarPersonalizada: contexto => axios.get(backHost + '/sire/compras/personalizada/' + contexto),
  importarPersonalizada: payload => axios.post(backHost + '/sire/compras/personalizada/importar', payload),
  crearPersonalizada: payload => axios.post(backHost + '/sire/compras/personalizada', payload),
  editarPersonalizada: (id, payload) => axios.put(backHost + '/sire/compras/personalizada/' + id, payload),
  eliminarPersonalizada: (id, payload) => axios.delete(backHost + '/sire/compras/personalizada/' + id, { data: payload }),
  catalogos: ({ id_anfitrion, id_invitado }) => Promise.all([
    axios.get(backHost + "/usuario/periodos/" + encodeURIComponent(id_anfitrion)),
    axios.get(backHost + "/usuario/contabilidades/" + encodeURIComponent(id_anfitrion) + "/" + encodeURIComponent(id_invitado)),
  ]),
  recuperar: contexto => axios.get(endpoint + "/" + contexto),
  ejecutar: (accion, payload) => axios.post(endpoint + "/" + (accion === "ticket" ? "ticket" : "consultar"), payload),
  generarToken: payload => axios.post(endpoint + "/token", payload),
  generarTokenSire: payload => axios.post(endpoint + "/token-sire", payload),
  generarTokenLegacy: payload => axios.post(endpoint + "/token-legacy", payload),
  // Token via LOGIN PORTAL. Solo se usa cuando el usuario elige expresamente
  // la accion manual "XML con token portal".
  generarTokenPortal: payload => axios.post(endpoint + "/token-portal", payload, { timeout: 120000 }),
  descargarXml: payload => axios.post(endpoint + "/xml", payload, { responseType: "blob" }),
  descargarXmlPortal: payload => axios.post(endpoint + "/xml-portal", payload, { responseType: "blob" }),
  descargarXmlTercero: payload => axios.post(endpoint + "/xml-tercero", payload, { responseType: "blob", timeout: 65000 }),
  descargarArchivoCrudo: payload => axios.post(endpoint + "/archivo-crudo", payload, { responseType: "blob" }),
  descargar: contexto => axios.get(endpoint + "/archivo/" + contexto, { responseType: "blob" }),
};
