import { Module } from '@nestjs/common';
import { UnidadesModule } from '../unidades/unidades.module';
import { AlterarAtivoCategoriaUseCase } from './app/alterar-ativo-categoria.use-case';
import { AlterarAtivoProdutoNaUnidadeUseCase } from './app/alterar-ativo-produto-na-unidade.use-case';
import { AlterarAtivoProdutoUseCase } from './app/alterar-ativo-produto.use-case';
import { BuscarCategoriaUseCase } from './app/buscar-categoria.use-case';
import { BuscarProdutoUseCase } from './app/buscar-produto.use-case';
import { ConsultarCardapioUseCase } from './app/consultar-cardapio.use-case';
import { CriarCategoriaUseCase } from './app/criar-categoria.use-case';
import { CriarProdutoUseCase } from './app/criar-produto.use-case';
import { ListarCategoriasUseCase } from './app/listar-categorias.use-case';
import { ListarProdutosUseCase } from './app/listar-produtos.use-case';
import { SubstituirCategoriaUseCase } from './app/substituir-categoria.use-case';
import { SubstituirProdutoUseCase } from './app/substituir-produto.use-case';
import { CategoriaRepository } from './domain/categoria.repository';
import { ProdutoUnidadeRepository } from './domain/produto-unidade.repository';
import { ProdutoRepository } from './domain/produto.repository';
import { PrismaCategoriaRepository } from './infra/prisma-categoria.repository';
import { PrismaProdutoUnidadeRepository } from './infra/prisma-produto-unidade.repository';
import { PrismaProdutoRepository } from './infra/prisma-produto.repository';
import { CardapioController } from './interfaces/cardapio.controller';
import { CategoriasController } from './interfaces/categorias.controller';
import { ProdutosController } from './interfaces/produtos.controller';

@Module({
  imports: [UnidadesModule],
  controllers: [CategoriasController, ProdutosController, CardapioController],
  providers: [
    ListarCategoriasUseCase,
    BuscarCategoriaUseCase,
    CriarCategoriaUseCase,
    SubstituirCategoriaUseCase,
    AlterarAtivoCategoriaUseCase,
    ListarProdutosUseCase,
    BuscarProdutoUseCase,
    CriarProdutoUseCase,
    SubstituirProdutoUseCase,
    AlterarAtivoProdutoUseCase,
    ConsultarCardapioUseCase,
    AlterarAtivoProdutoNaUnidadeUseCase,
    { provide: CategoriaRepository, useClass: PrismaCategoriaRepository },
    { provide: ProdutoRepository, useClass: PrismaProdutoRepository },
    {
      provide: ProdutoUnidadeRepository,
      useClass: PrismaProdutoUnidadeRepository,
    },
  ],
  exports: [BuscarProdutoUseCase],
})
export class ProdutosModule {}
