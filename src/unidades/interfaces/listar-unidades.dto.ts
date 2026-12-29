import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { ConsultaPaginadaDto } from '../../shared/interfaces/paginacao/consulta-paginada.dto';
import { Trim } from '../../shared/interfaces/validacao/transforms';
import type { EnumSituacaoUnidade } from '../domain/unidade';
import { SITUACOES_UNIDADE } from '../domain/unidade';

export class ListarUnidadesDto extends ConsultaPaginadaDto {
  @ApiPropertyOptional({ enum: SITUACOES_UNIDADE })
  @IsOptional()
  @IsIn(SITUACOES_UNIDADE, { message: 'situacao deve ser ABERTA ou FECHADA' })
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
