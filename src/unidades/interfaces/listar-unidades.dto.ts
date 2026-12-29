import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { ConsultaPaginadaDto } from '../../shared/interfaces/paginacao/consulta-paginada.dto';
import { listarValores } from '../../shared/interfaces/validacao/listar-valores';
import { Trim } from '../../shared/interfaces/validacao/transforms';
import { EnumSituacaoUnidade } from '../domain/unidade';

export class ListarUnidadesDto extends ConsultaPaginadaDto {
  @ApiPropertyOptional({ enum: EnumSituacaoUnidade })
  @IsOptional()
  @IsEnum(EnumSituacaoUnidade, { message: `situacao deve ser ${listarValores(EnumSituacaoUnidade)}` })
  situacao?: EnumSituacaoUnidade;

  @ApiPropertyOptional({
    example: 'Recife',
    description: 'Sem diferenciar maiúsculas e minúsculas',
  })
  @IsOptional()
  @Trim()
  @MaxLength(100, { message: 'cidade deve ter no máximo 100 caracteres' })
  @IsString({ message: 'cidade deve ser um texto' })
  cidade?: string;
}
