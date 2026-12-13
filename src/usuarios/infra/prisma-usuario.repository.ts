import { Injectable } from '@nestjs/common';
import { calcularDeslocamento, Paginacao } from '../../shared/app/paginacao';
import { Prisma } from '../../shared/infra/prisma/gerado/client';
import { PrismaService } from '../../shared/infra/prisma/prisma.service';
import { EmailJaCadastrado } from '../domain/email-ja-cadastrado.error';
import { MatriculaJaCadastrada } from '../domain/matricula-ja-cadastrada.error';
import { normalizarEmail, Usuario } from '../domain/usuario';
import {
  FiltroFuncionarios,
  PaginaUsuarios,
  UsuarioRepository,
} from '../domain/usuario.repository';
import { toDomain, toPersistence } from './usuario.mapper';

function violouUnicidade(erro: unknown, campo: 'email' | 'matricula'): boolean {
  return (
    erro instanceof Prisma.PrismaClientKnownRequestError &&
    erro.code === 'P2002' &&
    JSON.stringify(erro.meta ?? {}).includes(campo)
  );
}

@Injectable()
export class PrismaUsuarioRepository extends UsuarioRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async buscarPorId(id: number): Promise<Usuario | null> {
    const registro = await this.prisma.client.usuario.findUnique({
      where: { id },
    });

    return registro ? toDomain(registro) : null;
  }

  async buscarPorEmail(email: string): Promise<Usuario | null> {
    const registro = await this.prisma.client.usuario.findUnique({
      where: { email: normalizarEmail(email) },
    });

    return registro ? toDomain(registro) : null;
  }

  async buscarPorMatricula(matricula: string): Promise<Usuario | null> {
    const registro = await this.prisma.client.usuario.findUnique({
      where: { matricula },
    });

    return registro ? toDomain(registro) : null;
  }

  async listarFuncionarios(
    filtro: FiltroFuncionarios,
    paginacao: Paginacao,
  ): Promise<PaginaUsuarios> {
    const where: Prisma.UsuarioWhereInput = {
      perfil: { in: [...filtro.perfis] },
      unidadeId: filtro.unidadeId,
      ativo: filtro.ativo,
    };

    const [registros, total] = await Promise.all([
      this.prisma.client.usuario.findMany({
        where,
        orderBy: { id: 'asc' },
        skip: calcularDeslocamento(paginacao),
        take: paginacao.limite,
      }),
      this.prisma.client.usuario.count({ where }),
    ]);

    return { itens: registros.map(toDomain), total };
  }

  async salvar(usuario: Usuario): Promise<Usuario> {
    const dados = toPersistence(usuario);

    try {
      const registro = usuario.id
        ? await this.prisma.client.usuario.update({
            where: { id: usuario.id },
            data: dados,
          })
        : await this.prisma.client.usuario.create({ data: dados });

      return toDomain(registro);
    } catch (erro) {
      if (violouUnicidade(erro, 'email')) {
        throw new EmailJaCadastrado();
      }

      if (violouUnicidade(erro, 'matricula')) {
        throw new MatriculaJaCadastrada();
      }

      throw erro;
    }
  }
}
