import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class MatriculaJaCadastrada extends ErroDominio {
  constructor() {
    super('MATRICULA_JA_CADASTRADA', 'Matrícula já cadastrada.', EnumTipoErroDominio.CONFLITO);
  }
}
