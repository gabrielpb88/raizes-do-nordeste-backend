import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class EmailJaCadastrado extends ErroDominio {
  constructor() {
    super('EMAIL_JA_CADASTRADO', 'E-mail já cadastrado.', EnumTipoErroDominio.CONFLITO);
  }
}
