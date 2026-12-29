import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class CredenciaisInvalidas extends ErroDominio {
  constructor() {
    super('CREDENCIAIS_INVALIDAS', 'Credenciais inválidas.', EnumTipoErroDominio.NAO_AUTENTICADO);
  }
}
