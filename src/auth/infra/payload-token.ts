import { Perfil } from '../../shared/domain/perfil';

export interface PayloadToken {
  sub: number;
  perfil: Perfil;
  unidadeId: number | null;
}
