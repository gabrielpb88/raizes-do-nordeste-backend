import { Injectable } from '@nestjs/common';
import { calcularDeslocamento, Paginacao } from '../../shared/app/paginacao';
import { Prisma } from '../../shared/infra/prisma/gerado/client';
import { PrismaService } from '../../shared/infra/prisma/prisma.service';
import { violouUnicidade } from '../../shared/infra/prisma/violou-unicidade';
import { Categoria } from '../domain/categoria';
import { CategoriaJaCadastrada } from '../domain/categoria-ja-cadastrada.error';
import {
  CategoriaRepository,
  FiltroCategorias,
  PaginaCategorias,
} from '../domain/categoria.repository';
import { toDomain, toPersistence } from './categoria.mapper';

@Injectable()
export class PrismaCategoriaRepository extends CategoriaRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async buscarPorId(id: number): Promise<Categoria | null> {
    const registro = await this.prisma.client.categoria.findUnique({
      where: { id },
    });

    return registro ? toDomain(registro) : null;
  }

  async listar(
    filtro: FiltroCategorias,
    paginacao: Paginacao,
  ): Promise<PaginaCategorias> {
    const where: Prisma.CategoriaWhereInput = { ativo: filtro.ativo };

    const [registros, total] = await Promise.all([
      this.prisma.client.categoria.findMany({
        where,
        orderBy: { id: 'asc' },
        skip: calcularDeslocamento(paginacao),
        take: paginacao.limite,
      }),
      this.prisma.client.categoria.count({ where }),
    ]);

    return { itens: registros.map(toDomain), total };
  }

  async salvar(categoria: Categoria): Promise<Categoria> {
    const dados = toPersistence(categoria);

    try {
      const registro = categoria.id
        ? await this.prisma.client.categoria.update({
            where: { id: categoria.id },
            data: dados,
          })
        : await this.prisma.client.categoria.create({ data: dados });

      return toDomain(registro);
    } catch (erro) {
      if (violouUnicidade(erro, 'nome')) {
        throw new CategoriaJaCadastrada();
      }

      throw erro;
    }
  }
}
