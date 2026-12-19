import { ProdutoParaVenda } from './produto-para-venda';

export abstract class ProdutoParaVendaRepository {
  abstract buscarNaUnidade(unidadeId: number, produtoIds: number[]): Promise<ProdutoParaVenda[]>;
}
