import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, IsNotEmpty, Max, Min } from 'class-validator';
import { IdObrigatorio } from '../../shared/interfaces/validacao/id.decorator';
import type { DadosMovimentacaoManual } from '../app/registrar-movimentacao-estoque.use-case';
import type { TipoMovimentacaoManual } from '../domain/movimentacao-estoque';
import { EnumTipoMovimentacao, TIPOS_MOVIMENTACAO_MANUAL } from '../domain/movimentacao-estoque';

export const QUANTIDADE_MAXIMA = 100000;

export class RegistrarMovimentacaoDto {
  @ApiProperty({ example: 1 })
  @IdObrigatorio('unidadeId')
  unidadeId!: number;

  @ApiProperty({ example: 1 })
  @IdObrigatorio('produtoId')
  produtoId!: number;

  @ApiProperty({
    enum: TIPOS_MOVIMENTACAO_MANUAL,
    example: EnumTipoMovimentacao.ENTRADA,
    description:
      'ENTRADA soma ao saldo; SAIDA subtrai (perda, consumo). ESTORNO é registrado só pelo sistema, quando um pedido é cancelado.',
  })
  @IsIn(TIPOS_MOVIMENTACAO_MANUAL, {
    message: 'tipo deve ser ENTRADA ou SAIDA',
  })
  tipo!: TipoMovimentacaoManual;

  @ApiProperty({ example: 20, minimum: 1, maximum: QUANTIDADE_MAXIMA })
  @Max(QUANTIDADE_MAXIMA, {
    message: `quantidade deve ser no máximo ${QUANTIDADE_MAXIMA}`,
  })
  @Min(1, { message: 'quantidade deve ser maior que zero' })
  @IsInt({ message: 'quantidade deve ser um número inteiro' })
  @IsNotEmpty({ message: 'quantidade é obrigatória' })
  quantidade!: number;

  paraDadosMovimentacao(): DadosMovimentacaoManual {
    return {
      unidadeId: this.unidadeId,
      produtoId: this.produtoId,
      tipo: this.tipo,
      quantidade: this.quantidade,
    };
  }
}
