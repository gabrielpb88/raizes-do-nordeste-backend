import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class ProdutoIndisponivel extends ErroDominio {
  constructor(produtoId: number) {
    super(
      'PRODUTO_INDISPONIVEL',
      `Produto ${produtoId} indisponível no cardápio da unidade.`,
      EnumTipoErroDominio.CONFLITO,
    );
  }
}
