import { randomUUID } from 'node:crypto';
import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';
import { RequestContext } from '../infra/contexto/request-context';

export const REQUEST_ID_HEADER = 'X-Request-Id';

const FORMATO_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function resolveRequestId(requisicao: Request): string {
  const recebido = requisicao.header(REQUEST_ID_HEADER);

  return recebido && FORMATO_UUID.test(recebido) ? recebido : randomUUID();
}

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  constructor(private readonly contexto: RequestContext) {}

  use(requisicao: Request, resposta: Response, proximo: NextFunction): void {
    const requestId = resolveRequestId(requisicao);

    resposta.setHeader(REQUEST_ID_HEADER, requestId);
    this.contexto.run({ requestId }, () => proximo());
  }
}
