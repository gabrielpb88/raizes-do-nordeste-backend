import { Paginacao } from '../../shared/app/paginacao';
import { EnumSituacaoUnidade, Unidade } from './unidade';

export interface FiltroUnidades {
  situacao?: EnumSituacaoUnidade;
  cidade?: string;
}

export interface PaginaUnidades {
  itens: Unidade[];
  total: number;
}

export abstract class UnidadeRepository {
  abstract buscarPorId(id: number): Promise<Unidade | null>;

  abstract listar(filtro: FiltroUnidades, paginacao: Paginacao): Promise<PaginaUnidades>;

  abstract salvar(unidade: Unidade): Promise<Unidade>;
}
