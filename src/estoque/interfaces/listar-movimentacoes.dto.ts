import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { listarValores } from '../../shared/interfaces/validacao/listar-valores';
import { EnumTipoMovimentacao } from '../domain/movimentacao-estoque';
import { ConsultarEstoqueDto } from './consultar-estoque.dto';

export class ListarMovimentacoesDto extends ConsultarEstoqueDto {
  @ApiPropertyOptional({ enum: EnumTipoMovimentacao })
  @IsOptional()
  @IsEnum(EnumTipoMovimentacao, {
    message: `tipo deve ser ${listarValores(EnumTipoMovimentacao)}`,
  })
  tipo?: EnumTipoMovimentacao;
}
