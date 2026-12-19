import { Prisma, MovimentacaoEstoque as RegistroMovimentacao } from '../../shared/infra/prisma/gerado/client';
import { MovimentacaoEstoque } from '../domain/movimentacao-estoque';
import { SaldoEmEstoque } from '../domain/saldo-em-estoque';

export const SELECAO_SALDO = {
  produtoId: true,
  ativo: true,
  saldo: true,
  atualizadoEm: true,
  produto: { select: { nome: true } },
} satisfies Prisma.ProdutoUnidadeSelect;

type RegistroSaldo = Prisma.ProdutoUnidadeGetPayload<{
  select: typeof SELECAO_SALDO;
}>;

export function toDomain(registro: RegistroMovimentacao): MovimentacaoEstoque {
  return MovimentacaoEstoque.restaurar({
    id: registro.id,
    unidadeId: registro.unidadeId,
    produtoId: registro.produtoId,
    tipo: registro.tipo,
    quantidade: registro.quantidade,
    usuarioId: registro.usuarioId,
    pedidoId: registro.pedidoId,
    criadoEm: registro.criadoEm,
  });
}

export function toPersistence(movimentacao: MovimentacaoEstoque) {
  return {
    unidadeId: movimentacao.unidadeId,
    produtoId: movimentacao.produtoId,
    tipo: movimentacao.tipo,
    quantidade: movimentacao.quantidade,
    usuarioId: movimentacao.usuarioId,
    pedidoId: movimentacao.pedidoId,
  };
}

export function toSaldoEmEstoque(registro: RegistroSaldo): SaldoEmEstoque {
  return {
    produtoId: registro.produtoId,
    nome: registro.produto.nome,
    ativoNaUnidade: registro.ativo,
    saldo: registro.saldo,
    atualizadoEm: registro.atualizadoEm,
  };
}
