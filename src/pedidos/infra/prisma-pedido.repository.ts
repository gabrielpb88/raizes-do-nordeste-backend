import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../shared/infra/prisma/prisma.service';
import { MudancaDeStatus } from '../domain/mudanca-de-status';
import { Pedido } from '../domain/pedido';
import { PedidoRepository } from '../domain/pedido.repository';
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

  async salvar(pedido: Pedido): Promise<Pedido> {
    const registro = pedido.id
      ? await this.prisma.client.pedido.update({
          where: { id: pedido.id },
          data: { status: pedido.status },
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
}
