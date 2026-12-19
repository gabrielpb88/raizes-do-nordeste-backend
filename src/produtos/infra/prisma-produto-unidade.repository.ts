import { Injectable } from '@nestjs/common';
import { calcularDeslocamento, Paginacao } from '../../shared/app/paginacao';
import { Prisma } from '../../shared/infra/prisma/gerado/client';
import { PrismaService } from '../../shared/infra/prisma/prisma.service';
import { ProdutoUnidade } from '../domain/produto-unidade';
import {
  FiltroCardapio,
  PaginaCardapio,
  ProdutoUnidadeRepository,
} from '../domain/produto-unidade.repository';
import {
  SELECAO_ITEM_CARDAPIO,
  toDomain,
  toItemCardapio,
  toPersistence,
} from './produto-unidade.mapper';

@Injectable()
export class PrismaProdutoUnidadeRepository extends ProdutoUnidadeRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async buscar(
    unidadeId: number,
    produtoId: number,
  ): Promise<ProdutoUnidade | null> {
    const registro = await this.prisma.client.produtoUnidade.findUnique({
      where: { unidadeId_produtoId: { unidadeId, produtoId } },
    });

    return registro ? toDomain(registro) : null;
  }

  async salvar(produtoUnidade: ProdutoUnidade): Promise<ProdutoUnidade> {
    const dados = toPersistence(produtoUnidade);

    const registro = await this.prisma.client.produtoUnidade.upsert({
      where: {
        unidadeId_produtoId: {
          unidadeId: dados.unidadeId,
          produtoId: dados.produtoId,
        },
      },
      create: dados,
      update: { ativo: dados.ativo },
    });

    return toDomain(registro);
  }

  async listarCardapio(
    unidadeId: number,
    filtro: FiltroCardapio,
    paginacao: Paginacao,
  ): Promise<PaginaCardapio> {
    const where: Prisma.ProdutoUnidadeWhereInput = {
      unidadeId,
      ativo: true,
      produto: {
        ativo: true,
        categoriaId: filtro.categoriaId,
        categoria: { ativo: true },
      },
    };

    const [registros, total] = await Promise.all([
      this.prisma.client.produtoUnidade.findMany({
        where,
        select: SELECAO_ITEM_CARDAPIO,
        orderBy: [
          { produto: { categoria: { nome: 'asc' } } },
          { produto: { nome: 'asc' } },
          { produtoId: 'asc' },
        ],
        skip: calcularDeslocamento(paginacao),
        take: paginacao.limite,
      }),
      this.prisma.client.produtoUnidade.count({ where }),
    ]);

    return { itens: registros.map(toItemCardapio), total };
  }
}
