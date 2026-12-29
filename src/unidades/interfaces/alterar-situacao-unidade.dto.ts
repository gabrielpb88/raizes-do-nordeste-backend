import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { EnumSituacaoUnidade, SITUACOES_UNIDADE } from '../domain/unidade';

export class AlterarSituacaoUnidadeDto {
  @ApiProperty({ enum: SITUACOES_UNIDADE, example: EnumSituacaoUnidade.ABERTA })
  @IsIn(SITUACOES_UNIDADE, { message: 'situacao deve ser ABERTA ou FECHADA' })
  situacao!: EnumSituacaoUnidade;
}
