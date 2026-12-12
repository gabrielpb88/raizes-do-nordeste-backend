import { Paginacao } from '../../shared/app/paginacao';
import { SituacaoUnidade, Unidade } from './unidade';

export interface FiltroUnidades {
  situacao?: SituacaoUnidade;
  cidade?: string;
}

export interface PaginaUnidades {
  itens: Unidade[];
  total: number;
}

export abstract class UnidadeRepository {
  abstract buscarPorId(id: number): Promise<Unidade | null>;

  abstract listar(
    filtro: FiltroUnidades,
    paginacao: Paginacao,
  ): Promise<PaginaUnidades>;

  abstract salvar(unidade: Unidade): Promise<Unidade>;
}
