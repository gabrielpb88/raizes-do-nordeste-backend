import { Injectable } from '@nestjs/common';
import {
  montarResultadoPaginado,
  Paginacao,
  ResultadoPaginado,
} from '../../shared/app/paginacao';
import { Produto } from '../domain/produto';
import {
  FiltroProdutos,
  ProdutoRepository,
} from '../domain/produto.repository';

@Injectable()
export class ListarProdutosUseCase {
  constructor(private readonly produtos: ProdutoRepository) {}

  async executar(
    filtro: FiltroProdutos,
    paginacao: Paginacao,
  ): Promise<ResultadoPaginado<Produto>> {
    const { itens, total } = await this.produtos.listar(filtro, paginacao);

    return montarResultadoPaginado(itens, total, paginacao);
  }
}
