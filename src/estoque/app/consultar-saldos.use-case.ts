import { Injectable } from '@nestjs/common';
import { montarResultadoPaginado, Paginacao, ResultadoPaginado } from '../../shared/app/paginacao';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { BuscarUnidadeUseCase } from '../../unidades/app/buscar-unidade.use-case';
import { EstoqueRepository, FiltroSaldos } from '../domain/estoque.repository';
import { garantirPermissaoParaConsultarEstoque } from '../domain/permissoes-estoque';
import { SaldoEmEstoque } from '../domain/saldo-em-estoque';

@Injectable()
export class ConsultarSaldosUseCase {
  constructor(
    private readonly estoque: EstoqueRepository,
    private readonly buscarUnidade: BuscarUnidadeUseCase,
  ) {}

  async executar(
    ator: UsuarioAutenticado,
    unidadeId: number,
    filtro: FiltroSaldos,
    paginacao: Paginacao,
  ): Promise<ResultadoPaginado<SaldoEmEstoque>> {
    garantirPermissaoParaConsultarEstoque(ator, unidadeId);
    await this.buscarUnidade.executar(unidadeId);

    const { itens, total } = await this.estoque.listarSaldos(unidadeId, filtro, paginacao);

    return montarResultadoPaginado(itens, total, paginacao);
  }
}
