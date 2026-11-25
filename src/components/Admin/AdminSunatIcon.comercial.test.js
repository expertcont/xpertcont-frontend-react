import React from 'react';
import { render, fireEvent, screen, waitFor } from '@testing-library/react';
import axios from 'axios';
import AdminSunatIcon from './AdminSunatIcon';
import { useDialog } from './AdminConfirmDialogProvider';
jest.mock('axios', () => ({ __esModule:true, default:{ post:jest.fn() } }));
jest.mock('./AdminConfirmDialogProvider', () => ({ useDialog: jest.fn() }));
const confirmDialog = jest.fn();
beforeEach(() => { jest.clearAllMocks(); confirmDialog.mockResolvedValue({isConfirmed:true}); useDialog.mockReturnValue({confirmDialog}); });
for (const comprobante of ['03-B001-0006573','01-F001-0006573']) {
 test('comercial conserva detalle HTTP: '+comprobante, async () => {
  axios.post.mockRejectedValue({response:{status:500,data:{mensaje_usuario:'Detalle comercial de prueba'}}});
  render(<AdminSunatIcon comprobante={comprobante} comprobante_key={comprobante} backHost="http://backend.test" periodoTrabajo="2026" idAnfitrion="1" contabilidadTrabajo="20539579356" documentoId="20539579356" elemento={1} />);
  fireEvent.click(screen.getByAltText('Icono Sunat01'));
  await waitFor(() => expect(confirmDialog).toHaveBeenCalledWith(expect.objectContaining({message:expect.stringContaining('Detalle comercial de prueba')})));
  expect(axios.post).toHaveBeenCalledWith('http://backend.test/ad_ventacpe',expect.not.objectContaining({accion_cdr:expect.anything()}),{});
 });
}
