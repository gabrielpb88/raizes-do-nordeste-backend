import { ApiProperty } from '@nestjs/swagger';
import type { Perfil } from '../../shared/domain/perfil';
import { PERFIS } from '../../shared/domain/perfil';
import { Usuario } from '../domain/usuario';

export class UsuarioDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'Maria da Silva' })
  nome!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'maria@email.com.br',
    description: 'Preenchido para CLIENTE e ADMIN',
  })
  email!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'Quatro dígitos, preenchida para ATENDENTE, COZINHA e GERENTE',
  })
  matricula!: string | null;

  @ApiProperty({ enum: PERFIS, example: 'CLIENTE' })
  perfil!: Perfil;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: null,
    description: 'Unidade do funcionário',
  })
  unidadeId!: number | null;

  @ApiProperty({ example: true })
  ativo!: boolean;

  @ApiProperty({ example: '2026-12-12T18:00:00.000Z' })
  criadoEm!: string;

  static deUsuario(usuario: Usuario): UsuarioDto {
    return {
      id: usuario.id!,
      nome: usuario.nome,
      email: usuario.email,
      matricula: usuario.matricula,
      perfil: usuario.perfil,
      unidadeId: usuario.unidadeId,
      ativo: usuario.ativo,
      criadoEm: usuario.criadoEm!.toISOString(),
    };
  }
}

export class FuncionariosPaginadosDto {
  @ApiProperty({ type: [UsuarioDto] })
  itens!: UsuarioDto[];

  @ApiProperty({ example: 1 })
  pagina!: number;

  @ApiProperty({ example: 20 })
  limite!: number;

  @ApiProperty({ example: 2 })
  total!: number;

  @ApiProperty({ example: 1 })
  totalPaginas!: number;
}
