import { ApiProperty } from '@nestjs/swagger';
import { EnumCanalPedido } from '../../../pedidos/domain/pedido';
import type { DadosAuditados } from '../../domain/registro-auditoria';
import {
  ACOES_AUDITORIA,
  ENTIDADES_AUDITADAS,
  EnumAcaoAuditoria,
  EnumEntidadeAuditada,
  RegistroAuditoria,
} from '../../domain/registro-auditoria';

export class RegistroAuditoriaDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({
    example: 7,
    nullable: true,
    type: Number,
    description: 'Usuário que fez a requisição; null quando foi feita sem login (TOTEM)',
  })
  usuarioId!: number | null;

  @ApiProperty({ enum: ACOES_AUDITORIA, example: EnumAcaoAuditoria.PEDIDO_CRIADO })
  acao!: EnumAcaoAuditoria;

  @ApiProperty({ enum: ENTIDADES_AUDITADAS, example: EnumEntidadeAuditada.PEDIDO })
  entidade!: EnumEntidadeAuditada;

  @ApiProperty({ example: '42', description: 'Id do registro afetado' })
  entidadeId!: string;

  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    nullable: true,
    description: 'Resumo da ação, sem dados pessoais',
    example: {
      unidadeId: 1,
      canalPedido: EnumCanalPedido.APP,
      itens: [{ produtoId: 3, quantidade: 2 }],
      totalEmCentavos: 2980,
    },
  })
  dados!: DadosAuditados | null;

  @ApiProperty({ example: '5f0c2a52-3a8e-4b7e-9d0f-6a1d2b3c4d5e', description: 'X-Request-Id da requisição' })
  requestId!: string;

  @ApiProperty({ example: '2026-12-23T12:00:00.000Z' })
  criadoEm!: string;

  static deRegistro(registro: RegistroAuditoria): RegistroAuditoriaDto {
    return { ...registro, criadoEm: registro.criadoEm.toISOString() };
  }
}

export class RegistrosAuditoriaPaginadosDto {
  @ApiProperty({ type: [RegistroAuditoriaDto] })
  itens!: RegistroAuditoriaDto[];

  @ApiProperty({ example: 1 })
  pagina!: number;

  @ApiProperty({ example: 20 })
  limite!: number;

  @ApiProperty({ example: 3 })
  total!: number;

  @ApiProperty({ example: 1 })
  totalPaginas!: number;
}
