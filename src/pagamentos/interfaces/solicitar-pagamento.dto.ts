import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty } from 'class-validator';
import { IdObrigatorio } from '../../shared/interfaces/validacao/id.decorator';
import type { DadosSolicitacaoPagamento } from '../app/solicitar-pagamento.use-case';
import { EnumFormaPagamento, FORMAS_PAGAMENTO } from '../domain/pagamento';

export class SolicitarPagamentoDto {
  @ApiProperty({ example: 1 })
  @IdObrigatorio('pedidoId')
  pedidoId!: number;

  @ApiProperty({ enum: FORMAS_PAGAMENTO, example: EnumFormaPagamento.PIX })
  @IsIn(FORMAS_PAGAMENTO, {
    message: 'formaPagamento deve ser PIX, CARTAO_CREDITO, CARTAO_DEBITO ou VOUCHER_PAT',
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
