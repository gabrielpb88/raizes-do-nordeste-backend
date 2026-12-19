import { Injectable } from '@nestjs/common';
import { Categoria } from '../domain/categoria';
import { CategoriaNaoEncontrada } from '../domain/categoria-nao-encontrada.error';
import { CategoriaRepository } from '../domain/categoria.repository';

@Injectable()
export class BuscarCategoriaUseCase {
  constructor(private readonly categorias: CategoriaRepository) {}

  async executar(id: number): Promise<Categoria> {
    const categoria = await this.categorias.buscarPorId(id);

    if (!categoria) {
      throw new CategoriaNaoEncontrada(id);
    }

    return categoria;
  }
}
