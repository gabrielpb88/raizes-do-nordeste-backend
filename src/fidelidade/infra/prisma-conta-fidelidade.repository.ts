import { Injectable } from '@nestjs/common';
import { calcularDeslocamento, Paginacao } from '../../shared/app/paginacao';
import { ResumoDeRegistros } from '../../shared/domain/resumo-de-registros';
import { PrismaService } from '../../shared/infra/prisma/prisma.service';
import { violouUnicidade } from '../../shared/infra/prisma/violou-unicidade';
import { ContaFidelidade } from '../domain/conta-fidelidade';
import { ContaFidelidadeRepository, PaginaMovimentosPontos } from '../domain/conta-fidelidade.repository';
import { AdesaoJaRealizada } from '../domain/adesao-ja-realizada.error';
import { CpfJaCadastrado } from '../domain/cpf-ja-cadastrado.error';
import { DadosMovimentoPontos, MovimentoPontos } from '../domain/movimento-pontos';

interface RegistroConta {
  usuarioId: number;
  cpf: string | null;
  saldoPontos: number;
  aderiuEm: Date;
}

function toDomain(registro: RegistroConta | null): ContaFidelidade | null {
  return registro?.cpf ? { ...registro, cpf: registro.cpf } : null;
}

@Injectable()
export class PrismaContaFidelidadeRepository extends ContaFidelidadeRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async buscarPorUsuario(usuarioId: number): Promise<ContaFidelidade | null> {
    return toDomain(await this.prisma.client.contaFidelidade.findUnique({ where: { usuarioId } }));
  }

  async buscarPorCpf(cpf: string): Promise<ContaFidelidade | null> {
    return toDomain(await this.prisma.client.contaFidelidade.findUnique({ where: { cpf } }));
  }

  async criar(usuarioId: number, cpf: string): Promise<ContaFidelidade> {
    try {
      const registro = await this.prisma.client.contaFidelidade.create({ data: { usuarioId, cpf } });

      return { ...registro, cpf };
    } catch (erro) {
      if (violouUnicidade(erro, 'cpf')) {
        throw new CpfJaCadastrado();
      }

      if (violouUnicidade(erro, 'usuario')) {
        throw new AdesaoJaRealizada();
      }

      throw erro;
    }
  }

  async somarAoSaldo(usuarioId: number, pontos: number): Promise<number> {
    const conta = await this.prisma.client.contaFidelidade.update({
      where: { usuarioId },
      data: { saldoPontos: { increment: pontos } },
      select: { saldoPontos: true },
    });

    return conta.saldoPontos;
  }

  async subtrairDoSaldo(usuarioId: number, pontos: number): Promise<number | null> {
    const { count } = await this.prisma.client.contaFidelidade.updateMany({
      where: { usuarioId, saldoPontos: { gte: pontos } },
      data: { saldoPontos: { decrement: pontos } },
    });

    if (count === 0) {
      return null;
    }

    const conta = await this.prisma.client.contaFidelidade.findUniqueOrThrow({
      where: { usuarioId },
      select: { saldoPontos: true },
    });

    return conta.saldoPontos;
  }

  salvarMovimento(movimento: DadosMovimentoPontos): Promise<MovimentoPontos> {
    return this.prisma.client.movimentoPontos.create({ data: movimento });
  }

  async somarPontosDoPedido(usuarioId: number, pedidoId: number): Promise<number> {
    const resultado = await this.prisma.client.movimentoPontos.aggregate({
      where: { usuarioId, pedidoId },
      _sum: { pontos: true },
    });

    return resultado._sum.pontos ?? 0;
  }

  async listarMovimentos(usuarioId: number, paginacao: Paginacao): Promise<PaginaMovimentosPontos> {
    const [itens, total] = await Promise.all([
      this.prisma.client.movimentoPontos.findMany({
        where: { usuarioId },
        orderBy: { id: 'desc' },
        skip: calcularDeslocamento(paginacao),
        take: paginacao.limite,
      }),
      this.prisma.client.movimentoPontos.count({ where: { usuarioId } }),
    ]);

    return { itens, total };
  }

  async anonimizar(usuarioId: number): Promise<void> {
    await this.prisma.client.contaFidelidade.update({
      where: { usuarioId },
      data: { cpf: null, saldoPontos: 0 },
    });
  }

  async resumirMovimentos(usuarioId: number): Promise<ResumoDeRegistros> {
    const resumo = await this.prisma.client.movimentoPontos.aggregate({
      where: { usuarioId },
      _count: { _all: true },
      _min: { criadoEm: true },
      _max: { criadoEm: true },
    });

    return { total: resumo._count._all, primeiroEm: resumo._min.criadoEm, ultimoEm: resumo._max.criadoEm };
  }
}
