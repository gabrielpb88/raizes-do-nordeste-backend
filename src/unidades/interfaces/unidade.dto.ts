import { ApiProperty } from '@nestjs/swagger';
import type { Uf } from '../../shared/domain/uf';
import { UFS } from '../../shared/domain/uf';
import type { SituacaoUnidade } from '../domain/unidade';
import { SITUACOES_UNIDADE, Unidade } from '../domain/unidade';

export class UnidadeDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'Raízes do Nordeste - Boa Viagem' })
  nome!: string;

  @ApiProperty({ example: 'Av. Boa Viagem, 1000' })
  endereco!: string;

  @ApiProperty({ example: 'Recife' })
  cidade!: string;

  @ApiProperty({ example: 'PE', enum: UFS })
  uf!: Uf;

  @ApiProperty({ example: 'Seg a Sex 7h-20h; Sáb 8h-14h' })
  horarioFuncionamento!: string;

  @ApiProperty({ enum: SITUACOES_UNIDADE, example: 'ABERTA' })
  situacao!: SituacaoUnidade;

  @ApiProperty({ example: '2026-12-12T18:00:00.000Z' })
  criadoEm!: string;

  static deUnidade(unidade: Unidade): UnidadeDto {
    return {
      id: unidade.id!,
      nome: unidade.nome,
      endereco: unidade.endereco,
      cidade: unidade.cidade,
      uf: unidade.uf,
      horarioFuncionamento: unidade.horarioFuncionamento,
      situacao: unidade.situacao,
      criadoEm: unidade.criadoEm!.toISOString(),
    };
  }
}

export class UnidadesPaginadasDto {
  @ApiProperty({ type: [UnidadeDto] })
  itens!: UnidadeDto[];

  @ApiProperty({ example: 1 })
  pagina!: number;

  @ApiProperty({ example: 20 })
  limite!: number;

  @ApiProperty({ example: 3 })
  total!: number;

  @ApiProperty({ example: 1 })
  totalPaginas!: number;
}
