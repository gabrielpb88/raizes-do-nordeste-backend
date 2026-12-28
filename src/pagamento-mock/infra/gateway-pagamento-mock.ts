import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  Cobranca,
  Estorno,
  GatewayPagamento,
  RespostaEstorno,
  RespostaGateway,
} from '../../pagamentos/domain/gateway-pagamento';

export const CICLO_DE_RESULTADOS = ['APROVADO', 'RECUSADO', 'SEM_RESPOSTA'] as const;

type ResultadoSimulado = (typeof CICLO_DE_RESULTADOS)[number];

@Injectable()
export class GatewayPagamentoMock extends GatewayPagamento {
  private readonly transacoes = new Map<string, RespostaGateway>();

  private readonly estornos = new Map<string, RespostaEstorno>();

  private cobrancasProcessadas = 0;

  consultar(chaveIdempotencia: string): Promise<RespostaGateway | null> {
    return Promise.resolve(this.transacoes.get(chaveIdempotencia) ?? null);
  }

  cobrar(cobranca: Cobranca): Promise<RespostaGateway> {
    const existente = this.transacoes.get(cobranca.chaveIdempotencia);

    if (existente) {
      return Promise.resolve(existente);
    }

    const resultado = this.proximoResultado();
    const resposta = this.processar(resultado === 'RECUSADO' ? 'RECUSADO' : 'APROVADO');
    this.transacoes.set(cobranca.chaveIdempotencia, resposta);

    return resultado === 'SEM_RESPOSTA' ? new Promise<RespostaGateway>(() => {}) : Promise.resolve(resposta);
  }

  estornar(estorno: Estorno): Promise<RespostaEstorno> {
    const existente = this.estornos.get(estorno.chaveIdempotencia);

    if (existente) {
      return Promise.resolve(existente);
    }

    const idEstorno = `mock_estorno_${randomUUID()}`;
    const idTransacao =
      estorno.idTransacaoExterna ??
      this.transacoes.get(estorno.chaveIdempotencia)?.idTransacaoExterna ??
      'desconhecida';
    const resposta: RespostaEstorno = {
      idEstorno,
      payload: {
        gateway: 'MOCK',
        idTransacao,
        idEstorno,
        status: 'ESTORNADO',
        codigo: '00',
        mensagem: 'Estorno realizado.',
        processadoEm: new Date().toISOString(),
      },
    };
    this.estornos.set(estorno.chaveIdempotencia, resposta);

    return Promise.resolve(resposta);
  }

  private proximoResultado(): ResultadoSimulado {
    const resultado = CICLO_DE_RESULTADOS[this.cobrancasProcessadas % CICLO_DE_RESULTADOS.length];
    this.cobrancasProcessadas++;

    return resultado;
  }

  private processar(status: RespostaGateway['status']): RespostaGateway {
    const idTransacaoExterna = `mock_${randomUUID()}`;

    return {
      status,
      idTransacaoExterna,
      payload: {
        gateway: 'MOCK',
        idTransacao: idTransacaoExterna,
        status,
        codigo: status === 'APROVADO' ? '00' : '51',
        mensagem: status === 'APROVADO' ? 'Transação aprovada.' : 'Transação não autorizada.',
        processadoEm: new Date().toISOString(),
      },
    };
  }
}
