import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class UnidadeFechada extends ErroDominio {
  constructor(id: number) {
    super('UNIDADE_FECHADA', `Unidade ${id} está fechada e não recebe pedidos.`, EnumTipoErroDominio.CONFLITO);
  }
}
