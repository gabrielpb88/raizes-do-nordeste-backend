import { applyDecorators } from '@nestjs/common';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, ValidateBy } from 'class-validator';
import { cpfValido, normalizarCpf } from '../domain/cpf';

export function CpfValido(campo: string) {
  return applyDecorators(
    Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? normalizarCpf(value) : value)),
    IsNotEmpty({ message: `${campo} é obrigatório` }),
    IsString({ message: `${campo} deve ser um texto` }),
    ValidateBy(
      { name: 'cpfValido', validator: { validate: (valor: unknown) => typeof valor === 'string' && cpfValido(valor) } },
      { message: `${campo} deve ser um CPF válido, com 11 dígitos` },
    ),
  );
}
