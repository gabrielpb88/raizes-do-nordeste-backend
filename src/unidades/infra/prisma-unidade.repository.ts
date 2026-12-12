import { Injectable } from '@nestjs/common';
import { calcularDeslocamento, Paginacao } from '../../shared/app/paginacao';
import { Prisma } from '../../shared/infra/prisma/gerado/client';
import { PrismaService } from '../../shared/infra/prisma/prisma.service';
import { Unidade } from '../domain/unidade';
import {
  FiltroUnidades,
  PaginaUnidades,
  UnidadeRepository,
} from '../domain/unidade.repository';
import { toDomain, toPersistence } from './unidade.mapper';

@Injectable()
export class PrismaUnidadeRepository extends UnidadeRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async buscarPorId(id: number): Promise<Unidade | null> {
    const registro = await this.prisma.client.unidade.findUnique({
      where: { id },
    });

    return registro ? toDomain(registro) : null;
  }

  async listar(
    filtro: FiltroUnidades,
    paginacao: Paginacao,
  ): Promise<PaginaUnidades> {
    const where: Prisma.UnidadeWhereInput = {
      situacao: filtro.situacao,
      cidade: filtro.cidade
        ? { equals: filtro.cidade, mode: 'insensitive' }
        : undefined,
    };

    const [registros, total] = await Promise.all([
      this.prisma.client.unidade.findMany({
        where,
        orderBy: { id: 'asc' },
        skip: calcularDeslocamento(paginacao),
        take: paginacao.limite,
      }),
      this.prisma.client.unidade.count({ where }),
    ]);

    return { itens: registros.map(toDomain), total };
  }

  async salvar(unidade: Unidade): Promise<Unidade> {
    const dados = toPersistence(unidade);

    const registro = unidade.id
      ? await this.prisma.client.unidade.update({
          where: { id: unidade.id },
          data: dados,
        })
      : await this.prisma.client.unidade.create({ data: dados });

    return toDomain(registro);
  }
}
