import { Injectable } from '@nestjs/common';
import { calcularDeslocamento, Paginacao } from '../../shared/app/paginacao';
import { Prisma } from '../../shared/infra/prisma/gerado/client';
import { PrismaService } from '../../shared/infra/prisma/prisma.service';
import { Produto } from '../domain/produto';
import {
  FiltroProdutos,
  PaginaProdutos,
  ProdutoRepository,
} from '../domain/produto.repository';
import { toDomain, toPersistence } from './produto.mapper';

@Injectable()
export class PrismaProdutoRepository extends ProdutoRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async buscarPorId(id: number): Promise<Produto | null> {
    const registro = await this.prisma.client.produto.findUnique({
      where: { id },
    });

    return registro ? toDomain(registro) : null;
  }

  async listar(
    filtro: FiltroProdutos,
    paginacao: Paginacao,
  ): Promise<PaginaProdutos> {
    const where: Prisma.ProdutoWhereInput = {
      categoriaId: filtro.categoriaId,
      ativo: filtro.ativo,
    };

    const [registros, total] = await Promise.all([
      this.prisma.client.produto.findMany({
        where,
        orderBy: { id: 'asc' },
        skip: calcularDeslocamento(paginacao),
        take: paginacao.limite,
      }),
      this.prisma.client.produto.count({ where }),
    ]);

    return { itens: registros.map(toDomain), total };
  }

  async salvar(produto: Produto): Promise<Produto> {
    const dados = toPersistence(produto);

    const registro = produto.id
      ? await this.prisma.client.produto.update({
          where: { id: produto.id },
          data: dados,
        })
      : await this.prisma.client.produto.create({ data: dados });

    return toDomain(registro);
  }
}
