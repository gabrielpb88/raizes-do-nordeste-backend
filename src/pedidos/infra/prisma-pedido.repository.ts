import { Injectable } from '@nestjs/common';
import { calcularDeslocamento, Paginacao } from '../../shared/app/paginacao';
import { ResumoDeRegistros } from '../../shared/domain/resumo-de-registros';
import { Prisma } from '../../shared/infra/prisma/gerado/client';
import { PrismaService } from '../../shared/infra/prisma/prisma.service';
import { MudancaDeStatus, MudancaDeStatusRegistrada } from '../domain/mudanca-de-status';
import { Pedido, STATUS_EM_ANDAMENTO } from '../domain/pedido';
import { EnumOrdemPedidos, FiltroPedidos, PaginaPedidos, PedidoRepository } from '../domain/pedido.repository';
import { INCLUSAO_PEDIDO, toDomain, toPersistence } from './pedido.mapper';

@Injectable()
export class PrismaPedidoRepository extends PedidoRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async buscarPorId(id: number): Promise<Pedido | null> {
    const registro = await this.prisma.client.pedido.findUnique({ where: { id }, include: INCLUSAO_PEDIDO });

    return registro ? toDomain(registro) : null;
  }

  async buscarPorIdComBloqueio(id: number): Promise<Pedido | null> {
    await this.prisma.client.$queryRaw`SELECT id FROM pedido WHERE id = ${id} FOR UPDATE`;

    return this.buscarPorId(id);
  }

  async listar(filtro: FiltroPedidos, paginacao: Paginacao, ordem: EnumOrdemPedidos): Promise<PaginaPedidos> {
    const where: Prisma.PedidoWhereInput = {
      unidadeId: filtro.unidadeId,
      clienteId: filtro.clienteId,
      canalPedido: filtro.canalPedido,
      status: filtro.status ? { in: [...filtro.status] } : undefined,
    };

    const [registros, total] = await Promise.all([
      this.prisma.client.pedido.findMany({
        where,
        include: INCLUSAO_PEDIDO,
        orderBy: { id: ordem === EnumOrdemPedidos.MAIS_RECENTES ? 'desc' : 'asc' },
        skip: calcularDeslocamento(paginacao),
        take: paginacao.limite,
      }),
      this.prisma.client.pedido.count({ where }),
    ]);

    return { itens: registros.map(toDomain), total };
  }

  async listarHistoricoDeStatus(pedidoId: number): Promise<MudancaDeStatusRegistrada[]> {
    return this.prisma.client.pedidoStatusHistorico.findMany({
      where: { pedidoId },
      select: { statusAnterior: true, statusNovo: true, criadoEm: true },
      orderBy: [{ criadoEm: 'asc' }, { id: 'asc' }],
    });
  }

  async salvar(pedido: Pedido): Promise<Pedido> {
    const registro = pedido.id
      ? await this.prisma.client.pedido.update({
          where: { id: pedido.id },
          data: {
            status: pedido.status,
            motivoCancelamento: pedido.motivoCancelamento,
            canceladoEm: pedido.canceladoEm,
          },
          include: INCLUSAO_PEDIDO,
        })
      : await this.prisma.client.pedido.create({
          data: toPersistence(pedido),
          include: INCLUSAO_PEDIDO,
        });

    return toDomain(registro);
  }

  async registrarMudancaDeStatus(mudanca: MudancaDeStatus): Promise<void> {
    await this.prisma.client.pedidoStatusHistorico.create({ data: mudanca });
  }

  async possuiPedidoEmAndamento(clienteId: number): Promise<boolean> {
    const pedidos = await this.prisma.client.pedido.count({
      where: { clienteId, status: { in: [...STATUS_EM_ANDAMENTO] } },
    });

    return pedidos > 0;
  }

  async resumirDoCliente(clienteId: number): Promise<ResumoDeRegistros> {
    const resumo = await this.prisma.client.pedido.aggregate({
      where: { clienteId },
      _count: { _all: true },
      _min: { criadoEm: true },
      _max: { criadoEm: true },
    });

    return { total: resumo._count._all, primeiroEm: resumo._min.criadoEm, ultimoEm: resumo._max.criadoEm };
  }
}
