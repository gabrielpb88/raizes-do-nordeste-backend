import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class CpfJaCadastrado extends ErroDominio {
  constructor() {
    super(
      'CPF_JA_CADASTRADO',
      'O CPF informado já está ligado a outra conta de fidelidade.',
      EnumTipoErroDominio.CONFLITO,
    );
  }
}
