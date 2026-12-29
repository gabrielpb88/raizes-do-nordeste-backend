import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class CpfDiferenteDaConta extends ErroDominio {
  constructor() {
    super(
      'CPF_DIFERENTE_DA_CONTA',
      'O CPF informado não é o da conta de fidelidade do cliente; a nova adesão usa o mesmo CPF.',
      EnumTipoErroDominio.CONFLITO,
    );
  }
}
