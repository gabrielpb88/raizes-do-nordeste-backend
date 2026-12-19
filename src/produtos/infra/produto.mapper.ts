import {
  decimalParaCentavos,
  centavosParaDecimal,
} from '../../shared/infra/prisma/decimal';
import { Produto as RegistroProduto } from '../../shared/infra/prisma/gerado/client';
import { Produto } from '../domain/produto';

export function toDomain(registro: RegistroProduto): Produto {
  return Produto.restaurar({
    id: registro.id,
    categoriaId: registro.categoriaId,
    nome: registro.nome,
    descricao: registro.descricao,
    precoEmCentavos: decimalParaCentavos(registro.preco),
    ativo: registro.ativo,
    criadoEm: registro.criadoEm,
  });
}

export function toPersistence(produto: Produto) {
  return {
    categoriaId: produto.categoriaId,
    nome: produto.nome,
    descricao: produto.descricao,
    preco: centavosParaDecimal(produto.precoEmCentavos),
    ativo: produto.ativo,
  };
}
