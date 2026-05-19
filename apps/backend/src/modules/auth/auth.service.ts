import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import * as bcrypt from 'bcrypt';
import { Response } from 'express';

const BCRYPT_ROUNDS = 12;

/**
 * @service AuthService
 * @description Manages user authentication: validates credentials with bcrypt, generates JWT tokens, and sets httpOnly cookies.
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Returns the user (without password) if credentials are valid, null otherwise.
   * This is the ONLY place in the entire app that reads the password hash.
   */
  async validateUser(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);

    if (!user) {
      // Called when the email is not found. We still call bcrypt.compare to mitigate timing attacks.
      await bcrypt.compare(
        password,
        '$2b$12$invalidhashpaddingtomatchbcryptlen',
      );
      return null;
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return null;
    }

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { password: _, ...safeUser } = user;
    return safeUser;
  }

  /**
   * Generates the JWT and sets it as an httpOnly cookie.
   */
  login(user: { id: string; email: string }, res: Response) {
    const payload = { sub: user.id, email: user.email };
    const token = this.jwtService.sign(payload);

    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return user;
  }

  /**
   * Creates a new user account.
   */
  async register(dto: RegisterDto) {
    const hashedPassword = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    const user = await this.usersService.create({
      name: dto.name,
      email: dto.email,
      password: hashedPassword,
    });

    return user;
  }
}
