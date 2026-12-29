import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class EstornoNaoConfirmado extends ErroDominio {
  constructor(pedidoId: number) {
    super(
      'ESTORNO_NAO_CONFIRMADO',
      `O gateway de pagamento não confirmou o estorno do pedido ${pedidoId}. Tente cancelar novamente.`,
      EnumTipoErroDominio.CONFLITO,
    );
  }
}
