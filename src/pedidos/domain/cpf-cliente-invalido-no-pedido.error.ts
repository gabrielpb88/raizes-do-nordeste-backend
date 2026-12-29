import { EnumTipoErroDominio, ErroDominio } from '../../shared/domain/erro-dominio';

export class CpfClienteInvalidoNoPedido extends ErroDominio {
  constructor(mensagem: string) {
    super('CPF_CLIENTE_INVALIDO_NO_PEDIDO', mensagem, EnumTipoErroDominio.INVALIDO);
  }
}
