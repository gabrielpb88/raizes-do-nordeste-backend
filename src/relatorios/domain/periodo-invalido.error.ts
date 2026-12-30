import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class PeriodoInvalido extends ErroDominio {
  constructor(de: string, ate: string) {
    super(
      'PERIODO_INVALIDO',
      `A data inicial (${de}) é posterior à data final (${ate}).`,
      EnumTipoErroDominio.INVALIDO,
    );
  }
}
