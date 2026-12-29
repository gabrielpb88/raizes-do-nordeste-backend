import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class ProdutoNaoEncontrado extends ErroDominio {
  constructor(id: number) {
    super('PRODUTO_NAO_ENCONTRADO', `Produto ${id} não encontrado.`, EnumTipoErroDominio.NAO_ENCONTRADO);
  }
}
