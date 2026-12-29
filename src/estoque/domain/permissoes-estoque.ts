import { AcessoNegado } from '../../shared/domain/acesso-negado.error';
import { garantirAcessoAUnidade } from '../../shared/domain/escopo-unidade';
import { EnumPerfil } from '../../shared/domain/perfil';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';

export const PERFIS_QUE_MOVIMENTAM_ESTOQUE: readonly EnumPerfil[] = [
  EnumPerfil.ADMIN,
  EnumPerfil.GERENTE,
  EnumPerfil.ATENDENTE,
];

export const PERFIS_QUE_CONSULTAM_ESTOQUE: readonly EnumPerfil[] = [
  EnumPerfil.ADMIN,
  EnumPerfil.GERENTE,
  EnumPerfil.ATENDENTE,
  EnumPerfil.COZINHA,
];

export function garantirPermissaoParaMovimentarEstoque(ator: UsuarioAutenticado, unidadeId: number): void {
  if (!PERFIS_QUE_MOVIMENTAM_ESTOQUE.includes(ator.perfil)) {
    throw new AcessoNegado('Perfil sem permissão para movimentar o estoque.');
  }

  garantirAcessoAUnidade(ator, unidadeId);
}

export function garantirPermissaoParaConsultarEstoque(ator: UsuarioAutenticado, unidadeId: number): void {
  if (!PERFIS_QUE_CONSULTAM_ESTOQUE.includes(ator.perfil)) {
    throw new AcessoNegado('Perfil sem permissão para consultar o estoque.');
  }

  garantirAcessoAUnidade(ator, unidadeId);
}
