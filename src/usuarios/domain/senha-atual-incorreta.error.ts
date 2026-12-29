import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class SenhaAtualIncorreta extends ErroDominio {
  constructor() {
    super('SENHA_ATUAL_INCORRETA', 'A senha atual está incorreta.', EnumTipoErroDominio.INVALIDO);
  }
}
