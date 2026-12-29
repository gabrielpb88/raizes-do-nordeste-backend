import { ApiProperty } from '@nestjs/swagger';
import { SituacaoContaFidelidade } from '../../fidelidade/domain/conta-fidelidade';
import { formatarCpf } from '../../fidelidade/domain/cpf';
import { descontoDoResgate } from '../../fidelidade/domain/regras-de-pontos';
import { ConsentimentoDto } from '../../fidelidade/interfaces/consentimento.dto';
import { centavosParaReais } from '../../shared/domain/dinheiro';
import { ResumoDeRegistros } from '../../shared/domain/resumo-de-registros';
import { DadosPessoaisDoTitular } from '../app/consultar-dados-pessoais.use-case';
import { UsuarioDto } from './usuario.dto';

export class FidelidadeDoTitularDto {
  @ApiProperty({ example: '529.982.247-25', description: 'CPF completo, só para o próprio titular' })
  cpf!: string;

  @ApiProperty({ example: 120 })
  saldoPontos!: number;

  @ApiProperty({ example: 12, description: 'Valor do saldo no resgate, em reais (R$ 0,10 por ponto)' })
  saldoEmReais!: number;

  @ApiProperty({ example: '2026-12-28T12:00:00.000Z' })
  aderiuEm!: string;

  @ApiProperty({ example: true, description: 'false depois da revogação do consentimento FIDELIDADE' })
  ativa!: boolean;

  static deSituacao({ conta, ativa }: SituacaoContaFidelidade): FidelidadeDoTitularDto {
    return {
      cpf: formatarCpf(conta.cpf),
      saldoPontos: conta.saldoPontos,
      saldoEmReais: centavosParaReais(descontoDoResgate(conta.saldoPontos)),
      aderiuEm: conta.aderiuEm.toISOString(),
      ativa,
    };
  }
}

export class ResumoDeRegistrosDto {
  @ApiProperty({ example: 3 })
  total!: number;

  @ApiProperty({ type: String, nullable: true, example: '2026-12-20T12:00:00.000Z' })
  primeiroEm!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '2026-12-28T12:00:00.000Z' })
  ultimoEm!: string | null;

  static deResumo(resumo: ResumoDeRegistros): ResumoDeRegistrosDto {
    return {
      total: resumo.total,
      primeiroEm: resumo.primeiroEm?.toISOString() ?? null,
      ultimoEm: resumo.ultimoEm?.toISOString() ?? null,
    };
  }
}

export class DadosPessoaisDto {
  @ApiProperty({ type: UsuarioDto, description: 'Dados cadastrais, sem a senha' })
  usuario!: UsuarioDto;

  @ApiProperty({
    type: FidelidadeDoTitularDto,
    nullable: true,
    description: 'Conta de fidelidade; null para quem não aderiu',
  })
  fidelidade!: FidelidadeDoTitularDto | null;

  @ApiProperty({
    type: [ConsentimentoDto],
    description: 'Todos os consentimentos, inclusive os revogados, do mais antigo para o mais recente',
  })
  consentimentos!: ConsentimentoDto[];

  @ApiProperty({
    type: ResumoDeRegistrosDto,
    description: 'Pedidos feitos como cliente; a lista fica em GET /pedidos',
  })
  pedidos!: ResumoDeRegistrosDto;

  @ApiProperty({
    type: ResumoDeRegistrosDto,
    description: 'Movimentos de pontos; a lista fica em GET /fidelidade/movimentos',
  })
  movimentosPontos!: ResumoDeRegistrosDto;

  static deDados({ usuario, fidelidade, pedidos }: DadosPessoaisDoTitular): DadosPessoaisDto {
    return {
      usuario: UsuarioDto.deUsuario(usuario),
      fidelidade: fidelidade.conta ? FidelidadeDoTitularDto.deSituacao(fidelidade.conta) : null,
      consentimentos: fidelidade.consentimentos.map((consentimento) => ConsentimentoDto.deConsentimento(consentimento)),
      pedidos: ResumoDeRegistrosDto.deResumo(pedidos),
      movimentosPontos: ResumoDeRegistrosDto.deResumo(fidelidade.movimentos),
    };
  }
}
