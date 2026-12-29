export const EnumPerfil = {
  CLIENTE: 'CLIENTE',
  ATENDENTE: 'ATENDENTE',
  COZINHA: 'COZINHA',
  GERENTE: 'GERENTE',
  ADMIN: 'ADMIN',
} as const;

export type EnumPerfil = (typeof EnumPerfil)[keyof typeof EnumPerfil];

export const PERFIS: readonly EnumPerfil[] = Object.values(EnumPerfil);

export const PERFIS_FUNCIONARIO = [EnumPerfil.ATENDENTE, EnumPerfil.COZINHA, EnumPerfil.GERENTE] as const;

export type PerfilFuncionario = (typeof PERFIS_FUNCIONARIO)[number];

export function ehPerfilFuncionario(perfil: EnumPerfil): perfil is PerfilFuncionario {
  return (PERFIS_FUNCIONARIO as readonly EnumPerfil[]).includes(perfil);
}
