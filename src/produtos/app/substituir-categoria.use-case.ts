import { Injectable } from '@nestjs/common';
import { Categoria } from '../domain/categoria';
import { CategoriaRepository } from '../domain/categoria.repository';
import { BuscarCategoriaUseCase } from './buscar-categoria.use-case';

@Injectable()
export class SubstituirCategoriaUseCase {
  constructor(
    private readonly categorias: CategoriaRepository,
    private readonly buscarCategoria: BuscarCategoriaUseCase,
  ) {}

  async executar(id: number, nome: string): Promise<Categoria> {
    const categoria = await this.buscarCategoria.executar(id);
    categoria.renomear(nome);

    return this.categorias.salvar(categoria);
  }
}
