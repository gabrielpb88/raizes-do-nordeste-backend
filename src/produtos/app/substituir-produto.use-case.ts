import { Injectable } from '@nestjs/common';
import { DadosCadastraisProduto, Produto } from '../domain/produto';
import { ProdutoRepository } from '../domain/produto.repository';
import { BuscarCategoriaUseCase } from './buscar-categoria.use-case';
import { BuscarProdutoUseCase } from './buscar-produto.use-case';

@Injectable()
export class SubstituirProdutoUseCase {
  constructor(
    private readonly produtos: ProdutoRepository,
    private readonly buscarProduto: BuscarProdutoUseCase,
    private readonly buscarCategoria: BuscarCategoriaUseCase,
  ) {}

  async executar(id: number, dados: DadosCadastraisProduto): Promise<Produto> {
    const produto = await this.buscarProduto.executar(id);

    if (dados.categoriaId !== produto.categoriaId) {
      const categoria = await this.buscarCategoria.executar(dados.categoriaId);
      categoria.garantirQueRecebeProdutos();
    }

    produto.substituirDadosCadastrais(dados);

    return this.produtos.salvar(produto);
  }
}
