export interface ContaFidelidade {
  usuarioId: number;
  cpf: string;
  saldoPontos: number;
  aderiuEm: Date;
}

export interface SituacaoContaFidelidade {
  conta: ContaFidelidade;
  ativa: boolean;
}
