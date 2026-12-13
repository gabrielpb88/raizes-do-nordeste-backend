import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';
import type { PerfilFuncionario } from '../../shared/domain/perfil';
import { PERFIS_FUNCIONARIO } from '../../shared/domain/perfil';
import { ConsultaPaginadaDto } from '../../shared/interfaces/paginacao/consulta-paginada.dto';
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
  @IsOptional()
  @Type(() => Number)
  @Max(2147483647, { message: 'unidadeId deve ser um número inteiro positivo' })
  @Min(1, { message: 'unidadeId deve ser um número inteiro positivo' })
  @IsInt({ message: 'unidadeId deve ser um número inteiro positivo' })
  unidadeId?: number;

  @ApiPropertyOptional({ type: Boolean })
  @IsOptional()
  @ToBoolean()
  @IsBoolean({ message: 'ativo deve ser true ou false' })
  ativo?: boolean;
}
