import { ErroDominio } from '../../shared/domain/erro-dominio';
import type { StatusPedido } from './pedido';

export class PedidoNaoAguardaPagamento extends ErroDominio {
  constructor(status: StatusPedido) {
    super('PEDIDO_NAO_AGUARDA_PAGAMENTO', `O pedido está em ${status} e não aceita pagamento.`, 'CONFLITO');
  }
}
