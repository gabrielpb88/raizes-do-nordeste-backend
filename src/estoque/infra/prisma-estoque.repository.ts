import { Injectable } from '@nestjs/common';
import { calcularDeslocamento, Paginacao } from '../../shared/app/paginacao';
import { Prisma } from '../../shared/infra/prisma/gerado/client';
import { PrismaService } from '../../shared/infra/prisma/prisma.service';
import {
  EstoqueRepository,
  FiltroMovimentacoes,
  FiltroSaldos,
  PaginaMovimentacoes,
  PaginaSaldos,
} from '../domain/estoque.repository';
import { MovimentacaoEstoque } from '../domain/movimentacao-estoque';
import { SELECAO_SALDO, toDomain, toPersistence, toSaldoEmEstoque } from './movimentacao-estoque.mapper';

@Injectable()
export class PrismaEstoqueRepository extends EstoqueRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async somarAoSaldo(unidadeId: number, produtoId: number, quantidade: number): Promise<number> {
    const registro = await this.prisma.client.produtoUnidade.upsert({
      where: { unidadeId_produtoId: { unidadeId, produtoId } },
      create: { unidadeId, produtoId, ativo: false, saldo: quantidade },
      update: { saldo: { increment: quantidade } },
      select: { saldo: true },
    });

    return registro.saldo;
  }

  async subtrairDoSaldo(unidadeId: number, produtoId: number, quantidade: number): Promise<number | null> {
    const { count } = await this.prisma.client.produtoUnidade.updateMany({
      where: { unidadeId, produtoId, saldo: { gte: quantidade } },
      data: { saldo: { decrement: quantidade } },
    });

    if (count === 0) {
      return null;
    }

    const registro = await this.prisma.client.produtoUnidade.findUniqueOrThrow({
      where: { unidadeId_produtoId: { unidadeId, produtoId } },
      select: { saldo: true },
    });

    return registro.saldo;
  }

  async salvarMovimentacao(movimentacao: MovimentacaoEstoque): Promise<MovimentacaoEstoque> {
    const registro = await this.prisma.client.movimentacaoEstoque.create({
      data: toPersistence(movimentacao),
    });

    return toDomain(registro);
  }

  async listarSaldos(unidadeId: number, filtro: FiltroSaldos, paginacao: Paginacao): Promise<PaginaSaldos> {
    const where: Prisma.ProdutoUnidadeWhereInput = {
      unidadeId,
      produtoId: filtro.produtoId,
    };

    const [registros, total] = await Promise.all([
      this.prisma.client.produtoUnidade.findMany({
        where,
        select: SELECAO_SALDO,
        orderBy: [{ produto: { nome: 'asc' } }, { produtoId: 'asc' }],
        skip: calcularDeslocamento(paginacao),
        take: paginacao.limite,
      }),
      this.prisma.client.produtoUnidade.count({ where }),
    ]);

    return { itens: registros.map(toSaldoEmEstoque), total };
  }

  async listarMovimentacoes(filtro: FiltroMovimentacoes, paginacao: Paginacao): Promise<PaginaMovimentacoes> {
    const where: Prisma.MovimentacaoEstoqueWhereInput = {
      unidadeId: filtro.unidadeId,
      produtoId: filtro.produtoId,
      tipo: filtro.tipo,
    };

    const [registros, total] = await Promise.all([
      this.prisma.client.movimentacaoEstoque.findMany({
        where,
        orderBy: [{ criadoEm: 'desc' }, { id: 'desc' }],
        skip: calcularDeslocamento(paginacao),
        take: paginacao.limite,
      }),
      this.prisma.client.movimentacaoEstoque.count({ where }),
    ]);

    return { itens: registros.map(toDomain), total };
  }
}
