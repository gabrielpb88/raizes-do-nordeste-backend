export const PERFIS = [
  'CLIENTE',
  'ATENDENTE',
  'COZINHA',
  'GERENTE',
  'ADMIN',
] as const;

export type Perfil = (typeof PERFIS)[number];

export const PERFIS_FUNCIONARIO = ['ATENDENTE', 'COZINHA', 'GERENTE'] as const;

export type PerfilFuncionario = (typeof PERFIS_FUNCIONARIO)[number];

export function ehPerfilFuncionario(
  perfil: Perfil,
): perfil is PerfilFuncionario {
  return (PERFIS_FUNCIONARIO as readonly Perfil[]).includes(perfil);
}
