import { ApiProperty } from '@nestjs/swagger';
import type { MovimentacaoRegistrada } from '../app/registrar-movimentacao-estoque.use-case';
import type { TipoMovimentacao } from '../domain/movimentacao-estoque';
import { MovimentacaoEstoque, TIPOS_MOVIMENTACAO } from '../domain/movimentacao-estoque';

export class MovimentacaoEstoqueDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 1 })
  unidadeId!: number;

  @ApiProperty({ example: 1 })
  produtoId!: number;

  @ApiProperty({ enum: TIPOS_MOVIMENTACAO, example: 'ENTRADA' })
  tipo!: TipoMovimentacao;

  @ApiProperty({ example: 20 })
  quantidade!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 2,
    description: 'Quem registrou; null quando foi o sistema (seed)',
  })
  usuarioId!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: null,
    description: 'Pedido que gerou a movimentação (baixa da venda); null nas movimentações manuais',
  })
  pedidoId!: number | null;

  @ApiProperty({ example: '2026-12-19T12:00:00.000Z' })
  criadoEm!: string;

  static deMovimentacao(movimentacao: MovimentacaoEstoque): MovimentacaoEstoqueDto {
    return {
      id: movimentacao.id!,
      unidadeId: movimentacao.unidadeId,
      produtoId: movimentacao.produtoId,
      tipo: movimentacao.tipo,
      quantidade: movimentacao.quantidade,
      usuarioId: movimentacao.usuarioId,
      pedidoId: movimentacao.pedidoId,
      criadoEm: movimentacao.criadoEm!.toISOString(),
    };
  }
}

export class MovimentacaoRegistradaDto extends MovimentacaoEstoqueDto {
  @ApiProperty({
    example: 50,
    description: 'Saldo do produto na unidade depois da movimentação',
  })
  saldo!: number;

  static deRegistro({ movimentacao, saldo }: MovimentacaoRegistrada): MovimentacaoRegistradaDto {
    return { ...MovimentacaoEstoqueDto.deMovimentacao(movimentacao), saldo };
  }
}

export class MovimentacoesPaginadasDto {
  @ApiProperty({ type: [MovimentacaoEstoqueDto] })
  itens!: MovimentacaoEstoqueDto[];

  @ApiProperty({ example: 1 })
  pagina!: number;

  @ApiProperty({ example: 20 })
  limite!: number;

  @ApiProperty({ example: 3 })
  total!: number;

  @ApiProperty({ example: 1 })
  totalPaginas!: number;
}
