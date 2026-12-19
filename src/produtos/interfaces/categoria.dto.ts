import { ApiProperty } from '@nestjs/swagger';
import { Categoria } from '../domain/categoria';

export class CategoriaDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'Cuscuz' })
  nome!: string;

  @ApiProperty({
    example: true,
    description:
      'Categoria inativa não recebe produtos, e os produtos dela saem do cardápio.',
  })
  ativo!: boolean;

  static deCategoria(categoria: Categoria): CategoriaDto {
    return {
      id: categoria.id!,
      nome: categoria.nome,
      ativo: categoria.ativo,
    };
  }
}

export class CategoriasPaginadasDto {
  @ApiProperty({ type: [CategoriaDto] })
  itens!: CategoriaDto[];

  @ApiProperty({ example: 1 })
  pagina!: number;

  @ApiProperty({ example: 20 })
  limite!: number;

  @ApiProperty({ example: 6 })
  total!: number;

  @ApiProperty({ example: 1 })
  totalPaginas!: number;
}
