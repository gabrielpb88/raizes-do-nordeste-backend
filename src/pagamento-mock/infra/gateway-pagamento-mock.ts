import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  Cobranca,
  Estorno,
  GatewayPagamento,
  RespostaEstorno,
  RespostaGateway,
} from '../../pagamentos/domain/gateway-pagamento';
import { EnumStatusPagamento } from '../../pagamentos/domain/pagamento';

const EnumResultadoSimulado = {
  APROVADO: 'APROVADO',
  RECUSADO: 'RECUSADO',
  SEM_RESPOSTA: 'SEM_RESPOSTA',
} as const;

type EnumResultadoSimulado = (typeof EnumResultadoSimulado)[keyof typeof EnumResultadoSimulado];

export const CICLO_DE_RESULTADOS = [
  EnumResultadoSimulado.APROVADO,
  EnumResultadoSimulado.RECUSADO,
  EnumResultadoSimulado.SEM_RESPOSTA,
] as const;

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
    const resposta = this.processar(
      resultado === EnumResultadoSimulado.RECUSADO ? EnumStatusPagamento.RECUSADO : EnumStatusPagamento.APROVADO,
    );
    this.transacoes.set(cobranca.chaveIdempotencia, resposta);

    return resultado === EnumResultadoSimulado.SEM_RESPOSTA
      ? new Promise<RespostaGateway>(() => {})
      : Promise.resolve(resposta);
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
        status: EnumStatusPagamento.ESTORNADO,
        codigo: '00',
        mensagem: 'Estorno realizado.',
        processadoEm: new Date().toISOString(),
      },
    };
    this.estornos.set(estorno.chaveIdempotencia, resposta);

    return Promise.resolve(resposta);
  }

  private proximoResultado(): EnumResultadoSimulado {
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
        codigo: status === EnumStatusPagamento.APROVADO ? '00' : '51',
        mensagem: status === EnumStatusPagamento.APROVADO ? 'Transação aprovada.' : 'Transação não autorizada.',
        processadoEm: new Date().toISOString(),
      },
    };
  }
}
