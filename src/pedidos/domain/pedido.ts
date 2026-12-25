import { ItemPedido } from './item-pedido';
import { PedidoNaoAguardaPagamento } from './pedido-nao-aguarda-pagamento.error';

export const CANAIS_PEDIDO = ['APP', 'TOTEM', 'BALCAO', 'PICKUP', 'WEB'] as const;

export type CanalPedido = (typeof CANAIS_PEDIDO)[number];

export const STATUS_PEDIDO = [
  'AGUARDANDO_PAGAMENTO',
  'PAGAMENTO_APROVADO',
  'EM_PREPARO',
  'PRONTO',
  'ENTREGUE',
  'CANCELADO',
  'PAGAMENTO_RECUSADO',
] as const;

export type StatusPedido = (typeof STATUS_PEDIDO)[number];

export const STATUS_NA_FILA_DA_COZINHA: readonly StatusPedido[] = ['PAGAMENTO_APROVADO', 'EM_PREPARO'];

export interface DadosNovoPedido {
  unidadeId: number;
  canalPedido: CanalPedido;
  clienteId: number | null;
  registradoPorId: number | null;
  itens: ItemPedido[];
}

interface DadosPedido extends DadosNovoPedido {
  status: StatusPedido;
  subtotalEmCentavos: number;
  descontoEmCentavos: number;
  totalEmCentavos: number;
}

export interface PropriedadesPedido extends DadosPedido {
  id: number;
  criadoEm: Date;
  atualizadoEm: Date;
}

function agruparPorProduto(itens: ItemPedido[]): ItemPedido[] {
  const porProduto = new Map<number, ItemPedido>();

  for (const item of itens) {
    const existente = porProduto.get(item.produtoId);
    porProduto.set(item.produtoId, existente ? existente.somarQuantidade(item.quantidade) : item);
  }

  return [...porProduto.values()];
}

export class Pedido {
  private constructor(
    private readonly dados: DadosPedido,
    readonly id?: number,
    readonly criadoEm?: Date,
    readonly atualizadoEm?: Date,
  ) {}

  static criar(dados: DadosNovoPedido): Pedido {
    const itens = agruparPorProduto(dados.itens);
    const subtotalEmCentavos = itens.reduce((soma, item) => soma + item.valorEmCentavos, 0);

    return new Pedido({
      ...dados,
      itens,
      status: 'AGUARDANDO_PAGAMENTO',
      subtotalEmCentavos,
      descontoEmCentavos: 0,
      totalEmCentavos: subtotalEmCentavos,
    });
  }

  static restaurar({ id, criadoEm, atualizadoEm, ...dados }: PropriedadesPedido): Pedido {
    return new Pedido({ ...dados, itens: [...dados.itens] }, id, criadoEm, atualizadoEm);
  }

  get unidadeId(): number {
    return this.dados.unidadeId;
  }

  get canalPedido(): CanalPedido {
    return this.dados.canalPedido;
  }

  get clienteId(): number | null {
    return this.dados.clienteId;
  }

  get registradoPorId(): number | null {
    return this.dados.registradoPorId;
  }

  get itens(): readonly ItemPedido[] {
    return this.dados.itens;
  }

  get status(): StatusPedido {
    return this.dados.status;
  }

  garantirAguardandoPagamento(): void {
    if (this.dados.status !== 'AGUARDANDO_PAGAMENTO') {
      throw new PedidoNaoAguardaPagamento(this.dados.status);
    }
  }

  aprovarPagamento(): void {
    this.garantirAguardandoPagamento();
    this.dados.status = 'PAGAMENTO_APROVADO';
  }

  get subtotalEmCentavos(): number {
    return this.dados.subtotalEmCentavos;
  }

  get descontoEmCentavos(): number {
    return this.dados.descontoEmCentavos;
  }

  get totalEmCentavos(): number {
    return this.dados.totalEmCentavos;
  }
}
