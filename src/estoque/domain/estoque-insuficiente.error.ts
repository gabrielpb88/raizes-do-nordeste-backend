import { ErroDominio } from '../../shared/domain/erro-dominio';

export class EstoqueInsuficiente extends ErroDominio {
  constructor() {
    super('ESTOQUE_INSUFICIENTE', 'Estoque insuficiente para o produto.', 'CONFLITO');
  }
}
