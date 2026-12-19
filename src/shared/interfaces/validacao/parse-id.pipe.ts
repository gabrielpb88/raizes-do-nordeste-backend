import { ArgumentMetadata, Injectable, PipeTransform, UnprocessableEntityException } from '@nestjs/common';

export const LIMITE_MAXIMO_BANCO = 2147483647;

@Injectable()
export class ParseIdPipe implements PipeTransform<string, number> {
  transform(valor: string, metadados: ArgumentMetadata): number {
    const id = Number(valor);

    if (!/^\d+$/.test(valor) || id < 1 || id > LIMITE_MAXIMO_BANCO) {
      const campo = metadados.data ?? 'id';

      throw new UnprocessableEntityException({
        error: 'VALIDATION_ERROR',
        message: 'Invalid request data.',
        details: [
          {
            field: campo,
            issue: `${campo} deve ser um número inteiro positivo`,
          },
        ],
      });
    }

    return id;
  }
}
