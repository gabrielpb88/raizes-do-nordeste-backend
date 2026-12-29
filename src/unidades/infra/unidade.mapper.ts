import { EnumUf } from '../../shared/domain/uf';
import { Unidade as RegistroUnidade } from '../../shared/infra/prisma/gerado/client';
import { Unidade } from '../domain/unidade';

export function toDomain(registro: RegistroUnidade): Unidade {
  return Unidade.restaurar({
    id: registro.id,
    nome: registro.nome,
    endereco: registro.endereco,
    cidade: registro.cidade,
    uf: registro.uf as EnumUf,
    horarioFuncionamento: registro.horarioFuncionamento,
    situacao: registro.situacao,
    criadoEm: registro.criadoEm,
  });
}

export function toPersistence(unidade: Unidade) {
  return {
    nome: unidade.nome,
    endereco: unidade.endereco,
    cidade: unidade.cidade,
    uf: unidade.uf,
    horarioFuncionamento: unidade.horarioFuncionamento,
    situacao: unidade.situacao,
  };
}
