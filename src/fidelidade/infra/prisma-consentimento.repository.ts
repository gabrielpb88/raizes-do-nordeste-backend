import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../shared/infra/prisma/prisma.service';
import {
  Consentimento,
  ConsentimentoRepository,
  EnumFinalidadeConsentimento,
} from '../domain/consentimento.repository';

@Injectable()
export class PrismaConsentimentoRepository extends ConsentimentoRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async registrar(usuarioId: number, finalidade: EnumFinalidadeConsentimento): Promise<void> {
    await this.prisma.client.consentimento.create({ data: { usuarioId, finalidade } });
  }

  async possuiAtivo(usuarioId: number, finalidade: EnumFinalidadeConsentimento): Promise<boolean> {
    const ativos = await this.prisma.client.consentimento.count({
      where: { usuarioId, finalidade, revogadoEm: null },
    });

    return ativos > 0;
  }

  async revogar(usuarioId: number, finalidade: EnumFinalidadeConsentimento): Promise<Consentimento | null> {
    const revogados = await this.prisma.client.consentimento.updateManyAndReturn({
      where: { usuarioId, finalidade, revogadoEm: null },
      data: { revogadoEm: new Date() },
    });

    return revogados.sort((a, b) => b.id - a.id)[0] ?? null;
  }

  async revogarTodos(usuarioId: number): Promise<number> {
    const { count } = await this.prisma.client.consentimento.updateMany({
      where: { usuarioId, revogadoEm: null },
      data: { revogadoEm: new Date() },
    });

    return count;
  }

  listar(usuarioId: number): Promise<Consentimento[]> {
    return this.prisma.client.consentimento.findMany({ where: { usuarioId }, orderBy: { id: 'asc' } });
  }
}
