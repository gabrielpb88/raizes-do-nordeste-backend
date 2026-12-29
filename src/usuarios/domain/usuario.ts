import { EnumPerfil, PerfilFuncionario, ehPerfilFuncionario } from '../../shared/domain/perfil';
import { UsuarioAutenticado } from '../../shared/domain/usuario-autenticado';

export interface DadosNovoCliente {
  nome: string;
  email: string;
  senhaHash: string;
}

export interface DadosNovoFuncionario {
  nome: string;
  matricula: string;
  perfil: PerfilFuncionario;
  unidadeId: number;
  senhaHash: string;
}

export interface PropriedadesUsuario {
  id: number;
  nome: string;
  email: string | null;
  matricula: string | null;
  senhaHash: string;
  perfil: EnumPerfil;
  unidadeId: number | null;
  ativo: boolean;
  criadoEm: Date;
  anonimizadoEm: Date | null;
}

type EstadoUsuario = Omit<PropriedadesUsuario, 'id' | 'criadoEm'>;

export const NOME_CLIENTE_ANONIMIZADO = 'Cliente anonimizado';

export function normalizarEmail(email: string): string {
  return email.trim().toLowerCase();
}

export class Usuario {
  private constructor(
    private estado: EstadoUsuario,
    readonly id?: number,
    readonly criadoEm?: Date,
  ) {}

  static criarCliente(dados: DadosNovoCliente): Usuario {
    return new Usuario({
      nome: dados.nome,
      email: normalizarEmail(dados.email),
      matricula: null,
      senhaHash: dados.senhaHash,
      perfil: EnumPerfil.CLIENTE,
      unidadeId: null,
      ativo: true,
      anonimizadoEm: null,
    });
  }

  static criarFuncionario(dados: DadosNovoFuncionario): Usuario {
    return new Usuario({
      nome: dados.nome,
      email: null,
      matricula: dados.matricula,
      senhaHash: dados.senhaHash,
      perfil: dados.perfil,
      unidadeId: dados.unidadeId,
      ativo: true,
      anonimizadoEm: null,
    });
  }

  static restaurar({ id, criadoEm, ...estado }: PropriedadesUsuario): Usuario {
    return new Usuario(estado, id, criadoEm);
  }

  get nome(): string {
    return this.estado.nome;
  }

  get email(): string | null {
    return this.estado.email;
  }

  get matricula(): string | null {
    return this.estado.matricula;
  }

  get senhaHash(): string {
    return this.estado.senhaHash;
  }

  get perfil(): EnumPerfil {
    return this.estado.perfil;
  }

  get unidadeId(): number | null {
    return this.estado.unidadeId;
  }

  get ativo(): boolean {
    return this.estado.ativo;
  }

  get anonimizadoEm(): Date | null {
    return this.estado.anonimizadoEm;
  }

  ehFuncionario(): boolean {
    return ehPerfilFuncionario(this.estado.perfil);
  }

  alterarAtivo(ativo: boolean): void {
    this.estado.ativo = ativo;
  }

  trocarSenhaHash(senhaHash: string): void {
    this.estado.senhaHash = senhaHash;
  }

  anonimizar(senhaHashDescartavel: string): void {
    this.estado.nome = NOME_CLIENTE_ANONIMIZADO;
    this.estado.email = null;
    this.estado.senhaHash = senhaHashDescartavel;
    this.estado.ativo = false;
    this.estado.anonimizadoEm = new Date();
  }

  paraAutenticado(): UsuarioAutenticado {
    return {
      id: this.id!,
      perfil: this.estado.perfil,
      unidadeId: this.estado.unidadeId,
    };
  }
}
