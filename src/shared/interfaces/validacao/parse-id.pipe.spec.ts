import { ArgumentMetadata, UnprocessableEntityException } from '@nestjs/common';
import { ParseIdPipe } from './parse-id.pipe';

const metadados: ArgumentMetadata = { type: 'param', data: 'id' };

const idsValidos = [
  { valor: '1', esperado: 1 },
  { valor: '21', esperado: 21 },
  { valor: '2147483647', esperado: 2147483647 },
];

const idsInvalidos = ['0', '-1', 'abc', '1.5', '1e3', ' 1', '', '2147483648'];

describe('ParseIdPipe', () => {
  const pipe = new ParseIdPipe();

  for (const { valor, esperado } of idsValidos) {
    it(`converte ${valor} em número`, () => {
      expect(pipe.transform(valor, metadados)).toBe(esperado);
    });
  }

  for (const valor of idsInvalidos) {
    it(`recusa "${valor}" com 422 VALIDATION_ERROR`, () => {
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
    });
  }
});
