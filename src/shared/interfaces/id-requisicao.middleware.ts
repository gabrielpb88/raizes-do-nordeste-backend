import { randomUUID } from 'node:crypto';
import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { ContextoRequisicao } from '../infra/contexto/contexto-requisicao';

export const CABECALHO_ID_REQUISICAO = 'X-Request-Id';

const FORMATO_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class IdRequisicaoMiddleware implements NestMiddleware {
  constructor(private readonly contexto: ContextoRequisicao) {}

  use(requisicao: Request, resposta: Response, proximo: NextFunction): void {
    const recebido = requisicao.header(CABECALHO_ID_REQUISICAO);
    const requestId =
      recebido && FORMATO_UUID.test(recebido) ? recebido : randomUUID();

    resposta.setHeader(CABECALHO_ID_REQUISICAO, requestId);
    this.contexto.executar({ requestId }, () => proximo());
  }
}
