import {
  ArgumentsHost,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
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

function executarFiltro(
  excecao: unknown,
  requestId?: string,
  cabecalhoRecebido?: string,
) {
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
        header: (nome: string) =>
          nome === 'X-Request-Id' ? cabecalhoRecebido : undefined,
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
    cabecalho: resposta.setHeader.mock.calls[0],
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

  it('troca a mensagem padrão do NestJS pela mensagem padronizada', () => {
    const { status, corpo } = executarFiltro(new ForbiddenException());

    expect(status).toBe(403);
    expect(corpo).toMatchObject({
      error: 'FORBIDDEN',
      message: 'Access denied for this role.',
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

  it('respeita o código e os detalhes informados no corpo da exceção', () => {
    const { status, corpo } = executarFiltro(
      new ConflictException({
        error: 'UNIDADE_FECHADA',
        message: 'A unidade está fechada.',
        details: [{ field: 'unidadeId', issue: 'unidade fechada' }],
      }),
    );

    expect(status).toBe(409);
    expect(corpo).toMatchObject({
      error: 'UNIDADE_FECHADA',
      message: 'A unidade está fechada.',
      details: [{ field: 'unidadeId', issue: 'unidade fechada' }],
    });
  });

  it('descreve a rota inexistente no 404 do roteador', () => {
    const { corpo } = executarFiltro(
      new NotFoundException('Cannot POST /pedidos'),
    );

    expect(corpo).toMatchObject({
      error: 'NOT_FOUND',
      message: 'Route POST /pedidos not found.',
    });
  });

  it('usa um código genérico para status sem mapeamento', () => {
    const { status, corpo } = executarFiltro(new HttpException('Teapot', 418));

    expect(status).toBe(418);
    expect(corpo).toMatchObject({ error: 'HTTP_418', message: 'Teapot' });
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

  it('converte JSON malformado embrulhado pelo NestJS em 400', () => {
    const original = Object.assign(new SyntaxError('Unexpected end of JSON'), {
      type: 'entity.parse.failed',
    });

    const { corpo } = executarFiltro(
      new BadRequestException(original.message, { cause: original }),
    );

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

  it('repete no cabeçalho o requestId da requisição', () => {
    const requestId = '5f0c2a52-3a8e-4b7e-9d0f-6a1d2b3c4d5e';
    const { corpo, cabecalho } = executarFiltro(
      new ForbiddenException(),
      requestId,
    );

    expect(corpo.requestId).toBe(requestId);
    expect(cabecalho).toEqual(['X-Request-Id', requestId]);
  });

  it('gera um requestId quando o erro ocorre antes do middleware', () => {
    const { corpo, cabecalho } = executarFiltro(new BadRequestException());

    expect(corpo.requestId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/,
    );
    expect(cabecalho).toEqual(['X-Request-Id', corpo.requestId]);
  });

  it('reaproveita o X-Request-Id recebido quando o erro ocorre antes do middleware', () => {
    const recebido = '0b6f3c1e-8d2a-4f7b-9c3e-1a2b3c4d5e6f';
    const { corpo } = executarFiltro(
      new BadRequestException(),
      undefined,
      recebido,
    );

    expect(corpo.requestId).toBe(recebido);
  });
});
