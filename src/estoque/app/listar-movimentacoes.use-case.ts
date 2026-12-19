import { Injectable } from '@nestjs/common';
import { montarResultadoPaginado, Paginacao, ResultadoPaginado } from '../../shared/app/paginacao';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { BuscarUnidadeUseCase } from '../../unidades/app/buscar-unidade.use-case';
import { EstoqueRepository, FiltroMovimentacoes } from '../domain/estoque.repository';
import { MovimentacaoEstoque } from '../domain/movimentacao-estoque';
import { garantirPermissaoParaConsultarEstoque } from '../domain/permissoes-estoque';

@Injectable()
export class ListarMovimentacoesUseCase {
  constructor(
    private readonly estoque: EstoqueRepository,
    private readonly buscarUnidade: BuscarUnidadeUseCase,
  ) {}

  async executar(
    ator: UsuarioAutenticado,
    filtro: FiltroMovimentacoes,
    paginacao: Paginacao,
  ): Promise<ResultadoPaginado<MovimentacaoEstoque>> {
    garantirPermissaoParaConsultarEstoque(ator, filtro.unidadeId);
    await this.buscarUnidade.executar(filtro.unidadeId);

    const { itens, total } = await this.estoque.listarMovimentacoes(filtro, paginacao);

    return montarResultadoPaginado(itens, total, paginacao);
  }
}
