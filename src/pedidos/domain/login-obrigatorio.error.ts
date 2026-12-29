import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class LoginObrigatorio extends ErroDominio {
  constructor(mensagem: string) {
    super('LOGIN_OBRIGATORIO', mensagem, EnumTipoErroDominio.NAO_AUTENTICADO);
  }
}
