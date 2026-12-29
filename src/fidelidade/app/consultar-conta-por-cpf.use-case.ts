import { Injectable } from '@nestjs/common';
import { Auditoria } from '../../shared/app/auditoria';
import { UnitOfWork } from '../../shared/app/unit-of-work';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { ConsentimentoRepository, EnumFinalidadeConsentimento } from '../domain/consentimento.repository';
import { ContaFidelidade } from '../domain/conta-fidelidade';
import { ContaFidelidadeNaoEncontrada } from '../domain/conta-fidelidade-nao-encontrada.error';
import { ContaFidelidadeRepository } from '../domain/conta-fidelidade.repository';
import { garantirPermissaoParaConsultarPorCpf } from '../domain/permissoes-fidelidade';
import { EnumAcaoAuditoria, EnumEntidadeAuditada } from '../../shared/domain/registro-auditoria';

@Injectable()
export class ConsultarContaPorCpfUseCase {
  constructor(
    private readonly contas: ContaFidelidadeRepository,
    private readonly consentimentos: ConsentimentoRepository,
    private readonly unitOfWork: UnitOfWork,
    private readonly auditoria: Auditoria,
  ) {}

  async executar(ator: UsuarioAutenticado, cpf: string): Promise<ContaFidelidade> {
    garantirPermissaoParaConsultarPorCpf(ator);

    const conta = await this.contas.buscarPorCpf(cpf);

    if (!conta || !(await this.consentimentos.possuiAtivo(conta.usuarioId, EnumFinalidadeConsentimento.FIDELIDADE))) {
      throw new ContaFidelidadeNaoEncontrada('Nenhuma conta de fidelidade ativa com o CPF informado.');
    }

    await this.unitOfWork.execute(() =>
      this.auditoria.registrar({
        usuarioId: ator.id,
        acao: EnumAcaoAuditoria.CONTA_FIDELIDADE_CONSULTADA,
        entidade: EnumEntidadeAuditada.CONTA_FIDELIDADE,
        entidadeId: conta.usuarioId,
        dados: {},
      }),
    );

    return conta;
  }
}
