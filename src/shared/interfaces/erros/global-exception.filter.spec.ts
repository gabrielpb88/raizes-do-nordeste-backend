import { ArgumentsHost, Logger, NotFoundException } from '@nestjs/common';
import { ErroDominio } from '../../domain/erro-dominio';
import { RequestContext } from '../../infra/contexto/request-context';
import { GlobalExceptionFilter } from './global-exception.filter';

class EstoqueInsuficiente extends ErroDominio {
  constructor() {
    super(
      'ESTOQUE_INSUFICIENTE',
      'Estoque insuficiente para o produto.',
      'CONFLITO',
    );
  }
}

function executarFiltro(excecao: unknown, requestId?: string) {
  const contexto = new RequestContext();
  const filtro = new GlobalExceptionFilter(contexto);
  const resposta = {
    status: jest.fn<unknown, [number]>(),
    json: jest.fn<void, [Record<string, unknown>]>(),
    setHeader: jest.fn<void, [string, string]>(),
  };
  resposta.status.mockReturnValue(resposta);

  const host = {
    switchToHttp: () => ({
      getRequest: () => ({
        method: 'POST',
        path: '/pedidos',
        url: '/pedidos?x=1',
        originalUrl: '/pedidos?x=1',
        header: () => undefined,
      }),
      getResponse: () => resposta,
    }),
  } as unknown as ArgumentsHost;

  if (requestId) {
    contexto.run({ requestId }, () => filtro.catch(excecao, host));
  } else {
    filtro.catch(excecao, host);
  }

  return {
    status: resposta.status.mock.calls[0][0],
    corpo: resposta.json.mock.calls[0][0],
  };
}

describe('GlobalExceptionFilter', () => {
  beforeAll(() => {
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  it('converte erro de domínio usando o código e o tipo dele', () => {
    const { status, corpo } = executarFiltro(
      new EstoqueInsuficiente(),
      '5f0c2a52-3a8e-4b7e-9d0f-6a1d2b3c4d5e',
    );

    expect(status).toBe(409);
    expect(corpo).toEqual({
      error: 'ESTOQUE_INSUFICIENTE',
      message: 'Estoque insuficiente para o produto.',
      details: [],
      timestamp: expect.any(String) as string,
      path: '/pedidos?x=1',
      requestId: '5f0c2a52-3a8e-4b7e-9d0f-6a1d2b3c4d5e',
    });
  });

  it('mantém a mensagem personalizada de uma HttpException', () => {
    const { corpo } = executarFiltro(
      new NotFoundException('Unidade 7 não encontrada.'),
    );

    expect(corpo).toMatchObject({
      error: 'NOT_FOUND',
      message: 'Unidade 7 não encontrada.',
    });
  });

  it('converte JSON malformado em 400', () => {
    const erro = Object.assign(new SyntaxError('Unexpected token'), {
      type: 'entity.parse.failed',
    });

    const { status, corpo } = executarFiltro(erro);

    expect(status).toBe(400);
    expect(corpo).toMatchObject({
      error: 'BAD_REQUEST',
      message: 'Request body is not valid JSON.',
    });
  });

  it('esconde os detalhes de erros inesperados', () => {
    const { status, corpo } = executarFiltro(
      new Error('database password: secret'),
    );

    expect(status).toBe(500);
    expect(corpo).toMatchObject({
      error: 'INTERNAL_ERROR',
      message: 'Internal server error.',
      details: [],
    });
    expect(JSON.stringify(corpo)).not.toContain('secret');
  });
});
