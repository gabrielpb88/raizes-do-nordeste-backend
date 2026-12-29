import { EnumPerfil } from './perfil';

export interface UsuarioAutenticado {
  id: number;
  perfil: EnumPerfil;
  unidadeId: number | null;
}
