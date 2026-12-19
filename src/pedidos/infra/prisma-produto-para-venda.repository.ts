import { Injectable } from '@nestjs/common';
import { decimalParaCentavos } from '../../shared/infra/prisma/decimal';
import { PrismaService } from '../../shared/infra/prisma/prisma.service';
import { ProdutoParaVenda } from '../domain/produto-para-venda';
import { ProdutoParaVendaRepository } from '../domain/produto-para-venda.repository';

@Injectable()
export class PrismaProdutoParaVendaRepository extends ProdutoParaVendaRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async buscarNaUnidade(unidadeId: number, produtoIds: number[]): Promise<ProdutoParaVenda[]> {
    const registros = await this.prisma.client.produto.findMany({
      where: { id: { in: produtoIds } },
      select: {
        id: true,
        nome: true,
        preco: true,
        ativo: true,
        categoria: { select: { ativo: true } },
        unidades: { where: { unidadeId }, select: { ativo: true } },
      },
    });

    return registros.map((registro) => ({
      produtoId: registro.id,
      nome: registro.nome,
      precoEmCentavos: decimalParaCentavos(registro.preco),
      disponivelNaUnidade: registro.ativo && registro.categoria.ativo && (registro.unidades[0]?.ativo ?? false),
    }));
  }
}
