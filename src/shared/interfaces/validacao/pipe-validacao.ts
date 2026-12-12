import { UnprocessableEntityException, ValidationPipe } from '@nestjs/common';
import { ValidationError } from 'class-validator';
import { DetalheErroDto } from '../erros/resposta-erro.dto';

export function achatarErrosValidacao(
  erros: ValidationError[],
  prefixo = '',
): DetalheErroDto[] {
  return erros.flatMap((erro) => {
    const campo = prefixo ? `${prefixo}.${erro.property}` : erro.property;
    const proprios = Object.values(erro.constraints ?? {}).map((issue) => ({
      field: campo,
      issue,
    }));

    return [...proprios, ...achatarErrosValidacao(erro.children ?? [], campo)];
  });
}

export function criarPipeValidacao(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    transform: true,
    stopAtFirstError: true,
    exceptionFactory: (erros) =>
      new UnprocessableEntityException({
        error: 'VALIDATION_ERROR',
        message: 'Invalid request data.',
        details: achatarErrosValidacao(erros),
      }),
  });
}
