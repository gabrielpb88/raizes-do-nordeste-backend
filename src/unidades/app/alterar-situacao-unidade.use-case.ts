import { Injectable } from '@nestjs/common';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { garantirPermissaoParaAlterarSituacao } from '../domain/permissoes-unidade';
import { SituacaoUnidade, Unidade } from '../domain/unidade';
import { UnidadeRepository } from '../domain/unidade.repository';
import { BuscarUnidadeUseCase } from './buscar-unidade.use-case';

@Injectable()
export class AlterarSituacaoUnidadeUseCase {
  constructor(
    private readonly unidades: UnidadeRepository,
    private readonly buscarUnidade: BuscarUnidadeUseCase,
  ) {}

  async executar(
    ator: UsuarioAutenticado,
    id: number,
    situacao: SituacaoUnidade,
  ): Promise<Unidade> {
    garantirPermissaoParaAlterarSituacao(ator, id);
    const unidade = await this.buscarUnidade.executar(id);
    unidade.alterarSituacao(situacao);

    return this.unidades.salvar(unidade);
  }
}
