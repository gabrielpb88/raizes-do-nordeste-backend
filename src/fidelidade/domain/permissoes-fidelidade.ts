import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { EnumPerfil } from '../../shared/domain/perfil';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';

export const PERFIS_QUE_CONSULTAM_POR_CPF: readonly EnumPerfil[] = [
  EnumPerfil.ADMIN,
  EnumPerfil.GERENTE,
  EnumPerfil.ATENDENTE,
];

export function garantirPermissaoParaUsarAPropriaConta(ator: UsuarioAutenticado): void {
  if (ator.perfil !== EnumPerfil.CLIENTE) {
    throw new AcessoNegado('Apenas o cliente participa do programa de fidelidade.');
  }
}

export function garantirPermissaoParaConsultarPorCpf(ator: UsuarioAutenticado): void {
  if (!PERFIS_QUE_CONSULTAM_POR_CPF.includes(ator.perfil)) {
    throw new AcessoNegado('Perfil sem permissão para consultar a fidelidade de um cliente.');
  }
}
