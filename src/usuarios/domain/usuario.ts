import {
  ehPerfilFuncionario,
  Perfil,
  PerfilFuncionario,
} from '../../shared/domain/perfil';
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
  perfil: Perfil;
  unidadeId: number | null;
  ativo: boolean;
  criadoEm: Date;
}

type EstadoUsuario = Omit<PropriedadesUsuario, 'id' | 'criadoEm'>;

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
      perfil: 'CLIENTE',
      unidadeId: null,
      ativo: true,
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

  get perfil(): Perfil {
    return this.estado.perfil;
  }

  get unidadeId(): number | null {
    return this.estado.unidadeId;
  }

  get ativo(): boolean {
    return this.estado.ativo;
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

  paraAutenticado(): UsuarioAutenticado {
    return {
      id: this.id!,
      perfil: this.estado.perfil,
      unidadeId: this.estado.unidadeId,
    };
  }
}
