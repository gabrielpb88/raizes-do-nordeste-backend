import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class QuantidadeInvalida extends ErroDominio {
  constructor() {
    super(
      'QUANTIDADE_INVALIDA',
      'A quantidade deve ser um número inteiro maior que zero.',
      EnumTipoErroDominio.INVALIDO,
    );
  }
}
