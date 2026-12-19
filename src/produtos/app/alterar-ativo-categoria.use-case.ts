import { Injectable } from '@nestjs/common';
import { Categoria } from '../domain/categoria';
import { CategoriaRepository } from '../domain/categoria.repository';
import { BuscarCategoriaUseCase } from './buscar-categoria.use-case';

@Injectable()
export class AlterarAtivoCategoriaUseCase {
  constructor(
    private readonly categorias: CategoriaRepository,
    private readonly buscarCategoria: BuscarCategoriaUseCase,
  ) {}

  async executar(id: number, ativo: boolean): Promise<Categoria> {
    const categoria = await this.buscarCategoria.executar(id);
    categoria.alterarAtivo(ativo);

    return this.categorias.salvar(categoria);
  }
}
