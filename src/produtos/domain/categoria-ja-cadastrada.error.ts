import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class CategoriaJaCadastrada extends ErroDominio {
  constructor() {
    super('CATEGORIA_JA_CADASTRADA', 'Já existe uma categoria com esse nome.', EnumTipoErroDominio.CONFLITO);
  }
}
