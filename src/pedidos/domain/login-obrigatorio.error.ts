import { ErroDominio } from '../../shared/domain/erro-dominio';
import { CanalPedido } from './pedido';

export class LoginObrigatorio extends ErroDominio {
  constructor(canal: CanalPedido) {
    super(
      'LOGIN_OBRIGATORIO',
      `Pedidos pelo canal ${canal} exigem login. Sem cadastro, apenas pelo TOTEM.`,
      'NAO_AUTENTICADO',
    );
  }
}
