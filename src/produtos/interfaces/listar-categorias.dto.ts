import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { ConsultaPaginadaDto } from '../../shared/interfaces/paginacao/consulta-paginada.dto';
import { ToBoolean } from '../../shared/interfaces/validacao/transforms';

export class ListarCategoriasDto extends ConsultaPaginadaDto {
  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @ToBoolean()
  @IsBoolean({ message: 'ativo deve ser true ou false' })
  ativo?: boolean;
}
