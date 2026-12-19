import { Injectable } from '@nestjs/common';
import {
  montarResultadoPaginado,
  Paginacao,
  ResultadoPaginado,
} from '../../shared/app/paginacao';
import { BuscarUnidadeUseCase } from '../../unidades/app/buscar-unidade.use-case';
import { ItemCardapio } from '../domain/item-cardapio';
import {
  FiltroCardapio,
  ProdutoUnidadeRepository,
} from '../domain/produto-unidade.repository';

@Injectable()
export class ConsultarCardapioUseCase {
  constructor(
    private readonly produtosNaUnidade: ProdutoUnidadeRepository,
    private readonly buscarUnidade: BuscarUnidadeUseCase,
  ) {}

  async executar(
    unidadeId: number,
    filtro: FiltroCardapio,
    paginacao: Paginacao,
  ): Promise<ResultadoPaginado<ItemCardapio>> {
    await this.buscarUnidade.executar(unidadeId);
    const { itens, total } = await this.produtosNaUnidade.listarCardapio(
      unidadeId,
      filtro,
      paginacao,
    );

    return montarResultadoPaginado(itens, total, paginacao);
  }
}
