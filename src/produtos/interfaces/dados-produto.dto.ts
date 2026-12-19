import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsNumber,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { reaisParaCentavos } from '../../shared/domain/dinheiro';
import { IdObrigatorio } from '../../shared/interfaces/validacao/id.decorator';
import { Trim } from '../../shared/interfaces/validacao/transforms';
import { DadosCadastraisProduto } from '../domain/produto';

export const PRECO_MAXIMO = 99999999.99;

export class DadosProdutoDto {
  @ApiProperty({ example: 1 })
  @IdObrigatorio('categoriaId')
  categoriaId!: number;

  @ApiProperty({ example: 'Cuscuz com queijo coalho', maxLength: 100 })
  @Trim()
  @MaxLength(100, { message: 'nome deve ter no máximo 100 caracteres' })
  @IsString({ message: 'nome deve ser um texto' })
  @IsNotEmpty({ message: 'nome é obrigatório' })
  nome!: string;

  @ApiProperty({
    example: 'Cuscuz de milho com queijo coalho na chapa e manteiga da terra.',
    maxLength: 500,
  })
  @Trim()
  @MaxLength(500, { message: 'descricao deve ter no máximo 500 caracteres' })
  @IsString({ message: 'descricao deve ser um texto' })
  @IsNotEmpty({ message: 'descricao é obrigatória' })
  descricao!: string;

  @ApiProperty({
    example: 14.9,
    minimum: 0.01,
    maximum: PRECO_MAXIMO,
    description: 'Preço único na rede, em reais, com até duas casas decimais',
  })
  @Max(PRECO_MAXIMO, { message: `preco deve ser no máximo ${PRECO_MAXIMO}` })
  @Min(0.01, { message: 'preco deve ser maior que zero' })
  @IsNumber(
    { maxDecimalPlaces: 2, allowNaN: false, allowInfinity: false },
    { message: 'preco deve ser um número com até duas casas decimais' },
  )
  @IsNotEmpty({ message: 'preco é obrigatório' })
  preco!: number;

  paraDadosCadastrais(): DadosCadastraisProduto {
    return {
      categoriaId: this.categoriaId,
      nome: this.nome,
      descricao: this.descricao,
      precoEmCentavos: reaisParaCentavos(this.preco),
    };
  }
}
