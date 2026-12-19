import { applyDecorators } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, Max, Min } from 'class-validator';
import { LIMITE_MAXIMO_BANCO } from './parse-id.pipe';

function regrasDeId(campo: string) {
  const message = `${campo} deve ser um número inteiro positivo`;

  return [IsInt({ message }), Min(1, { message }), Max(LIMITE_MAXIMO_BANCO, { message })];
}

export function IdObrigatorio(campo: string) {
  return applyDecorators(IsNotEmpty({ message: `${campo} é obrigatório` }), ...regrasDeId(campo));
}

export function IdOpcional(campo: string) {
  return applyDecorators(
    IsOptional(),
    Type(() => Number),
    ...regrasDeId(campo),
  );
}
