import { Usuario as RegistroUsuario } from '../../shared/infra/prisma/gerado/client';
import { Usuario } from '../domain/usuario';

export function toDomain(registro: RegistroUsuario): Usuario {
  return Usuario.restaurar({
    id: registro.id,
    nome: registro.nome,
    email: registro.email,
    matricula: registro.matricula,
    senhaHash: registro.senhaHash,
    perfil: registro.perfil,
    unidadeId: registro.unidadeId,
    ativo: registro.ativo,
    criadoEm: registro.criadoEm,
    anonimizadoEm: registro.anonimizadoEm,
  });
}

export function toPersistence(usuario: Usuario) {
  return {
    nome: usuario.nome,
    email: usuario.email,
    matricula: usuario.matricula,
    senhaHash: usuario.senhaHash,
    perfil: usuario.perfil,
    unidadeId: usuario.unidadeId,
    ativo: usuario.ativo,
    anonimizadoEm: usuario.anonimizadoEm,
  };
}
