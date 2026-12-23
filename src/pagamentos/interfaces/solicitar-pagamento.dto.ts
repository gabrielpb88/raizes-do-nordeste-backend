import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty } from 'class-validator';
import { IdObrigatorio } from '../../shared/interfaces/validacao/id.decorator';
import type { DadosSolicitacaoPagamento } from '../app/solicitar-pagamento.use-case';
import type { FormaPagamento } from '../domain/pagamento';
import { FORMAS_PAGAMENTO } from '../domain/pagamento';

export class SolicitarPagamentoDto {
  @ApiProperty({ example: 1 })
  @IdObrigatorio('pedidoId')
  pedidoId!: number;

  @ApiProperty({ enum: FORMAS_PAGAMENTO, example: 'PIX' })
  @IsIn(FORMAS_PAGAMENTO, {
    message: 'formaPagamento deve ser PIX, CARTAO_CREDITO, CARTAO_DEBITO ou VOUCHER_PAT',
  })
  @IsNotEmpty({ message: 'formaPagamento é obrigatória' })
  formaPagamento!: FormaPagamento;

  paraDadosSolicitacao(): DadosSolicitacaoPagamento {
    return {
      pedidoId: this.pedidoId,
      formaPagamento: this.formaPagamento,
    };
  }
}
