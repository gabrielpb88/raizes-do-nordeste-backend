import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class AdesaoJaRealizada extends ErroDominio {
  constructor() {
    super('ADESAO_JA_REALIZADA', 'O cliente já participa do programa de fidelidade.', EnumTipoErroDominio.CONFLITO);
  }
}
