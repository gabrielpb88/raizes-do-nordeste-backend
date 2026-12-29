import { Injectable } from '@nestjs/common';
import { ResumoDeRegistros } from '../../shared/domain/resumo-de-registros';
import {
  Consentimento,
  ConsentimentoRepository,
  EnumFinalidadeConsentimento,
} from '../domain/consentimento.repository';
import { ContaFidelidade, SituacaoContaFidelidade } from '../domain/conta-fidelidade';
import { ContaFidelidadeNaoEncontrada } from '../domain/conta-fidelidade-nao-encontrada.error';
import { ContaFidelidadeRepository } from '../domain/conta-fidelidade.repository';
import { EnumTipoMovimentoPontos, MovimentoPontos } from '../domain/movimento-pontos';
import { PontosInsuficientes } from '../domain/pontos-insuficientes.error';
import { pontosGanhos } from '../domain/regras-de-pontos';

export interface FidelidadeDoTitular {
  conta: SituacaoContaFidelidade | null;
  consentimentos: Consentimento[];
  movimentos: ResumoDeRegistros;
}

export interface ResultadoDaAnonimizacao {
  consentimentosRevogados: number;
  pontosDescartados: number;
}

@Injectable()
export class ProgramaDeFidelidade {
  constructor(
    private readonly contas: ContaFidelidadeRepository,
    private readonly consentimentos: ConsentimentoRepository,
  ) {}

  async clientePeloCpf(cpf: string): Promise<number> {
    const conta = await this.contas.buscarPorCpf(cpf);

    if (!conta || !(await this.participa(conta))) {
      throw new ContaFidelidadeNaoEncontrada('Nenhuma conta de fidelidade ativa com o CPF informado.');
    }

    return conta.usuarioId;
  }

  async resgatar(usuarioId: number, pedidoId: number, pontos: number): Promise<MovimentoPontos> {
    const conta = await this.contas.buscarPorUsuario(usuarioId);

    if (!conta || !(await this.participa(conta))) {
      throw new ContaFidelidadeNaoEncontrada();
    }

    if ((await this.contas.subtrairDoSaldo(usuarioId, pontos)) === null) {
      throw new PontosInsuficientes(`Saldo de pontos insuficiente para resgatar ${pontos} pontos.`);
    }

    return this.contas.salvarMovimento({ usuarioId, pedidoId, tipo: EnumTipoMovimentoPontos.RESGATE, pontos: -pontos });
  }

  async creditar(usuarioId: number, pedidoId: number, valorPagoEmCentavos: number): Promise<number> {
    const pontos = pontosGanhos(valorPagoEmCentavos);
    const conta = await this.contas.buscarPorUsuario(usuarioId);

    if (pontos === 0 || !conta || !(await this.participa(conta))) {
      return 0;
    }

    await this.contas.somarAoSaldo(usuarioId, pontos);
    await this.contas.salvarMovimento({ usuarioId, pedidoId, tipo: EnumTipoMovimentoPontos.CREDITO, pontos });

    return pontos;
  }

  async estornarDoPedido(usuarioId: number, pedidoId: number): Promise<number> {
    const pontosDoPedido = await this.contas.somarPontosDoPedido(usuarioId, pedidoId);

    if (pontosDoPedido === 0) {
      return 0;
    }

    if (pontosDoPedido < 0) {
      await this.contas.somarAoSaldo(usuarioId, -pontosDoPedido);
    } else if ((await this.contas.subtrairDoSaldo(usuarioId, pontosDoPedido)) === null) {
      throw new PontosInsuficientes(
        `Saldo de pontos insuficiente para retirar os ${pontosDoPedido} pontos creditados pelo pedido ${pedidoId}.`,
      );
    }

    await this.contas.salvarMovimento({
      usuarioId,
      pedidoId,
      tipo: EnumTipoMovimentoPontos.ESTORNO,
      pontos: -pontosDoPedido,
    });

    return -pontosDoPedido;
  }

  async anonimizarTitular(usuarioId: number): Promise<ResultadoDaAnonimizacao> {
    const consentimentosRevogados = await this.consentimentos.revogarTodos(usuarioId);
    const conta = await this.contas.buscarPorUsuario(usuarioId);

    if (!conta) {
      return { consentimentosRevogados, pontosDescartados: 0 };
    }

    await this.contas.anonimizar(usuarioId);

    if (conta.saldoPontos > 0) {
      await this.contas.salvarMovimento({
        usuarioId,
        pedidoId: null,
        tipo: EnumTipoMovimentoPontos.ANONIMIZACAO,
        pontos: -conta.saldoPontos,
      });
    }

    return { consentimentosRevogados, pontosDescartados: conta.saldoPontos };
  }

  async dadosDoTitular(usuarioId: number): Promise<FidelidadeDoTitular> {
    const [conta, consentimentos, movimentos] = await Promise.all([
      this.contas.buscarPorUsuario(usuarioId),
      this.consentimentos.listar(usuarioId),
      this.contas.resumirMovimentos(usuarioId),
    ]);
    const ativa = consentimentos.some(
      (consentimento) =>
        consentimento.finalidade === EnumFinalidadeConsentimento.FIDELIDADE && consentimento.revogadoEm === null,
    );

    return { conta: conta ? { conta, ativa } : null, consentimentos, movimentos };
  }

  private participa(conta: ContaFidelidade): Promise<boolean> {
    return this.consentimentos.possuiAtivo(conta.usuarioId, EnumFinalidadeConsentimento.FIDELIDADE);
  }
}
