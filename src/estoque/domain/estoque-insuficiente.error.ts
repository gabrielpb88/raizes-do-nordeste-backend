import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class EstoqueInsuficiente extends ErroDominio {
  constructor(produtoId: number) {
    super('ESTOQUE_INSUFICIENTE', `Estoque insuficiente para o produto ${produtoId}.`, EnumTipoErroDominio.CONFLITO);
  }
}
