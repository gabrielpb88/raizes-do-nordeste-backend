import { Paginacao } from '../../shared/app/paginacao';
import { EnumTipoMovimentacao, MovimentacaoEstoque } from './movimentacao-estoque';
import { SaldoEmEstoque } from './saldo-em-estoque';

export interface FiltroSaldos {
  produtoId?: number;
}

export interface PaginaSaldos {
  itens: SaldoEmEstoque[];
  total: number;
}

export interface FiltroMovimentacoes {
  unidadeId: number;
  produtoId?: number;
  tipo?: EnumTipoMovimentacao;
}

export interface PaginaMovimentacoes {
  itens: MovimentacaoEstoque[];
  total: number;
}

export abstract class EstoqueRepository {
  abstract somarAoSaldo(unidadeId: number, produtoId: number, quantidade: number): Promise<number>;

  abstract subtrairDoSaldo(unidadeId: number, produtoId: number, quantidade: number): Promise<number | null>;

  abstract salvarMovimentacao(movimentacao: MovimentacaoEstoque): Promise<MovimentacaoEstoque>;

  abstract listarSaldos(unidadeId: number, filtro: FiltroSaldos, paginacao: Paginacao): Promise<PaginaSaldos>;

  abstract listarMovimentacoes(filtro: FiltroMovimentacoes, paginacao: Paginacao): Promise<PaginaMovimentacoes>;
}
