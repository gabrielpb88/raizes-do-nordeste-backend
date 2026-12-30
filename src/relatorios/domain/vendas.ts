import { EnumCanalPedido } from '../../pedidos/domain/pedido';

export interface FiltroDeVendas {
  inicio: Date;
  fim: Date;
  unidadeId?: number;
  canalPedido?: EnumCanalPedido;
}

export interface ValoresDeVenda {
  pedidos: number;
  subtotalEmCentavos: number;
  descontoEmCentavos: number;
  totalEmCentavos: number;
}

export interface VendasDaUnidade extends ValoresDeVenda {
  unidadeId: number;
  unidade: string;
}

export interface VendasDoCanal extends ValoresDeVenda {
  canalPedido: EnumCanalPedido;
}

export interface VendasDoProduto {
  produtoId: number;
  produto: string;
  quantidade: number;
  receitaEmCentavos: number;
}

export interface TotaisDeProdutos {
  quantidade: number;
  receitaEmCentavos: number;
}

export function somarValores(itens: readonly ValoresDeVenda[]): ValoresDeVenda {
  return itens.reduce<ValoresDeVenda>(
    (soma, item) => ({
      pedidos: soma.pedidos + item.pedidos,
      subtotalEmCentavos: soma.subtotalEmCentavos + item.subtotalEmCentavos,
      descontoEmCentavos: soma.descontoEmCentavos + item.descontoEmCentavos,
      totalEmCentavos: soma.totalEmCentavos + item.totalEmCentavos,
    }),
    { pedidos: 0, subtotalEmCentavos: 0, descontoEmCentavos: 0, totalEmCentavos: 0 },
  );
}

export function somarProdutos(itens: readonly VendasDoProduto[]): TotaisDeProdutos {
  return itens.reduce<TotaisDeProdutos>(
    (soma, item) => ({
      quantidade: soma.quantidade + item.quantidade,
      receitaEmCentavos: soma.receitaEmCentavos + item.receitaEmCentavos,
    }),
    { quantidade: 0, receitaEmCentavos: 0 },
  );
}
