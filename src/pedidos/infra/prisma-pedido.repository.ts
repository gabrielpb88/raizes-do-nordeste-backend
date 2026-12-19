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

  async salvar(pedido: Pedido): Promise<Pedido> {
    const registro = await this.prisma.client.pedido.create({
      data: toPersistence(pedido),
      include: INCLUSAO_PEDIDO,
    });

    return toDomain(registro);
  }

  async registrarMudancaDeStatus(mudanca: MudancaDeStatus): Promise<void> {
    await this.prisma.client.pedidoStatusHistorico.create({ data: mudanca });
  }
}
