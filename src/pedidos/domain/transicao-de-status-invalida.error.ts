import { ErroDominio } from '../../shared/domain/erro-dominio';
import type { StatusPedido } from './pedido';

export class TransicaoDeStatusInvalida extends ErroDominio {
  constructor(atual: StatusPedido, novo: StatusPedido) {
    super('TRANSICAO_DE_STATUS_INVALIDA', `O pedido está em ${atual} e não pode passar para ${novo}.`, 'CONFLITO');
  }
}
