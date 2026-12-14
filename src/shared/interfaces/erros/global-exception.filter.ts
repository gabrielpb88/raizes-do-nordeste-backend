import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ErroDominio, TipoErroDominio } from '../../domain/erro-dominio';
import { RequestContext } from '../../infra/contexto/request-context';
import { REQUEST_ID_HEADER, resolveRequestId } from '../request-id.middleware';
import { DetalheErroDto, RespostaErroDto } from './resposta-erro.dto';

const CODIGO_POR_STATUS: Record<number, string> = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  405: 'METHOD_NOT_ALLOWED',
  409: 'CONFLICT',
  413: 'PAYLOAD_TOO_LARGE',
  415: 'UNSUPPORTED_MEDIA_TYPE',
  422: 'VALIDATION_ERROR',
  429: 'TOO_MANY_REQUESTS',
};

const MENSAGEM_POR_STATUS: Record<number, string> = {
  400: 'Bad request.',
  401: 'Authentication required.',
  403: 'Access denied for this role.',
  404: 'Resource not found.',
  405: 'Method not allowed.',
  409: 'Conflict with the current state of the resource.',
  413: 'Request body too large.',
  415: 'Unsupported media type.',
  422: 'Invalid request data.',
  429: 'Too many requests. Try again shortly.',
  500: 'Internal server error.',
};

const STATUS_POR_TIPO_DOMINIO: Record<TipoErroDominio, number> = {
  NAO_ENCONTRADO: HttpStatus.NOT_FOUND,
  CONFLITO: HttpStatus.CONFLICT,
  INVALIDO: HttpStatus.UNPROCESSABLE_ENTITY,
  NAO_AUTENTICADO: HttpStatus.UNAUTHORIZED,
  PROIBIDO: HttpStatus.FORBIDDEN,
};

interface ErroConvertido {
  status: number;
  error: string;
  message: string;
  details: DetalheErroDto[];
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  constructor(private readonly contexto: RequestContext) {}

  catch(excecao: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const requisicao = http.getRequest<Request>();
    const resposta = http.getResponse<Response>();

    const { status, ...erro } = this.converter(excecao, requisicao);

    if (status >= 500) {
      this.logger.error(
        `Erro não tratado em ${requisicao.method} ${requisicao.originalUrl}`,
        excecao instanceof Error ? excecao.stack : String(excecao),
      );
    }

    const corpo: RespostaErroDto = {
      ...erro,
      timestamp: new Date().toISOString(),
      path: requisicao.originalUrl ?? requisicao.url,
      requestId: this.requestIdDaResposta(requisicao, resposta),
    };

    resposta.status(status).json(corpo);
  }

  private requestIdDaResposta(requisicao: Request, resposta: Response): string {
    const requestId = this.contexto.requestId ?? resolveRequestId(requisicao);

    resposta.setHeader(REQUEST_ID_HEADER, requestId);

    return requestId;
  }

  private converter(excecao: unknown, requisicao: Request): ErroConvertido {
    if (excecao instanceof ErroDominio) {
      return {
        status: STATUS_POR_TIPO_DOMINIO[excecao.tipo],
        error: excecao.codigo,
        message: excecao.message,
        details: [],
      };
    }

    if (this.ehJsonMalformado(excecao)) {
      return {
        status: HttpStatus.BAD_REQUEST,
        error: 'BAD_REQUEST',
        message: 'Request body is not valid JSON.',
        details: [],
      };
    }

    if (excecao instanceof HttpException) {
      return this.converterHttp(excecao, requisicao);
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      error: 'INTERNAL_ERROR',
      message: MENSAGEM_POR_STATUS[500],
      details: [],
    };
  }

  private converterHttp(
    excecao: HttpException,
    requisicao: Request,
  ): ErroConvertido {
    const status = excecao.getStatus();
    const corpo = excecao.getResponse();
    const padrao = {
      status,
      error:
        CODIGO_POR_STATUS[status] ??
        (status >= 500 ? 'INTERNAL_ERROR' : `HTTP_${status}`),
      message:
        MENSAGEM_POR_STATUS[status] ??
        MENSAGEM_POR_STATUS[status >= 500 ? 500 : 400],
      details: [] as DetalheErroDto[],
    };

    if (status === 404 && excecao.message.startsWith('Cannot ')) {
      return {
        ...padrao,
        message: `Route ${requisicao.method} ${requisicao.path} not found.`,
      };
    }

    if (typeof corpo !== 'object' || corpo === null) {
      return typeof corpo === 'string' && corpo !== excecao.name
        ? { ...padrao, message: corpo }
        : padrao;
    }

    const { error, message, details } = corpo as Record<string, unknown>;

    return {
      ...padrao,
      error:
        typeof error === 'string' && /^[A-Z][A-Z0-9_]+$/.test(error)
          ? error
          : padrao.error,
      message: this.mensagemPersonalizada(message, excecao) ?? padrao.message,
      details: Array.isArray(details) ? (details as DetalheErroDto[]) : [],
    };
  }

  private mensagemPersonalizada(
    mensagem: unknown,
    excecao: HttpException,
  ): string | undefined {
    const texto = Array.isArray(mensagem) ? mensagem.join('; ') : mensagem;

    if (typeof texto !== 'string' || texto === '') {
      return undefined;
    }

    const ehPadraoDoNest =
      texto === excecao.name ||
      texto.replace(/\s/g, '').toLowerCase() ===
        excecao.name.replace(/Exception$/, '').toLowerCase();

    return ehPadraoDoNest ? undefined : texto;
  }

  private ehJsonMalformado(excecao: unknown): boolean {
    const original = excecao instanceof HttpException ? excecao.cause : excecao;

    return (
      original instanceof SyntaxError &&
      (original as SyntaxError & { type?: string }).type ===
        'entity.parse.failed'
    );
  }
}
