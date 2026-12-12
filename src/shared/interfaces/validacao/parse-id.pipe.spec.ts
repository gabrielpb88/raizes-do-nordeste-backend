import { ArgumentMetadata, UnprocessableEntityException } from '@nestjs/common';
import { ParseIdPipe } from './parse-id.pipe';

const metadados: ArgumentMetadata = { type: 'param', data: 'id' };

describe('ParseIdPipe', () => {
  const pipe = new ParseIdPipe();

  it.each([
    ['1', 1],
    ['21', 21],
    ['2147483647', 2147483647],
  ])('converte %s em número', (valor, esperado) => {
    expect(pipe.transform(valor, metadados)).toBe(esperado);
  });

  it.each(['0', '-1', 'abc', '1.5', '1e3', ' 1', '', '2147483648'])(
    'recusa "%s" com 422 VALIDATION_ERROR',
    (valor) => {
      let erro: unknown;
      try {
        pipe.transform(valor, metadados);
      } catch (e) {
        erro = e;
      }

      expect(erro).toBeInstanceOf(UnprocessableEntityException);
      expect((erro as UnprocessableEntityException).getResponse()).toEqual({
        error: 'VALIDATION_ERROR',
        message: 'Invalid request data.',
        details: [
          { field: 'id', issue: 'id deve ser um número inteiro positivo' },
        ],
      });
    },
  );
});
