import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class ConsentimentoJaRevogado extends ErroDominio {
  constructor() {
    super(
      'CONSENTIMENTO_JA_REVOGADO',
      'O consentimento do programa de fidelidade já está revogado.',
      EnumTipoErroDominio.CONFLITO,
    );
  }
}
