import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import type { EnumTipoMovimentacao } from '../domain/movimentacao-estoque';
import { TIPOS_MOVIMENTACAO } from '../domain/movimentacao-estoque';
import { ConsultarEstoqueDto } from './consultar-estoque.dto';

export class ListarMovimentacoesDto extends ConsultarEstoqueDto {
  @ApiPropertyOptional({ enum: TIPOS_MOVIMENTACAO })
  @IsOptional()
  @IsIn(TIPOS_MOVIMENTACAO, {
    message: 'tipo deve ser ENTRADA, SAIDA ou ESTORNO',
  })
  tipo?: EnumTipoMovimentacao;
}
