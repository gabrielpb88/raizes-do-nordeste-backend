import { centavosParaDecimal, decimalParaCentavos } from '../../shared/infra/prisma/decimal';
import { Pagamento as RegistroPagamento, Prisma } from '../../shared/infra/prisma/gerado/client';
import { Pagamento } from '../domain/pagamento';

export function toDomain(registro: RegistroPagamento): Pagamento {
  return Pagamento.restaurar({
    id: registro.id,
    pedidoId: registro.pedidoId,
    tentativa: registro.tentativa,
    chaveIdempotencia: registro.chaveIdempotencia,
    formaPagamento: registro.formaPagamento,
    valorEmCentavos: decimalParaCentavos(registro.valor),
    status: registro.status,
    idTransacaoExterna: registro.idTransacaoExterna,
    payloadResposta: registro.payloadResposta as Record<string, string> | null,
    criadoEm: registro.criadoEm,
  });
}

export function toPersistence(pagamento: Pagamento) {
  return {
    pedidoId: pagamento.pedidoId,
    tentativa: pagamento.tentativa,
    chaveIdempotencia: pagamento.chaveIdempotencia,
    formaPagamento: pagamento.formaPagamento,
    valor: centavosParaDecimal(pagamento.valorEmCentavos),
    status: pagamento.status,
    idTransacaoExterna: pagamento.idTransacaoExterna,
    payloadResposta: pagamento.payloadResposta ?? undefined,
  } satisfies Prisma.PagamentoUncheckedCreateInput;
}
