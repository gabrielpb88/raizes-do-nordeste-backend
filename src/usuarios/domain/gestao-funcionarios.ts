import { Perfil, PerfilFuncionario } from '../../shared/domain/perfil';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';

const PERFIS_GERENCIADOS: Record<Perfil, readonly PerfilFuncionario[]> = {
  ADMIN: ['ATENDENTE', 'COZINHA', 'GERENTE'],
  GERENTE: ['ATENDENTE', 'COZINHA'],
  ATENDENTE: [],
  COZINHA: [],
  CLIENTE: [],
};

export interface AlvoGestao {
  perfil: Perfil;
  unidadeId: number | null;
}

export function perfisGerenciadosPor(
  ator: UsuarioAutenticado,
): readonly PerfilFuncionario[] {
  return PERFIS_GERENCIADOS[ator.perfil];
}

export function podeGerenciarFuncionario(
  ator: UsuarioAutenticado,
  alvo: AlvoGestao,
): boolean {
  const gerenciados: readonly Perfil[] = perfisGerenciadosPor(ator);

  if (!gerenciados.includes(alvo.perfil)) {
    return false;
  }

  return (
    ator.perfil === 'ADMIN' ||
    (alvo.unidadeId !== null && alvo.unidadeId === ator.unidadeId)
  );
}

export function podeRedefinirSenha(
  ator: UsuarioAutenticado,
  alvo: AlvoGestao,
): boolean {
  return ator.perfil === 'ADMIN' || podeGerenciarFuncionario(ator, alvo);
}
