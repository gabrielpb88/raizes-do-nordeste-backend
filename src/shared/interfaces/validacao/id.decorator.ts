import { applyDecorators } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, Max, Min } from 'class-validator';
import { MAIOR_ID } from './parse-id.pipe';

function regrasDeId(campo: string) {
  const message = `${campo} deve ser um número inteiro positivo`;

  return [IsInt({ message }), Min(1, { message }), Max(MAIOR_ID, { message })];
}

export function IdObrigatorio(campo: string) {
  return applyDecorators(
    IsNotEmpty({ message: `${campo} é obrigatório` }),
    ...regrasDeId(campo),
  );
}

export function IdOpcional(campo: string) {
  return applyDecorators(
    IsOptional(),
    Type(() => Number),
    ...regrasDeId(campo),
  );
}
