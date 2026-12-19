import { ApiProperty } from '@nestjs/swagger';
import { centavosParaReais } from '../../shared/domain/dinheiro';
import { ItemPedido } from '../domain/item-pedido';
import type { CanalPedido, StatusPedido } from '../domain/pedido';
import { CANAIS_PEDIDO, Pedido, STATUS_PEDIDO } from '../domain/pedido';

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

  @ApiProperty({ enum: CANAIS_PEDIDO, example: 'APP' })
  canalPedido!: CanalPedido;

  @ApiProperty({ enum: STATUS_PEDIDO, example: 'AGUARDANDO_PAGAMENTO' })
  status!: StatusPedido;

  @ApiProperty({ type: [ItemPedidoDto] })
  itens!: ItemPedidoDto[];

  @ApiProperty({ example: 29.8, description: 'Soma dos itens, em reais' })
  subtotal!: number;

  @ApiProperty({ example: 0, description: 'Desconto aplicado, em reais' })
  desconto!: number;

  @ApiProperty({ example: 29.8, description: 'Valor a pagar, em reais' })
  total!: number;

  @ApiProperty({ example: '2026-12-19T12:00:00.000Z' })
  criadoEm!: string;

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
      total: centavosParaReais(pedido.totalEmCentavos),
      criadoEm: pedido.criadoEm!.toISOString(),
    };
  }
}
