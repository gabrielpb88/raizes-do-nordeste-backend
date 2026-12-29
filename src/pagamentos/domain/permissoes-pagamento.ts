import { LoginObrigatorio } from '../../pedidos/domain/login-obrigatorio.error';
import { EnumCanalPedido, Pedido } from '../../pedidos/domain/pedido';
import { PERFIS_QUE_REGISTRAM_NO_BALCAO } from '../../pedidos/domain/permissoes-pedido';
import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { garantirAcessoAUnidade } from '../../shared/domain/escopo-unidade';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';

export function garantirPermissaoParaPagarPedido(ator: UsuarioAutenticado | null, pedido: Pedido): void {
  if (!ator) {
    if (pedido.canalPedido !== EnumCanalPedido.TOTEM || pedido.clienteId !== null) {
      throw new LoginObrigatorio('O pagamento deste pedido exige login.');
    }

    return;
  }

  if (pedido.clienteId !== null && ator.id === pedido.clienteId) {
    return;
  }

  if (pedido.clienteId !== null && pedido.canalPedido !== EnumCanalPedido.BALCAO) {
    throw new AcessoNegado('Apenas o cliente do pedido pode solicitar o pagamento.');
  }

  if (!PERFIS_QUE_REGISTRAM_NO_BALCAO.includes(ator.perfil)) {
    throw new AcessoNegado('Perfil sem permissão para solicitar o pagamento deste pedido.');
  }

  garantirAcessoAUnidade(ator, pedido.unidadeId);
}
