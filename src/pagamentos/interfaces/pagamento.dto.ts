import { ApiProperty } from '@nestjs/swagger';
import { EnumStatusPedido, STATUS_PEDIDO } from '../../pedidos/domain/pedido';
import { centavosParaReais } from '../../shared/domain/dinheiro';
import type { PagamentoSolicitado } from '../app/solicitar-pagamento.use-case';
import {
  EnumFormaPagamento,
  EnumStatusPagamento,
  FORMAS_PAGAMENTO,
  Pagamento,
  STATUS_PAGAMENTO,
} from '../domain/pagamento';

function descreverResultado(pagamento: Pagamento): string {
  if (pagamento.status === EnumStatusPagamento.APROVADO) {
    return 'Pagamento aprovado.';
  }

  if (pagamento.status === EnumStatusPagamento.PENDENTE) {
    return 'O serviço de pagamento não respondeu. Solicite novamente: a mesma transação será consultada, sem cobrar duas vezes.';
  }

  return 'Pagamento recusado. O pedido continua aguardando pagamento: solicite uma nova tentativa.';
}

export class PagamentoDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 1 })
  pedidoId!: number;

  @ApiProperty({
    enum: STATUS_PEDIDO,
    example: EnumStatusPedido.PAGAMENTO_APROVADO,
    description: 'Status do pedido após a tentativa',
  })
  statusPedido!: EnumStatusPedido;

  @ApiProperty({ example: 1, minimum: 1 })
  tentativa!: number;

  @ApiProperty({ enum: FORMAS_PAGAMENTO, example: EnumFormaPagamento.PIX })
  formaPagamento!: EnumFormaPagamento;

  @ApiProperty({ example: 29.8, description: 'Valor cobrado, em reais' })
  valor!: number;

  @ApiProperty({ enum: STATUS_PAGAMENTO, example: EnumStatusPagamento.APROVADO })
  status!: EnumStatusPagamento;

  @ApiProperty({ example: 'Pagamento aprovado.' })
  mensagem!: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: { type: 'string' },
    nullable: true,
    description: 'Payload devolvido pelo gateway; null quando ele não respondeu',
    example: {
      gateway: 'MOCK',
      idTransacao: 'mock_5f0c2a52-3a8e-4b7e-9d0f-6a1d2b3c4d5e',
      status: EnumStatusPagamento.APROVADO,
      codigo: '00',
      mensagem: 'Transação aprovada.',
      processadoEm: '2026-12-19T12:00:00.000Z',
    },
  })
  respostaGateway!: Record<string, string> | null;

  @ApiProperty({ example: '2026-12-19T12:00:00.000Z' })
  criadoEm!: string;

  static dePagamentoSolicitado({ pagamento, statusPedido }: PagamentoSolicitado): PagamentoDto {
    return {
      id: pagamento.id!,
      pedidoId: pagamento.pedidoId,
      statusPedido,
      tentativa: pagamento.tentativa,
      formaPagamento: pagamento.formaPagamento,
      valor: centavosParaReais(pagamento.valorEmCentavos),
      status: pagamento.status,
      mensagem: descreverResultado(pagamento),
      respostaGateway: pagamento.payloadResposta,
      criadoEm: pagamento.criadoEm!.toISOString(),
    };
  }
}
