import { Perfil } from './perfil';

export interface UsuarioAutenticado {
  id: number;
  perfil: Perfil;
  unidadeId: number | null;
}
