import { EnumPerfil } from '../../shared/domain/perfil';

export interface PayloadToken {
  sub: number;
  perfil: EnumPerfil;
  unidadeId: number | null;
}
