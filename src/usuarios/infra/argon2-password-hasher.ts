import { Injectable } from '@nestjs/common';
import * as argon2 from 'argon2';
import { PasswordHasher } from '../domain/password-hasher';

@Injectable()
export class Argon2PasswordHasher extends PasswordHasher {
  hash(senha: string): Promise<string> {
    return argon2.hash(senha, { type: argon2.argon2id });
  }

  verify(senha: string, hash: string): Promise<boolean> {
    return argon2.verify(hash, senha);
  }
}
