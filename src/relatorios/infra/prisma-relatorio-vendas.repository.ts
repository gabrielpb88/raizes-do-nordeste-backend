import { Injectable } from '@nestjs/common';
import { EnumCanalPedido, STATUS_COM_PAGAMENTO_APROVADO } from '../../pedidos/domain/pedido';
import { Prisma } from '../../shared/infra/prisma/gerado/client';
import { PrismaService } from '../../shared/infra/prisma/prisma.service';
import { RelatorioVendasRepository } from '../domain/relatorio-vendas.repository';
import { FiltroDeVendas, VendasDaUnidade, VendasDoCanal, VendasDoProduto } from '../domain/vendas';

interface LinhaDeValores {
  pedidos: bigint;
  subtotal_centavos: bigint;
  desconto_centavos: bigint;
  total_centavos: bigint;
}

interface LinhaDaUnidade extends LinhaDeValores {
  unidade_id: number;
  unidade: string;
}

interface LinhaDoCanal extends LinhaDeValores {
  canal_pedido: EnumCanalPedido;
}

interface LinhaDoProduto {
  produto_id: number;
  produto: string;
  quantidade: bigint;
  receita_centavos: bigint;
}

const VALORES = Prisma.sql`
  COUNT(*)::bigint AS pedidos,
  (SUM(p.subtotal) * 100)::bigint AS subtotal_centavos,
  (SUM(p.desconto) * 100)::bigint AS desconto_centavos,
  (SUM(p.total) * 100)::bigint AS total_centavos`;

function valores(linha: LinhaDeValores) {
  return {
    pedidos: Number(linha.pedidos),
    subtotalEmCentavos: Number(linha.subtotal_centavos),
    descontoEmCentavos: Number(linha.desconto_centavos),
    totalEmCentavos: Number(linha.total_centavos),
  };
}

function condicoes(filtro: FiltroDeVendas): Prisma.Sql {
  const status = STATUS_COM_PAGAMENTO_APROVADO.map((valor) => Prisma.sql`${valor}::status_pedido`);
  const partes = [
    Prisma.sql`p.status IN (${Prisma.join(status)})`,
    Prisma.sql`p.criado_em >= ${filtro.inicio}`,
    Prisma.sql`p.criado_em < ${filtro.fim}`,
  ];

  if (filtro.unidadeId !== undefined) {
    partes.push(Prisma.sql`p.unidade_id = ${filtro.unidadeId}`);
  }

  if (filtro.canalPedido !== undefined) {
    partes.push(Prisma.sql`p.canal_pedido = ${filtro.canalPedido}::canal_pedido`);
  }

  return Prisma.join(partes, ' AND ');
}

@Injectable()
export class PrismaRelatorioVendasRepository extends RelatorioVendasRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async porUnidade(filtro: FiltroDeVendas): Promise<VendasDaUnidade[]> {
    const linhas = await this.prisma.client.$queryRaw<LinhaDaUnidade[]>`
      SELECT p.unidade_id, u.nome AS unidade, ${VALORES}
      FROM pedido p
      JOIN unidade u ON u.id = p.unidade_id
      WHERE ${condicoes(filtro)}
      GROUP BY p.unidade_id, u.nome
      ORDER BY total_centavos DESC, u.nome`;

    return linhas.map((linha) => ({ unidadeId: linha.unidade_id, unidade: linha.unidade, ...valores(linha) }));
  }

  async porCanal(filtro: FiltroDeVendas): Promise<VendasDoCanal[]> {
    const linhas = await this.prisma.client.$queryRaw<LinhaDoCanal[]>`
      SELECT p.canal_pedido::text AS canal_pedido, ${VALORES}
      FROM pedido p
      WHERE ${condicoes(filtro)}
      GROUP BY p.canal_pedido
      ORDER BY total_centavos DESC, p.canal_pedido`;

    return linhas.map((linha) => ({ canalPedido: linha.canal_pedido, ...valores(linha) }));
  }

  async porProduto(filtro: FiltroDeVendas): Promise<VendasDoProduto[]> {
    const linhas = await this.prisma.client.$queryRaw<LinhaDoProduto[]>`
      SELECT i.produto_id, pr.nome AS produto,
        SUM(i.quantidade)::bigint AS quantidade,
        (SUM(i.quantidade * i.preco_unitario) * 100)::bigint AS receita_centavos
      FROM item_pedido i
      JOIN pedido p ON p.id = i.pedido_id
      JOIN produto pr ON pr.id = i.produto_id
      WHERE ${condicoes(filtro)}
      GROUP BY i.produto_id, pr.nome
      ORDER BY quantidade DESC, receita_centavos DESC, pr.nome`;

    return linhas.map((linha) => ({
      produtoId: linha.produto_id,
      produto: linha.produto,
      quantidade: Number(linha.quantidade),
      receitaEmCentavos: Number(linha.receita_centavos),
    }));
  }
}
