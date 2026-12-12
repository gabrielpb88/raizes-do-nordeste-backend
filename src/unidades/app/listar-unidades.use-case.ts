import { Injectable } from '@nestjs/common';
import {
  montarResultadoPaginado,
  Paginacao,
  ResultadoPaginado,
} from '../../shared/app/paginacao';
import { Unidade } from '../domain/unidade';
import {
  FiltroUnidades,
  UnidadeRepository,
} from '../domain/unidade.repository';

@Injectable()
export class ListarUnidadesUseCase {
  constructor(private readonly unidades: UnidadeRepository) {}

  async executar(
    filtro: FiltroUnidades,
    paginacao: Paginacao,
  ): Promise<ResultadoPaginado<Unidade>> {
    const { itens, total } = await this.unidades.listar(filtro, paginacao);

    return montarResultadoPaginado(itens, total, paginacao);
  }
}
