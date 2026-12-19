import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ConsultaPaginadaDto } from '../../shared/interfaces/paginacao/consulta-paginada.dto';
import { IdObrigatorio, IdOpcional } from '../../shared/interfaces/validacao/id.decorator';

export class ConsultarEstoqueDto extends ConsultaPaginadaDto {
  @ApiProperty({ example: 1 })
  @Type(() => Number)
  @IdObrigatorio('unidadeId')
  unidadeId!: number;

  @ApiPropertyOptional({ example: 1 })
  @IdOpcional('produtoId')
  produtoId?: number;
}
