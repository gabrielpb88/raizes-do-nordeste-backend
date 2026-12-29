export const EnumFinalidadeConsentimento = {
  FIDELIDADE: 'FIDELIDADE',
  CAMPANHAS: 'CAMPANHAS',
} as const;

export type EnumFinalidadeConsentimento =
  (typeof EnumFinalidadeConsentimento)[keyof typeof EnumFinalidadeConsentimento];

export interface Consentimento {
  id: number;
  usuarioId: number;
  finalidade: EnumFinalidadeConsentimento;
  concedidoEm: Date;
  revogadoEm: Date | null;
}

export abstract class ConsentimentoRepository {
  abstract registrar(usuarioId: number, finalidade: EnumFinalidadeConsentimento): Promise<void>;

  abstract possuiAtivo(usuarioId: number, finalidade: EnumFinalidadeConsentimento): Promise<boolean>;

  abstract revogar(usuarioId: number, finalidade: EnumFinalidadeConsentimento): Promise<Consentimento | null>;

  abstract revogarTodos(usuarioId: number): Promise<number>;

  abstract listar(usuarioId: number): Promise<Consentimento[]>;
}
