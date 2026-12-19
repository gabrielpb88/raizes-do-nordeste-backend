import { Injectable } from '@nestjs/common';
import { Produto } from '../domain/produto';
import { ProdutoNaoEncontrado } from '../domain/produto-nao-encontrado.error';
import { ProdutoRepository } from '../domain/produto.repository';

@Injectable()
export class BuscarProdutoUseCase {
  constructor(private readonly produtos: ProdutoRepository) {}

  async executar(id: number): Promise<Produto> {
    const produto = await this.produtos.buscarPorId(id);

    if (!produto) {
      throw new ProdutoNaoEncontrado(id);
    }

    return produto;
  }
}
