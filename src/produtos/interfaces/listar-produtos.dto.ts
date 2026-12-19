import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';
import { ConsultaPaginadaDto } from '../../shared/interfaces/paginacao/consulta-paginada.dto';
import { IdOpcional } from '../../shared/interfaces/validacao/id.decorator';
import { ToBoolean } from '../../shared/interfaces/validacao/transforms';

export class ListarProdutosDto extends ConsultaPaginadaDto {
  @ApiPropertyOptional({ example: 1 })
  @IdOpcional('categoriaId')
  categoriaId?: number;

  @ApiPropertyOptional({
    type: Boolean,
    description: 'Ativo na rede (controlado pelo ADMIN)',
  })
  @IsOptional()
  @ToBoolean()
  @IsBoolean({ message: 'ativo deve ser true ou false' })
  ativo?: boolean;
}
