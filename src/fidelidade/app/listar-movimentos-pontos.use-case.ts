import { Injectable } from '@nestjs/common';
import { montarResultadoPaginado, Paginacao, ResultadoPaginado } from '../../shared/app/paginacao';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { ContaFidelidadeNaoEncontrada } from '../domain/conta-fidelidade-nao-encontrada.error';
import { ContaFidelidadeRepository } from '../domain/conta-fidelidade.repository';
import { MovimentoPontos } from '../domain/movimento-pontos';
import { garantirPermissaoParaUsarAPropriaConta } from '../domain/permissoes-fidelidade';

@Injectable()
export class ListarMovimentosPontosUseCase {
  constructor(private readonly contas: ContaFidelidadeRepository) {}

  async executar(ator: UsuarioAutenticado, paginacao: Paginacao): Promise<ResultadoPaginado<MovimentoPontos>> {
    garantirPermissaoParaUsarAPropriaConta(ator);

    if (!(await this.contas.buscarPorUsuario(ator.id))) {
      throw new ContaFidelidadeNaoEncontrada();
    }

    const { itens, total } = await this.contas.listarMovimentos(ator.id, paginacao);

    return montarResultadoPaginado(itens, total, paginacao);
  }
}
