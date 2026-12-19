import { Injectable } from '@nestjs/common';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { BuscarUnidadeUseCase } from '../../unidades/app/buscar-unidade.use-case';
import { garantirPermissaoParaAlterarCardapio } from '../domain/permissoes-cardapio';
import { ProdutoUnidade } from '../domain/produto-unidade';
import { ProdutoUnidadeRepository } from '../domain/produto-unidade.repository';
import { BuscarProdutoUseCase } from './buscar-produto.use-case';

@Injectable()
export class AlterarAtivoProdutoNaUnidadeUseCase {
  constructor(
    private readonly produtosNaUnidade: ProdutoUnidadeRepository,
    private readonly buscarUnidade: BuscarUnidadeUseCase,
    private readonly buscarProduto: BuscarProdutoUseCase,
  ) {}

  async executar(
    ator: UsuarioAutenticado,
    unidadeId: number,
    produtoId: number,
    ativo: boolean,
  ): Promise<ProdutoUnidade> {
    garantirPermissaoParaAlterarCardapio(ator, unidadeId);
    await this.buscarUnidade.executar(unidadeId);
    await this.buscarProduto.executar(produtoId);

    const produtoUnidade =
      (await this.produtosNaUnidade.buscar(unidadeId, produtoId)) ??
      ProdutoUnidade.criar(unidadeId, produtoId);
    produtoUnidade.alterarAtivo(ativo);

    return this.produtosNaUnidade.salvar(produtoUnidade);
  }
}
