import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class PedidosEmAndamento extends ErroDominio {
  constructor() {
    super(
      'PEDIDOS_EM_ANDAMENTO',
      'Há pedidos em andamento; aguarde a entrega ou cancele-os antes de pedir a exclusão dos dados.',
      EnumTipoErroDominio.CONFLITO,
    );
  }
}
