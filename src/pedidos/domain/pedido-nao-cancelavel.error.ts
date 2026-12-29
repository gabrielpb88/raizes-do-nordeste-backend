import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';
import type { EnumStatusPedido } from './pedido';

export class PedidoNaoCancelavel extends ErroDominio {
  constructor(status: EnumStatusPedido) {
    super(
      'PEDIDO_NAO_CANCELAVEL',
      `O pedido está em ${status} e não pode ser cancelado.`,
      EnumTipoErroDominio.CONFLITO,
    );
  }
}
