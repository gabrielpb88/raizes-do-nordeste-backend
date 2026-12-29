import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class PedidoNaoEncontrado extends ErroDominio {
  constructor(id: number) {
    super('PEDIDO_NAO_ENCONTRADO', `Pedido ${id} não encontrado.`, EnumTipoErroDominio.NAO_ENCONTRADO);
  }
}
