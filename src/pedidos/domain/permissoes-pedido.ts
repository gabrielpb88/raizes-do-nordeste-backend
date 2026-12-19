import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { garantirAcessoAUnidade } from '../../shared/domain/escopo-unidade';
import { Perfil } from '../../shared/domain/perfil';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { LoginObrigatorio } from './login-obrigatorio.error';
import { CanalPedido } from './pedido';

export const PERFIS_QUE_REGISTRAM_NO_BALCAO: readonly Perfil[] = ['ADMIN', 'GERENTE', 'ATENDENTE'];

export function garantirPermissaoParaCriarPedido(
  ator: UsuarioAutenticado | null,
  canal: CanalPedido,
  unidadeId: number,
): void {
  if (!ator) {
    if (canal !== 'TOTEM') {
      throw new LoginObrigatorio(canal);
    }

    return;
  }

  if (ator.perfil === 'CLIENTE') {
    if (canal === 'BALCAO') {
      throw new AcessoNegado('Pedidos no BALCAO são registrados pela equipe da unidade.');
    }

    return;
  }

  if (!PERFIS_QUE_REGISTRAM_NO_BALCAO.includes(ator.perfil)) {
    throw new AcessoNegado('Perfil sem permissão para registrar pedidos.');
  }

  if (canal !== 'BALCAO') {
    throw new AcessoNegado('A equipe da unidade registra pedidos apenas no canal BALCAO.');
  }

  garantirAcessoAUnidade(ator, unidadeId);
}

export function clienteDoPedido(ator: UsuarioAutenticado | null): number | null {
  return ator?.perfil === 'CLIENTE' ? ator.id : null;
}
