import { Injectable } from '@nestjs/common';
import { Categoria } from '../domain/categoria';
import { CategoriaRepository } from '../domain/categoria.repository';

@Injectable()
export class CriarCategoriaUseCase {
  constructor(private readonly categorias: CategoriaRepository) {}

  executar(nome: string): Promise<Categoria> {
    return this.categorias.salvar(Categoria.criar(nome));
  }
}
