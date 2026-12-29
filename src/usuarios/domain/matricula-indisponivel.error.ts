import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class MatriculaIndisponivel extends ErroDominio {
  constructor() {
    super(
      'MATRICULA_INDISPONIVEL',
      'Não foi possível gerar uma matrícula livre. Tente novamente.',
      EnumTipoErroDominio.CONFLITO,
    );
  }
}
