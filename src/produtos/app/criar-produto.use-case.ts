import { Injectable } from '@nestjs/common';
import { DadosCadastraisProduto, Produto } from '../domain/produto';
import { ProdutoRepository } from '../domain/produto.repository';
import { BuscarCategoriaUseCase } from './buscar-categoria.use-case';

@Injectable()
export class CriarProdutoUseCase {
  constructor(
    private readonly produtos: ProdutoRepository,
    private readonly buscarCategoria: BuscarCategoriaUseCase,
  ) {}

  async executar(dados: DadosCadastraisProduto): Promise<Produto> {
    const produto = Produto.criar(dados);
    const categoria = await this.buscarCategoria.executar(dados.categoriaId);
    categoria.garantirQueRecebeProdutos();

    return this.produtos.salvar(produto);
  }
}
