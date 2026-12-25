import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { garantirAcessoAUnidade, podeAcessarUnidade } from '../../shared/domain/escopo-unidade';
import { Perfil } from '../../shared/domain/perfil';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { LoginObrigatorio } from './login-obrigatorio.error';
import { CanalPedido, Pedido } from './pedido';

export const PERFIS_QUE_REGISTRAM_NO_BALCAO: readonly Perfil[] = ['ADMIN', 'GERENTE', 'ATENDENTE'];

export const PERFIS_QUE_VEEM_A_FILA: readonly Perfil[] = ['ADMIN', 'GERENTE', 'ATENDENTE', 'COZINHA'];

export interface EscopoDosPedidos {
  unidadeId?: number;
  clienteId?: number;
}

export function garantirPermissaoParaCriarPedido(
  ator: UsuarioAutenticado | null,
  canal: CanalPedido,
  unidadeId: number,
): void {
  if (!ator) {
    if (canal !== 'TOTEM') {
      throw new LoginObrigatorio(`Pedidos pelo canal ${canal} exigem login. Sem cadastro, apenas pelo TOTEM.`);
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

export function escopoDaConsultaDePedidos(ator: UsuarioAutenticado, unidadeId?: number): EscopoDosPedidos {
  if (ator.perfil === 'CLIENTE') {
    return { unidadeId, clienteId: ator.id };
  }

  if (ator.perfil === 'ADMIN') {
    return { unidadeId };
  }

  const unidadeDaConsulta = unidadeId ?? ator.unidadeId;

  if (unidadeDaConsulta === null || !podeAcessarUnidade(ator, unidadeDaConsulta)) {
    throw new AcessoNegado('Acesso permitido apenas aos dados da própria unidade.');
  }

  return { unidadeId: unidadeDaConsulta };
}

export function escopoDaFilaDaCozinha(ator: UsuarioAutenticado, unidadeId?: number): EscopoDosPedidos {
  if (!PERFIS_QUE_VEEM_A_FILA.includes(ator.perfil)) {
    throw new AcessoNegado('Perfil sem permissão para consultar a fila da cozinha.');
  }

  return escopoDaConsultaDePedidos(ator, unidadeId);
}

export function garantirPermissaoParaConsultarPedido(ator: UsuarioAutenticado, pedido: Pedido): void {
  if (ator.perfil === 'CLIENTE' && pedido.clienteId !== ator.id) {
    throw new AcessoNegado('O cliente consulta apenas os próprios pedidos.');
  }

  if (ator.perfil !== 'CLIENTE') {
    garantirAcessoAUnidade(ator, pedido.unidadeId);
  }
}
