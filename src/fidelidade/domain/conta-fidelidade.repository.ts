import { Paginacao } from '../../shared/app/paginacao';
import { ResumoDeRegistros } from '../../shared/domain/resumo-de-registros';
import { ContaFidelidade } from './conta-fidelidade';
import { DadosMovimentoPontos, MovimentoPontos } from './movimento-pontos';

export interface PaginaMovimentosPontos {
  itens: MovimentoPontos[];
  total: number;
}

export abstract class ContaFidelidadeRepository {
  abstract buscarPorUsuario(usuarioId: number): Promise<ContaFidelidade | null>;

  abstract buscarPorCpf(cpf: string): Promise<ContaFidelidade | null>;

  abstract criar(usuarioId: number, cpf: string): Promise<ContaFidelidade>;

  abstract somarAoSaldo(usuarioId: number, pontos: number): Promise<number>;

  abstract subtrairDoSaldo(usuarioId: number, pontos: number): Promise<number | null>;

  abstract salvarMovimento(movimento: DadosMovimentoPontos): Promise<MovimentoPontos>;

  abstract somarPontosDoPedido(usuarioId: number, pedidoId: number): Promise<number>;

  abstract listarMovimentos(usuarioId: number, paginacao: Paginacao): Promise<PaginaMovimentosPontos>;

  abstract anonimizar(usuarioId: number): Promise<void>;

  abstract resumirMovimentos(usuarioId: number): Promise<ResumoDeRegistros>;
}
