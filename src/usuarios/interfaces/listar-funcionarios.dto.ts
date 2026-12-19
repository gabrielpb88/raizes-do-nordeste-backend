import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsOptional } from 'class-validator';
import type { PerfilFuncionario } from '../../shared/domain/perfil';
import { PERFIS_FUNCIONARIO } from '../../shared/domain/perfil';
import { ConsultaPaginadaDto } from '../../shared/interfaces/paginacao/consulta-paginada.dto';
import { IdOpcional } from '../../shared/interfaces/validacao/id.decorator';
import { ToBoolean } from '../../shared/interfaces/validacao/transforms';

export class ListarFuncionariosDto extends ConsultaPaginadaDto {
  @ApiPropertyOptional({ enum: PERFIS_FUNCIONARIO })
  @IsOptional()
  @IsIn(PERFIS_FUNCIONARIO, {
    message: 'perfil deve ser ATENDENTE, COZINHA ou GERENTE',
  })
  perfil?: PerfilFuncionario;

  @ApiPropertyOptional({
    example: 1,
    description: 'Para GERENTE, só a própria unidade',
  })
  @IdOpcional('unidadeId')
  unidadeId?: number;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @ToBoolean()
  @IsBoolean({ message: 'ativo deve ser true ou false' })
  ativo?: boolean;
}
