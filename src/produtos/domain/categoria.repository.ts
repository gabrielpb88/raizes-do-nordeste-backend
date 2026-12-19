import { Paginacao } from '../../shared/app/paginacao';
import { Categoria } from './categoria';

export interface FiltroCategorias {
  ativo?: boolean;
}

export interface PaginaCategorias {
  itens: Categoria[];
  total: number;
}

export abstract class CategoriaRepository {
  abstract buscarPorId(id: number): Promise<Categoria | null>;

  abstract listar(
    filtro: FiltroCategorias,
    paginacao: Paginacao,
  ): Promise<PaginaCategorias>;

  abstract salvar(categoria: Categoria): Promise<Categoria>;
}
