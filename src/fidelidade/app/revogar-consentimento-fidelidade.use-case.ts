import { Injectable } from '@nestjs/common';
import { Auditoria } from '../../shared/app/auditoria';
import { UnitOfWork } from '../../shared/app/unit-of-work';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { ConsentimentoJaRevogado } from '../domain/consentimento-ja-revogado.error';
import {
  Consentimento,
  ConsentimentoRepository,
  EnumFinalidadeConsentimento,
} from '../domain/consentimento.repository';
import { ContaFidelidadeNaoEncontrada } from '../domain/conta-fidelidade-nao-encontrada.error';
import { ContaFidelidadeRepository } from '../domain/conta-fidelidade.repository';
import { garantirPermissaoParaUsarAPropriaConta } from '../domain/permissoes-fidelidade';
import { EnumAcaoAuditoria, EnumEntidadeAuditada } from '../../shared/domain/registro-auditoria';

@Injectable()
export class RevogarConsentimentoFidelidadeUseCase {
  constructor(
    private readonly contas: ContaFidelidadeRepository,
    private readonly consentimentos: ConsentimentoRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly auditoria: Auditoria,
  ) {}

  async executar(ator: UsuarioAutenticado): Promise<Consentimento> {
    garantirPermissaoParaUsarAPropriaConta(ator);

    if (!(await this.contas.buscarPorUsuario(ator.id))) {
      throw new ContaFidelidadeNaoEncontrada();
    }

    return this.unitOfWork.execute(async () => {
      const consentimento = await this.consentimentos.revogar(ator.id, EnumFinalidadeConsentimento.FIDELIDADE);

      if (!consentimento) {
        throw new ConsentimentoJaRevogado();
      }

      await this.auditoria.registrar({
        usuarioId: ator.id,
        acao: EnumAcaoAuditoria.CONSENTIMENTO_REVOGADO,
        entidade: EnumEntidadeAuditada.CONSENTIMENTO,
        entidadeId: consentimento.id,
        dados: { finalidade: consentimento.finalidade },
      });

      return consentimento;
    });
  }
}
