import { EnumUf } from '../../shared/domain/uf';

export const EnumSituacaoUnidade = {
  ABERTA: 'ABERTA',
  FECHADA: 'FECHADA',
} as const;

export type EnumSituacaoUnidade = (typeof EnumSituacaoUnidade)[keyof typeof EnumSituacaoUnidade];

export const SITUACOES_UNIDADE: readonly EnumSituacaoUnidade[] = Object.values(EnumSituacaoUnidade);

export interface DadosCadastraisUnidade {
  nome: string;
  endereco: string;
  cidade: string;
  uf: EnumUf;
  horarioFuncionamento: string;
}

export interface PropriedadesUnidade extends DadosCadastraisUnidade {
  id: number;
  situacao: EnumSituacaoUnidade;
  criadoEm: Date;
}

export class Unidade {
  private constructor(
    private dados: DadosCadastraisUnidade,
    private _situacao: EnumSituacaoUnidade,
    readonly id?: number,
    readonly criadoEm?: Date,
  ) {}

  static criar(dados: DadosCadastraisUnidade): Unidade {
    return new Unidade({ ...dados }, EnumSituacaoUnidade.FECHADA);
  }

  static restaurar({ id, situacao, criadoEm, ...dados }: PropriedadesUnidade): Unidade {
    return new Unidade(dados, situacao, id, criadoEm);
  }

  get nome(): string {
    return this.dados.nome;
  }

  get endereco(): string {
    return this.dados.endereco;
  }

  get cidade(): string {
    return this.dados.cidade;
  }

  get uf(): EnumUf {
    return this.dados.uf;
  }

  get horarioFuncionamento(): string {
    return this.dados.horarioFuncionamento;
  }

  get situacao(): EnumSituacaoUnidade {
    return this._situacao;
  }

  substituirDadosCadastrais(dados: DadosCadastraisUnidade): void {
    this.dados = { ...dados };
  }

  alterarSituacao(situacao: EnumSituacaoUnidade): void {
    this._situacao = situacao;
  }

  podeReceberPedidos(): boolean {
    return this._situacao === EnumSituacaoUnidade.ABERTA;
  }
}
