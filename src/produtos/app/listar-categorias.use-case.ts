import { Injectable } from '@nestjs/common';
import {
  montarResultadoPaginado,
  Paginacao,
  ResultadoPaginado,
} from '../../shared/app/paginacao';
import { Categoria } from '../domain/categoria';
import {
  CategoriaRepository,
  FiltroCategorias,
} from '../domain/categoria.repository';

@Injectable()
export class ListarCategoriasUseCase {
  constructor(private readonly categorias: CategoriaRepository) {}

  async executar(
    filtro: FiltroCategorias,
    paginacao: Paginacao,
  ): Promise<ResultadoPaginado<Categoria>> {
    const { itens, total } = await this.categorias.listar(filtro, paginacao);

    return montarResultadoPaginado(itens, total, paginacao);
  }
}
