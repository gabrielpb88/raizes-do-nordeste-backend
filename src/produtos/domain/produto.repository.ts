import { Paginacao } from '../../shared/app/paginacao';
import { Produto } from './produto';

export interface FiltroProdutos {
  categoriaId?: number;
  ativo?: boolean;
}

export interface PaginaProdutos {
  itens: Produto[];
  total: number;
}

export abstract class ProdutoRepository {
  abstract buscarPorId(id: number): Promise<Produto | null>;

  abstract listar(
    filtro: FiltroProdutos,
    paginacao: Paginacao,
  ): Promise<PaginaProdutos>;

  abstract salvar(produto: Produto): Promise<Produto>;
}
