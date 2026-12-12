import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import { Paginacao } from '../../app/paginacao';

export const LIMITE_PADRAO = 20;
export const LIMITE_MAXIMO = 100;

export class ConsultaPaginadaDto {
  @ApiPropertyOptional({
    minimum: 1,
    default: 1,
    description: 'Página desejada',
  })
  @Type(() => Number)
  @Min(1, { message: 'page deve ser maior ou igual a 1' })
  @IsInt({ message: 'page deve ser um número inteiro' })
  page: number = 1;

  @ApiPropertyOptional({
    minimum: 1,
    maximum: LIMITE_MAXIMO,
    default: LIMITE_PADRAO,
    description: 'Quantidade de itens por página',
  })
  @Type(() => Number)
  @Max(LIMITE_MAXIMO, { message: `limit deve ser no máximo ${LIMITE_MAXIMO}` })
  @Min(1, { message: 'limit deve ser maior ou igual a 1' })
  @IsInt({ message: 'limit deve ser um número inteiro' })
  limit: number = LIMITE_PADRAO;

  paraPaginacao(): Paginacao {
    return { pagina: this.page, limite: this.limit };
  }
}
