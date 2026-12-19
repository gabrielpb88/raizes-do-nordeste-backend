import { Injectable } from '@nestjs/common';
import { Produto } from '../domain/produto';
import { ProdutoRepository } from '../domain/produto.repository';
import { BuscarProdutoUseCase } from './buscar-produto.use-case';

@Injectable()
export class AlterarAtivoProdutoUseCase {
  constructor(
    private readonly produtos: ProdutoRepository,
    private readonly buscarProduto: BuscarProdutoUseCase,
  ) {}

  async executar(id: number, ativo: boolean): Promise<Produto> {
    const produto = await this.buscarProduto.executar(id);
    produto.alterarAtivo(ativo);

    return this.produtos.salvar(produto);
  }
}
