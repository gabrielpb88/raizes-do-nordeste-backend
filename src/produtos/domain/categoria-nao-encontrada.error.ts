import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class CategoriaNaoEncontrada extends ErroDominio {
  constructor(id: number) {
    super('CATEGORIA_NAO_ENCONTRADA', `Categoria ${id} não encontrada.`, EnumTipoErroDominio.NAO_ENCONTRADO);
  }
}
