import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { listarValores } from '../../shared/interfaces/validacao/listar-valores';
import { EnumSituacaoUnidade } from '../domain/unidade';

export class AlterarSituacaoUnidadeDto {
  @ApiProperty({ enum: EnumSituacaoUnidade, example: EnumSituacaoUnidade.ABERTA })
  @IsEnum(EnumSituacaoUnidade, { message: `situacao deve ser ${listarValores(EnumSituacaoUnidade)}` })
  situacao!: EnumSituacaoUnidade;
}
