import { Categoria as RegistroCategoria } from '../../shared/infra/prisma/gerado/client';
import { Categoria } from '../domain/categoria';

export function toDomain(registro: RegistroCategoria): Categoria {
  return Categoria.restaurar({
    id: registro.id,
    nome: registro.nome,
    ativo: registro.ativo,
  });
}

export function toPersistence(categoria: Categoria) {
  return {
    nome: categoria.nome,
    ativo: categoria.ativo,
  };
}
