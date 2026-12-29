import { ApiProperty } from '@nestjs/swagger';
import { centavosParaReais } from '../../shared/domain/dinheiro';
import { PedidoComHistorico } from '../app/buscar-pedido.use-case';
import { ItemPedido } from '../domain/item-pedido';
import { MudancaDeStatusRegistrada } from '../domain/mudanca-de-status';
import {
  CANAIS_PEDIDO,
  EnumCanalPedido,
  EnumStatusPedido,
  Pedido,
  STATUS_NA_FILA_DA_COZINHA,
  STATUS_PEDIDO,
} from '../domain/pedido';

export class ItemPedidoDto {
  @ApiProperty({ example: 1 })
  produtoId!: number;

  @ApiProperty({ example: 'Cuscuz com queijo coalho' })
  nome!: string;

  @ApiProperty({ example: 2 })
  quantidade!: number;

  @ApiProperty({
    example: 14.9,
    description: 'Preço do produto no momento da venda, em reais',
  })
  precoUnitario!: number;

  @ApiProperty({ example: 29.8, description: 'precoUnitario × quantidade, em reais' })
  valorTotal!: number;

  static deItem(item: ItemPedido): ItemPedidoDto {
    return {
      produtoId: item.produtoId,
      nome: item.nome,
      quantidade: item.quantidade,
      precoUnitario: centavosParaReais(item.precoUnitarioEmCentavos),
      valorTotal: centavosParaReais(item.valorEmCentavos),
    };
  }
}

export class PedidoDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 1 })
  unidadeId!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 2,
    description: 'Cliente dono do pedido; null nos pedidos sem cadastro (BALCAO e TOTEM)',
  })
  clienteId!: number | null;

  @ApiProperty({ enum: CANAIS_PEDIDO, example: EnumCanalPedido.APP })
  canalPedido!: EnumCanalPedido;

  @ApiProperty({ enum: STATUS_PEDIDO, example: EnumStatusPedido.AGUARDANDO_PAGAMENTO })
  status!: EnumStatusPedido;

  @ApiProperty({ type: [ItemPedidoDto] })
  itens!: ItemPedidoDto[];

  @ApiProperty({ example: 29.8, description: 'Soma dos itens, em reais' })
  subtotal!: number;

  @ApiProperty({ example: 0, description: 'Desconto aplicado, em reais (R$ 0,10 por ponto resgatado)' })
  desconto!: number;

  @ApiProperty({ example: 0, description: 'Pontos de fidelidade resgatados no pedido' })
  pontosResgatados!: number;

  @ApiProperty({ example: 29.8, description: 'Valor a pagar, em reais' })
  total!: number;

  @ApiProperty({ example: '2026-12-19T12:00:00.000Z' })
  criadoEm!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'Motivo informado no cancelamento; null se o pedido não foi cancelado ou foi cancelado sem motivo',
  })
  motivoCancelamento!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'Data e hora do cancelamento; null se o pedido não foi cancelado',
  })
  canceladoEm!: string | null;

  static dePedido(pedido: Pedido): PedidoDto {
    return {
      id: pedido.id!,
      unidadeId: pedido.unidadeId,
      clienteId: pedido.clienteId,
      canalPedido: pedido.canalPedido,
      status: pedido.status,
      itens: pedido.itens.map((item) => ItemPedidoDto.deItem(item)),
      subtotal: centavosParaReais(pedido.subtotalEmCentavos),
      desconto: centavosParaReais(pedido.descontoEmCentavos),
      pontosResgatados: pedido.pontosResgatados,
      total: centavosParaReais(pedido.totalEmCentavos),
      criadoEm: pedido.criadoEm!.toISOString(),
      motivoCancelamento: pedido.motivoCancelamento,
      canceladoEm: pedido.canceladoEm?.toISOString() ?? null,
    };
  }
}

export class PedidosPaginadosDto {
  @ApiProperty({ type: [PedidoDto] })
  itens!: PedidoDto[];

  @ApiProperty({ example: 1 })
  pagina!: number;

  @ApiProperty({ example: 20 })
  limite!: number;

  @ApiProperty({ example: 10 })
  total!: number;

  @ApiProperty({ example: 1 })
  totalPaginas!: number;
}

export class MudancaDeStatusDto {
  @ApiProperty({
    enum: STATUS_PEDIDO,
    nullable: true,
    example: null,
    description: 'null na criação do pedido',
  })
  statusAnterior!: EnumStatusPedido | null;

  @ApiProperty({ enum: STATUS_PEDIDO, example: EnumStatusPedido.AGUARDANDO_PAGAMENTO })
  statusNovo!: EnumStatusPedido;

  @ApiProperty({ example: '2026-12-19T12:00:00.000Z' })
  criadoEm!: string;

  static deMudanca(mudanca: MudancaDeStatusRegistrada): MudancaDeStatusDto {
    return {
      statusAnterior: mudanca.statusAnterior,
      statusNovo: mudanca.statusNovo,
      criadoEm: mudanca.criadoEm.toISOString(),
    };
  }
}

export class PedidoDetalhadoDto extends PedidoDto {
  @ApiProperty({
    type: [MudancaDeStatusDto],
    description: 'Linha do tempo do pedido, da criação ao status atual',
  })
  historicoStatus!: MudancaDeStatusDto[];

  static dePedidoComHistorico({ pedido, historicoStatus }: PedidoComHistorico): PedidoDetalhadoDto {
    return {
      ...PedidoDto.dePedido(pedido),
      historicoStatus: historicoStatus.map((mudanca) => MudancaDeStatusDto.deMudanca(mudanca)),
    };
  }
}

export class ItemNaFilaDto {
  @ApiProperty({ example: 1 })
  produtoId!: number;

  @ApiProperty({ example: 'Cuscuz com queijo coalho' })
  nome!: string;

  @ApiProperty({ example: 2 })
  quantidade!: number;
}

export class PedidoNaFilaDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 1 })
  unidadeId!: number;

  @ApiProperty({ enum: CANAIS_PEDIDO, example: EnumCanalPedido.BALCAO })
  canalPedido!: EnumCanalPedido;

  @ApiProperty({ enum: STATUS_NA_FILA_DA_COZINHA, example: EnumStatusPedido.PAGAMENTO_APROVADO })
  status!: EnumStatusPedido;

  @ApiProperty({ type: [ItemNaFilaDto] })
  itens!: ItemNaFilaDto[];

  @ApiProperty({ example: '2026-12-19T12:00:00.000Z' })
  criadoEm!: string;

  static dePedido(pedido: Pedido): PedidoNaFilaDto {
    return {
      id: pedido.id!,
      unidadeId: pedido.unidadeId,
      canalPedido: pedido.canalPedido,
      status: pedido.status,
      itens: pedido.itens.map((item) => ({
        produtoId: item.produtoId,
        nome: item.nome,
        quantidade: item.quantidade,
      })),
      criadoEm: pedido.criadoEm!.toISOString(),
    };
  }
}

export class FilaPaginadaDto {
  @ApiProperty({ type: [PedidoNaFilaDto] })
  itens!: PedidoNaFilaDto[];

  @ApiProperty({ example: 1 })
  pagina!: number;

  @ApiProperty({ example: 20 })
  limite!: number;

  @ApiProperty({ example: 3 })
  total!: number;

  @ApiProperty({ example: 1 })
  totalPaginas!: number;
}
