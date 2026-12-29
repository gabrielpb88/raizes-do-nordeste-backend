import { ApiProperty } from '@nestjs/swagger';
import { Consentimento, EnumFinalidadeConsentimento } from '../domain/consentimento.repository';

export class ConsentimentoDto {
  @ApiProperty({ enum: EnumFinalidadeConsentimento, example: EnumFinalidadeConsentimento.FIDELIDADE })
  finalidade!: EnumFinalidadeConsentimento;

  @ApiProperty({ example: '2026-12-28T12:00:00.000Z' })
  concedidoEm!: string;

  @ApiProperty({ type: String, nullable: true, example: '2026-12-29T09:30:00.000Z' })
  revogadoEm!: string | null;

  static deConsentimento(consentimento: Consentimento): ConsentimentoDto {
    return {
      finalidade: consentimento.finalidade,
      concedidoEm: consentimento.concedidoEm.toISOString(),
      revogadoEm: consentimento.revogadoEm?.toISOString() ?? null,
    };
  }
}
