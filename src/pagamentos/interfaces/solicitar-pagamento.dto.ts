import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { IdObrigatorio } from '../../shared/interfaces/validacao/id.decorator';
import { listarValores } from '../../shared/interfaces/validacao/listar-valores';
import type { DadosSolicitacaoPagamento } from '../app/solicitar-pagamento.use-case';
import { EnumFormaPagamento } from '../domain/pagamento';

export class SolicitarPagamentoDto {
  @ApiProperty({ example: 1 })
  @IdObrigatorio('pedidoId')
  pedidoId!: number;

  @ApiProperty({ enum: EnumFormaPagamento, example: EnumFormaPagamento.PIX })
  @IsEnum(EnumFormaPagamento, {
    message: `formaPagamento deve ser ${listarValores(EnumFormaPagamento)}`,
  })
  @IsNotEmpty({ message: 'formaPagamento é obrigatória' })
  formaPagamento!: EnumFormaPagamento;

  paraDadosSolicitacao(): DadosSolicitacaoPagamento {
    return {
      pedidoId: this.pedidoId,
      formaPagamento: this.formaPagamento,
    };
  }
}
