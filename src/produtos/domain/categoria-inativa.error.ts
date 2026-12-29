import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class CategoriaInativa extends ErroDominio {
  constructor(nome: string) {
    super('CATEGORIA_INATIVA', `A categoria ${nome} está inativa e não recebe produtos.`, EnumTipoErroDominio.CONFLITO);
  }
}
