import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class PontosInsuficientes extends ErroDominio {
  constructor(mensagem: string) {
    super('PONTOS_INSUFICIENTES', mensagem, EnumTipoErroDominio.CONFLITO);
  }
}
