import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { garantirAcessoAUnidade, podeAcessarUnidade } from '../../shared/domain/escopo-unidade';
import { EnumPerfil } from '../../shared/domain/perfil';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';
import { CpfClienteInvalidoNoPedido } from './cpf-cliente-invalido-no-pedido.error';
import { LoginObrigatorio } from './login-obrigatorio.error';
import { EnumCanalPedido, EnumStatusPedido, Pedido, StatusAlteravelPelaEquipe } from './pedido';

export const PERFIS_QUE_REGISTRAM_NO_BALCAO: readonly EnumPerfil[] = [
  EnumPerfil.ADMIN,
  EnumPerfil.GERENTE,
  EnumPerfil.ATENDENTE,
];

export const PERFIS_QUE_VEEM_A_FILA: readonly EnumPerfil[] = [
  EnumPerfil.ADMIN,
  EnumPerfil.GERENTE,
  EnumPerfil.ATENDENTE,
  EnumPerfil.COZINHA,
];

export const PERFIS_POR_STATUS: Record<StatusAlteravelPelaEquipe, readonly EnumPerfil[]> = {
  [EnumStatusPedido.EM_PREPARO]: [EnumPerfil.ADMIN, EnumPerfil.GERENTE, EnumPerfil.COZINHA],
  [EnumStatusPedido.PRONTO]: [EnumPerfil.ADMIN, EnumPerfil.GERENTE, EnumPerfil.COZINHA],
  [EnumStatusPedido.ENTREGUE]: [EnumPerfil.ADMIN, EnumPerfil.GERENTE, EnumPerfil.ATENDENTE],
};

export interface EscopoDosPedidos {
  unidadeId?: number;
  clienteId?: number;
}

export function garantirPermissaoParaCriarPedido(
  ator: UsuarioAutenticado | null,
  canal: EnumCanalPedido,
  unidadeId: number,
): void {
  if (!ator) {
    if (canal !== EnumCanalPedido.TOTEM) {
      throw new LoginObrigatorio(`Pedidos pelo canal ${canal} exigem login. Sem cadastro, apenas pelo TOTEM.`);
    }

    return;
  }

  if (ator.perfil === EnumPerfil.CLIENTE) {
    if (canal === EnumCanalPedido.BALCAO) {
      throw new AcessoNegado('Pedidos no BALCAO são registrados pela equipe da unidade.');
    }

    return;
  }

  if (!PERFIS_QUE_REGISTRAM_NO_BALCAO.includes(ator.perfil)) {
    throw new AcessoNegado('Perfil sem permissão para registrar pedidos.');
  }

  if (canal !== EnumCanalPedido.BALCAO) {
    throw new AcessoNegado('A equipe da unidade registra pedidos apenas no canal BALCAO.');
  }

  garantirAcessoAUnidade(ator, unidadeId);
}

export function garantirUsoDaFidelidadeNoPedido(
  ator: UsuarioAutenticado | null,
  canal: EnumCanalPedido,
  cpfCliente: string | null,
  pontosResgatados: number,
): void {
  if (cpfCliente !== null && canal !== EnumCanalPedido.BALCAO) {
    throw new CpfClienteInvalidoNoPedido('O CPF do cliente só é informado em pedidos do BALCAO.');
  }

  if (pontosResgatados === 0) {
    return;
  }

  if (!ator) {
    throw new LoginObrigatorio('O resgate de pontos exige login.');
  }

  if (canal === EnumCanalPedido.BALCAO && cpfCliente === null) {
    throw new CpfClienteInvalidoNoPedido('No BALCAO, o resgate de pontos exige o CPF do cliente.');
  }
}

export function clienteDoPedido(ator: UsuarioAutenticado | null): number | null {
  return ator?.perfil === EnumPerfil.CLIENTE ? ator.id : null;
}

export function escopoDaConsultaDePedidos(ator: UsuarioAutenticado, unidadeId?: number): EscopoDosPedidos {
  if (ator.perfil === EnumPerfil.CLIENTE) {
    return { unidadeId, clienteId: ator.id };
  }

  if (ator.perfil === EnumPerfil.ADMIN) {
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
  if (ator.perfil === EnumPerfil.CLIENTE && pedido.clienteId !== ator.id) {
    throw new AcessoNegado('O cliente consulta apenas os próprios pedidos.');
  }

  if (ator.perfil !== EnumPerfil.CLIENTE) {
    garantirAcessoAUnidade(ator, pedido.unidadeId);
  }
}

export function garantirPermissaoParaAlterarStatus(
  ator: UsuarioAutenticado,
  pedido: Pedido,
  novo: StatusAlteravelPelaEquipe,
): void {
  if (!PERFIS_POR_STATUS[novo].includes(ator.perfil)) {
    throw new AcessoNegado(`O perfil ${ator.perfil} não pode mudar o pedido para ${novo}.`);
  }

  garantirAcessoAUnidade(ator, pedido.unidadeId);
}

export function garantirPermissaoParaCancelarPedido(ator: UsuarioAutenticado | null, pedido: Pedido): void {
  if (!ator) {
    if (pedido.canalPedido !== EnumCanalPedido.TOTEM || pedido.clienteId !== null || pedido.pagamentoFoiAprovado()) {
      throw new LoginObrigatorio('O cancelamento deste pedido exige login.');
    }

    return;
  }

  if (pedido.clienteId !== null && ator.id === pedido.clienteId) {
    return;
  }

  if (ator.perfil === EnumPerfil.CLIENTE) {
    throw new AcessoNegado('O cliente cancela apenas os próprios pedidos.');
  }

  if (!PERFIS_QUE_REGISTRAM_NO_BALCAO.includes(ator.perfil)) {
    throw new AcessoNegado('Perfil sem permissão para cancelar pedidos.');
  }

  if (pedido.clienteId !== null && pedido.canalPedido !== EnumCanalPedido.BALCAO && !pedido.pagamentoFoiAprovado()) {
    throw new AcessoNegado('Antes da aprovação do pagamento, apenas o cliente cancela o próprio pedido.');
  }

  garantirAcessoAUnidade(ator, pedido.unidadeId);
}
