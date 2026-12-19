import { decimalParaCentavos } from '../../shared/infra/prisma/decimal';
import {
  Prisma,
  ProdutoUnidade as RegistroProdutoUnidade,
} from '../../shared/infra/prisma/gerado/client';
import { ItemCardapio } from '../domain/item-cardapio';
import { ProdutoUnidade } from '../domain/produto-unidade';

export const SELECAO_ITEM_CARDAPIO = {
  saldo: true,
  produto: {
    select: {
      id: true,
      nome: true,
      descricao: true,
      preco: true,
      categoria: { select: { id: true, nome: true } },
    },
  },
} satisfies Prisma.ProdutoUnidadeSelect;

type RegistroItemCardapio = Prisma.ProdutoUnidadeGetPayload<{
  select: typeof SELECAO_ITEM_CARDAPIO;
}>;

export function toDomain(registro: RegistroProdutoUnidade): ProdutoUnidade {
  return ProdutoUnidade.restaurar({
    unidadeId: registro.unidadeId,
    produtoId: registro.produtoId,
    ativo: registro.ativo,
    saldo: registro.saldo,
    atualizadoEm: registro.atualizadoEm,
  });
}

export function toPersistence(produtoUnidade: ProdutoUnidade) {
  return {
    unidadeId: produtoUnidade.unidadeId,
    produtoId: produtoUnidade.produtoId,
    ativo: produtoUnidade.ativo,
    saldo: produtoUnidade.saldo,
  };
}

export function toItemCardapio(registro: RegistroItemCardapio): ItemCardapio {
  return new ItemCardapio({
    produtoId: registro.produto.id,
    nome: registro.produto.nome,
    descricao: registro.produto.descricao,
    precoEmCentavos: decimalParaCentavos(registro.produto.preco),
    categoria: {
      id: registro.produto.categoria.id,
      nome: registro.produto.categoria.nome,
    },
    saldo: registro.saldo,
  });
}
