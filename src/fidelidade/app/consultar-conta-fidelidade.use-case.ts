import { Injectable } from '@nestjs/common';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { ConsentimentoRepository, EnumFinalidadeConsentimento } from '../domain/consentimento.repository';
import { SituacaoContaFidelidade } from '../domain/conta-fidelidade';
import { ContaFidelidadeNaoEncontrada } from '../domain/conta-fidelidade-nao-encontrada.error';
import { ContaFidelidadeRepository } from '../domain/conta-fidelidade.repository';
import { garantirPermissaoParaUsarAPropriaConta } from '../domain/permissoes-fidelidade';

@Injectable()
export class ConsultarContaFidelidadeUseCase {
  constructor(
    private readonly contas: ContaFidelidadeRepository,
    private readonly consentimentos: ConsentimentoRepository,
  ) {}

  async executar(ator: UsuarioAutenticado): Promise<SituacaoContaFidelidade> {
    garantirPermissaoParaUsarAPropriaConta(ator);

    const conta = await this.contas.buscarPorUsuario(ator.id);

    if (!conta) {
      throw new ContaFidelidadeNaoEncontrada();
    }

    return { conta, ativa: await this.consentimentos.possuiAtivo(ator.id, EnumFinalidadeConsentimento.FIDELIDADE) };
  }
}
