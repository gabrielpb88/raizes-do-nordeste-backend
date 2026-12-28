import { ErroDominio } from '../../shared/domain/erro-dominio';
import type { StatusPedido } from './pedido';

export class PedidoNaoCancelavel extends ErroDominio {
  constructor(status: StatusPedido) {
    super('PEDIDO_NAO_CANCELAVEL', `O pedido está em ${status} e não pode ser cancelado.`, 'CONFLITO');
  }
}
