import { ApiPropertyOptional } from '@nestjs/swagger';
import { ConsultaPaginadaDto } from '../../shared/interfaces/paginacao/consulta-paginada.dto';
import { IdOpcional } from '../../shared/interfaces/validacao/id.decorator';

export class ConsultarCardapioDto extends ConsultaPaginadaDto {
  @ApiPropertyOptional({ example: 1 })
  @IdOpcional('categoriaId')
  categoriaId?: number;
}
