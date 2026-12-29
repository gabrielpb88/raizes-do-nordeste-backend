import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';
import type { EnumStatusPedido } from './pedido';

export class TransicaoDeStatusInvalida extends ErroDominio {
  constructor(atual: EnumStatusPedido, novo: EnumStatusPedido) {
    super(
      'TRANSICAO_DE_STATUS_INVALIDA',
      `O pedido está em ${atual} e não pode passar para ${novo}.`,
      EnumTipoErroDominio.CONFLITO,
    );
  }
}
