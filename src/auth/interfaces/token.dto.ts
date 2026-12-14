import { ApiProperty } from '@nestjs/swagger';
import { TokenEmitido } from '../domain/emissor-token';

export class TokenDto {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  token!: string;

  @ApiProperty({ example: 'Bearer' })
  tipo!: 'Bearer';

  @ApiProperty({ example: '2026-12-12T19:00:00.000Z' })
  expiraEm!: string;

  static deToken({ token, expiraEm }: TokenEmitido): TokenDto {
    return { token, tipo: 'Bearer', expiraEm: expiraEm.toISOString() };
  }
}
