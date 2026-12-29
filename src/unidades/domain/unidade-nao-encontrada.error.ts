import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class UnidadeNaoEncontrada extends ErroDominio {
  constructor(id: number) {
    super('UNIDADE_NAO_ENCONTRADA', `Unidade ${id} não encontrada.`, EnumTipoErroDominio.NAO_ENCONTRADO);
  }
}
