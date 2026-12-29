import { descontoDoResgate, VALOR_DO_PONTO_EM_CENTAVOS } from '../../fidelidade/domain/regras-de-pontos';
import { ItemPedido } from './item-pedido';
import { PedidoNaoAguardaPagamento } from './pedido-nao-aguarda-pagamento.error';
import { PedidoNaoCancelavel } from './pedido-nao-cancelavel.error';
import { ResgateMaiorQueOTotal } from './resgate-maior-que-o-total.error';
import { TransicaoDeStatusInvalida } from './transicao-de-status-invalida.error';

export const EnumCanalPedido = {
  APP: 'APP',
  TOTEM: 'TOTEM',
  BALCAO: 'BALCAO',
  PICKUP: 'PICKUP',
  WEB: 'WEB',
} as const;

export type EnumCanalPedido = (typeof EnumCanalPedido)[keyof typeof EnumCanalPedido];

export const CANAIS_PEDIDO: readonly EnumCanalPedido[] = Object.values(EnumCanalPedido);

export const EnumStatusPedido = {
  AGUARDANDO_PAGAMENTO: 'AGUARDANDO_PAGAMENTO',
  PAGAMENTO_APROVADO: 'PAGAMENTO_APROVADO',
  EM_PREPARO: 'EM_PREPARO',
  PRONTO: 'PRONTO',
  ENTREGUE: 'ENTREGUE',
  CANCELADO: 'CANCELADO',
  PAGAMENTO_RECUSADO: 'PAGAMENTO_RECUSADO',
} as const;

export type EnumStatusPedido = (typeof EnumStatusPedido)[keyof typeof EnumStatusPedido];

export const STATUS_PEDIDO: readonly EnumStatusPedido[] = Object.values(EnumStatusPedido);

export const STATUS_NA_FILA_DA_COZINHA: readonly EnumStatusPedido[] = [
  EnumStatusPedido.PAGAMENTO_APROVADO,
  EnumStatusPedido.EM_PREPARO,
];

export const STATUS_ALTERAVEIS_PELA_EQUIPE = [
  EnumStatusPedido.EM_PREPARO,
  EnumStatusPedido.PRONTO,
  EnumStatusPedido.ENTREGUE,
] as const;

export type StatusAlteravelPelaEquipe = (typeof STATUS_ALTERAVEIS_PELA_EQUIPE)[number];

export const STATUS_COM_PAGAMENTO_APROVADO: readonly EnumStatusPedido[] = [
  EnumStatusPedido.PAGAMENTO_APROVADO,
  EnumStatusPedido.EM_PREPARO,
  EnumStatusPedido.PRONTO,
  EnumStatusPedido.ENTREGUE,
];

export const STATUS_EM_ANDAMENTO: readonly EnumStatusPedido[] = [
  EnumStatusPedido.AGUARDANDO_PAGAMENTO,
  EnumStatusPedido.PAGAMENTO_APROVADO,
  EnumStatusPedido.EM_PREPARO,
  EnumStatusPedido.PRONTO,
];

const STATUS_ANTERIOR: Record<StatusAlteravelPelaEquipe, EnumStatusPedido> = {
  [EnumStatusPedido.EM_PREPARO]: EnumStatusPedido.PAGAMENTO_APROVADO,
  [EnumStatusPedido.PRONTO]: EnumStatusPedido.EM_PREPARO,
  [EnumStatusPedido.ENTREGUE]: EnumStatusPedido.PRONTO,
};

export interface DadosNovoPedido {
  unidadeId: number;
  canalPedido: EnumCanalPedido;
  clienteId: number | null;
  registradoPorId: number | null;
  itens: ItemPedido[];
  pontosResgatados?: number;
}

interface DadosPedido extends DadosNovoPedido {
  pontosResgatados: number;
  status: EnumStatusPedido;
  subtotalEmCentavos: number;
  descontoEmCentavos: number;
  totalEmCentavos: number;
  motivoCancelamento: string | null;
  canceladoEm: Date | null;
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
    const pontosResgatados = dados.pontosResgatados ?? 0;
    const descontoEmCentavos = descontoDoResgate(pontosResgatados);

    if (descontoEmCentavos > subtotalEmCentavos) {
      throw new ResgateMaiorQueOTotal(pontosResgatados, Math.floor(subtotalEmCentavos / VALOR_DO_PONTO_EM_CENTAVOS));
    }

    return new Pedido({
      ...dados,
      itens,
      status: EnumStatusPedido.AGUARDANDO_PAGAMENTO,
      pontosResgatados,
      subtotalEmCentavos,
      descontoEmCentavos,
      totalEmCentavos: subtotalEmCentavos - descontoEmCentavos,
      motivoCancelamento: null,
      canceladoEm: null,
    });
  }

  static restaurar({ id, criadoEm, atualizadoEm, ...dados }: PropriedadesPedido): Pedido {
    return new Pedido({ ...dados, itens: [...dados.itens] }, id, criadoEm, atualizadoEm);
  }

  get unidadeId(): number {
    return this.dados.unidadeId;
  }

  get canalPedido(): EnumCanalPedido {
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

  get status(): EnumStatusPedido {
    return this.dados.status;
  }

  garantirAguardandoPagamento(): void {
    if (this.dados.status !== EnumStatusPedido.AGUARDANDO_PAGAMENTO) {
      throw new PedidoNaoAguardaPagamento(this.dados.status);
    }
  }

  aprovarPagamento(): void {
    this.garantirAguardandoPagamento();
    this.dados.status = EnumStatusPedido.PAGAMENTO_APROVADO;
  }

  avancarPara(novo: StatusAlteravelPelaEquipe): void {
    if (this.dados.status !== STATUS_ANTERIOR[novo]) {
      throw new TransicaoDeStatusInvalida(this.dados.status, novo);
    }

    this.dados.status = novo;
  }

  pagamentoFoiAprovado(): boolean {
    return STATUS_COM_PAGAMENTO_APROVADO.includes(this.dados.status);
  }

  cancelar(motivo: string | null): void {
    if (!STATUS_EM_ANDAMENTO.includes(this.dados.status)) {
      throw new PedidoNaoCancelavel(this.dados.status);
    }

    this.dados.status = EnumStatusPedido.CANCELADO;
    this.dados.motivoCancelamento = motivo;
    this.dados.canceladoEm = new Date();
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

  get pontosResgatados(): number {
    return this.dados.pontosResgatados;
  }

  get motivoCancelamento(): string | null {
    return this.dados.motivoCancelamento;
  }

  get canceladoEm(): Date | null {
    return this.dados.canceladoEm;
  }
}
