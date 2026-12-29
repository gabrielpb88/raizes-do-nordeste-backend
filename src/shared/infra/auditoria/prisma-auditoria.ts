import { Injectable } from '@nestjs/common';
import { Auditoria, PaginaAuditoria } from '../../app/auditoria';
import { calcularDeslocamento, Paginacao } from '../../app/paginacao';
import {
  DadosAuditados,
  EnumAcaoAuditoria,
  EnumEntidadeAuditada,
  EventoAuditoria,
  FiltroAuditoria,
} from '../../domain/registro-auditoria';
import { RequestContext } from '../contexto/request-context';
import { Prisma } from '../prisma/gerado/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PrismaAuditoria extends Auditoria {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contexto: RequestContext,
  ) {
    super();
  }

  async registrar(evento: EventoAuditoria): Promise<void> {
    const requestId = this.contexto.requestId;

    if (!requestId) {
      throw new Error('Auditoria registrada fora de uma requisição: request id ausente.');
    }

    await this.prisma.client.logAuditoria.create({
      data: {
        usuarioId: evento.usuarioId,
        acao: evento.acao,
        entidade: evento.entidade,
        entidadeId: String(evento.entidadeId),
        dados: evento.dados as Prisma.InputJsonObject,
        requestId,
      },
    });
  }

  async listar(filtro: FiltroAuditoria, paginacao: Paginacao): Promise<PaginaAuditoria> {
    const where: Prisma.LogAuditoriaWhereInput = {
      acao: filtro.acao,
      entidade: filtro.entidade,
      entidadeId: filtro.entidadeId,
      usuarioId: filtro.usuarioId,
    };

    const [registros, total] = await Promise.all([
      this.prisma.client.logAuditoria.findMany({
        where,
        orderBy: { id: 'desc' },
        skip: calcularDeslocamento(paginacao),
        take: paginacao.limite,
      }),
      this.prisma.client.logAuditoria.count({ where }),
    ]);

    return {
      itens: registros.map((registro) => ({
        id: registro.id,
        usuarioId: registro.usuarioId,
        acao: registro.acao as EnumAcaoAuditoria,
        entidade: registro.entidade as EnumEntidadeAuditada,
        entidadeId: registro.entidadeId,
        dados: registro.dados as DadosAuditados | null,
        requestId: registro.requestId,
        criadoEm: registro.criadoEm,
      })),
      total,
    };
  }
}
