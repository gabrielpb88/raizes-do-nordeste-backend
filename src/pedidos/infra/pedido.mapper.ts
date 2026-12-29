import { centavosParaDecimal, decimalParaCentavos } from '../../shared/infra/prisma/decimal';
import { Prisma } from '../../shared/infra/prisma/gerado/client';
import { ItemPedido } from '../domain/item-pedido';
import { Pedido } from '../domain/pedido';

export const INCLUSAO_PEDIDO = {
  itens: {
    include: { produto: { select: { nome: true } } },
    orderBy: { id: 'asc' },
  },
} satisfies Prisma.PedidoInclude;

type RegistroPedido = Prisma.PedidoGetPayload<{
  include: typeof INCLUSAO_PEDIDO;
}>;

export function toDomain(registro: RegistroPedido): Pedido {
  return Pedido.restaurar({
    id: registro.id,
    unidadeId: registro.unidadeId,
    canalPedido: registro.canalPedido,
    clienteId: registro.clienteId,
    registradoPorId: registro.registradoPorId,
    status: registro.status,
    subtotalEmCentavos: decimalParaCentavos(registro.subtotal),
    descontoEmCentavos: decimalParaCentavos(registro.desconto),
    totalEmCentavos: decimalParaCentavos(registro.total),
    pontosResgatados: registro.pontosResgatados,
    motivoCancelamento: registro.motivoCancelamento,
    canceladoEm: registro.canceladoEm,
    criadoEm: registro.criadoEm,
    atualizadoEm: registro.atualizadoEm,
    itens: registro.itens.map((item) =>
      ItemPedido.restaurar({
        produtoId: item.produtoId,
        nome: item.produto.nome,
        quantidade: item.quantidade,
        precoUnitarioEmCentavos: decimalParaCentavos(item.precoUnitario),
      }),
    ),
  });
}

export function toPersistence(pedido: Pedido) {
  return {
    unidadeId: pedido.unidadeId,
    canalPedido: pedido.canalPedido,
    clienteId: pedido.clienteId,
    registradoPorId: pedido.registradoPorId,
    status: pedido.status,
    subtotal: centavosParaDecimal(pedido.subtotalEmCentavos),
    desconto: centavosParaDecimal(pedido.descontoEmCentavos),
    total: centavosParaDecimal(pedido.totalEmCentavos),
    pontosResgatados: pedido.pontosResgatados,
    itens: {
      create: pedido.itens.map((item) => ({
        produtoId: item.produtoId,
        quantidade: item.quantidade,
        precoUnitario: centavosParaDecimal(item.precoUnitarioEmCentavos),
      })),
    },
  } satisfies Prisma.PedidoUncheckedCreateInput;
}
