import { Injectable } from '@nestjs/common';
import { UnitOfWork } from '../../shared/app/unit-of-work';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { AdesaoJaRealizada } from '../domain/adesao-ja-realizada.error';
import { ConsentimentoRepository, EnumFinalidadeConsentimento } from '../domain/consentimento.repository';
import { ContaFidelidade } from '../domain/conta-fidelidade';
import { ContaFidelidadeRepository } from '../domain/conta-fidelidade.repository';
import { CpfDiferenteDaConta } from '../domain/cpf-diferente-da-conta.error';
import { garantirPermissaoParaUsarAPropriaConta } from '../domain/permissoes-fidelidade';

@Injectable()
export class AderirFidelidadeUseCase {
  constructor(
    private readonly contas: ContaFidelidadeRepository,
    private readonly consentimentos: ConsentimentoRepository,
    private readonly unitOfWork: UnitOfWork,
  ) {}

  async executar(ator: UsuarioAutenticado, cpf: string): Promise<ContaFidelidade> {
    garantirPermissaoParaUsarAPropriaConta(ator);

    const contaExistente = await this.contas.buscarPorUsuario(ator.id);

    if (contaExistente) {
      return this.reativar(contaExistente, cpf);
    }

    return this.unitOfWork.execute(async () => {
      const conta = await this.contas.criar(ator.id, cpf);
      await this.consentimentos.registrar(ator.id, EnumFinalidadeConsentimento.FIDELIDADE);

      return conta;
    });
  }

  private async reativar(conta: ContaFidelidade, cpf: string): Promise<ContaFidelidade> {
    if (await this.consentimentos.possuiAtivo(conta.usuarioId, EnumFinalidadeConsentimento.FIDELIDADE)) {
      throw new AdesaoJaRealizada();
    }

    if (conta.cpf !== cpf) {
      throw new CpfDiferenteDaConta();
    }

    await this.consentimentos.registrar(conta.usuarioId, EnumFinalidadeConsentimento.FIDELIDADE);

    return conta;
  }
}
