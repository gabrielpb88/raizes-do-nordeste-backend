import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../shared/infra/prisma/prisma.service';
import { Pagamento } from '../domain/pagamento';
import { PagamentoRepository } from '../domain/pagamento.repository';
import { toDomain, toPersistence } from './pagamento.mapper';

@Injectable()
export class PrismaPagamentoRepository extends PagamentoRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async buscarPorId(id: number): Promise<Pagamento | null> {
    const registro = await this.prisma.client.pagamento.findUnique({ where: { id } });

    return registro ? toDomain(registro) : null;
  }

  async buscarUltimoDoPedido(pedidoId: number): Promise<Pagamento | null> {
    const registro = await this.prisma.client.pagamento.findFirst({
      where: { pedidoId },
      orderBy: { tentativa: 'desc' },
    });

    return registro ? toDomain(registro) : null;
  }

  async salvar(pagamento: Pagamento): Promise<Pagamento> {
    const dados = toPersistence(pagamento);

    const registro = pagamento.id
      ? await this.prisma.client.pagamento.update({ where: { id: pagamento.id }, data: dados })
      : await this.prisma.client.pagamento.create({ data: dados });

    return toDomain(registro);
  }
}
