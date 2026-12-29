import { EnumPerfil, PerfilFuncionario } from '../../shared/domain/perfil';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';

const PERFIS_GERENCIADOS: Record<EnumPerfil, readonly PerfilFuncionario[]> = {
  [EnumPerfil.ADMIN]: [EnumPerfil.ATENDENTE, EnumPerfil.COZINHA, EnumPerfil.GERENTE],
  [EnumPerfil.GERENTE]: [EnumPerfil.ATENDENTE, EnumPerfil.COZINHA],
  [EnumPerfil.ATENDENTE]: [],
  [EnumPerfil.COZINHA]: [],
  [EnumPerfil.CLIENTE]: [],
};

export interface AlvoGestao {
  perfil: EnumPerfil;
  unidadeId: number | null;
}

export function perfisGerenciadosPor(ator: UsuarioAutenticado): readonly PerfilFuncionario[] {
  return PERFIS_GERENCIADOS[ator.perfil];
}

export function podeGerenciarFuncionario(ator: UsuarioAutenticado, alvo: AlvoGestao): boolean {
  const gerenciados: readonly EnumPerfil[] = perfisGerenciadosPor(ator);

  if (!gerenciados.includes(alvo.perfil)) {
    return false;
  }

  return ator.perfil === EnumPerfil.ADMIN || (alvo.unidadeId !== null && alvo.unidadeId === ator.unidadeId);
}

export function podeRedefinirSenha(ator: UsuarioAutenticado, alvo: AlvoGestao): boolean {
  return ator.perfil === EnumPerfil.ADMIN || podeGerenciarFuncionario(ator, alvo);
}
