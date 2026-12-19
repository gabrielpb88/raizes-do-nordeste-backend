import { Paginacao } from '../../shared/app/paginacao';
import { ItemCardapio } from './item-cardapio';
import { ProdutoUnidade } from './produto-unidade';

export interface FiltroCardapio {
  categoriaId?: number;
}

export interface PaginaCardapio {
  itens: ItemCardapio[];
  total: number;
}

export abstract class ProdutoUnidadeRepository {
  abstract buscar(
    unidadeId: number,
    produtoId: number,
  ): Promise<ProdutoUnidade | null>;

  abstract salvar(produtoUnidade: ProdutoUnidade): Promise<ProdutoUnidade>;

  abstract listarCardapio(
    unidadeId: number,
    filtro: FiltroCardapio,
    paginacao: Paginacao,
  ): Promise<PaginaCardapio>;
}
