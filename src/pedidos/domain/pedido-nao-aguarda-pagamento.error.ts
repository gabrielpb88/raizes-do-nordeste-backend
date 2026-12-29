import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';
import type { EnumStatusPedido } from './pedido';

export class PedidoNaoAguardaPagamento extends ErroDominio {
  constructor(status: EnumStatusPedido) {
    super(
      'PEDIDO_NAO_AGUARDA_PAGAMENTO',
      `O pedido está em ${status} e não aceita pagamento.`,
      EnumTipoErroDominio.CONFLITO,
    );
  }
}
