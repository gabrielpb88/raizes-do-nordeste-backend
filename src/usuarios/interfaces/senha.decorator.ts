import { applyDecorators } from '@nestjs/common';
import { IsNotEmpty, IsString, Length } from 'class-validator';

export const TAMANHO_MINIMO_SENHA = 6;
export const TAMANHO_MAXIMO_SENHA = 32;

export function SenhaValida(campo: string) {
  return applyDecorators(
    IsNotEmpty({ message: `${campo} é obrigatória` }),
    IsString({ message: `${campo} deve ser um texto` }),
    Length(TAMANHO_MINIMO_SENHA, TAMANHO_MAXIMO_SENHA, {
      message: `${campo} deve ter entre ${TAMANHO_MINIMO_SENHA} e ${TAMANHO_MAXIMO_SENHA} caracteres`,
    }),
  );
}
