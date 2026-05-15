import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcrypt';
import type { Response } from 'express';

/* eslint-disable @typescript-eslint/unbound-method */
jest.mock('bcrypt');

const mockUser = {
  id: 'user-1',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  password: '$2b$12$hashedpasswordvalue',
  createdAt: new Date(),
};

describe('AuthService', () => {
  let authService: AuthService;
  let usersService: jest.Mocked<UsersService>;
  let jwtService: jest.Mocked<JwtService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: {
            findByEmail: jest.fn(),
            findById: jest.fn(),
            create: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn().mockReturnValue('mock.jwt.token'),
          },
        },
      ],
    }).compile();

    authService = module.get<AuthService>(AuthService);
    usersService = module.get(UsersService);
    jwtService = module.get(JwtService);

    jest.clearAllMocks();
  });

  describe('validateUser', () => {
    it('returns null when the user does not exist', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      const result = await authService.validateUser(
        'ghost@example.com',
        'anything',
      );

      expect(result).toBeNull();
    });

    it('still calls bcrypt.compare when the user is not found (timing attack mitigation)', async () => {
      usersService.findByEmail.mockResolvedValue(null);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await authService.validateUser('ghost@example.com', 'anything');

      expect(bcrypt.compare).toHaveBeenCalledTimes(1);
    });

    it('returns null when the password is wrong', async () => {
      usersService.findByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      const result = await authService.validateUser(
        'ada@example.com',
        'wrongpassword',
      );

      expect(result).toBeNull();
    });

    it('returns the user without the password field when credentials are valid', async () => {
      usersService.findByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await authService.validateUser(
        'ada@example.com',
        'correctpassword',
      );

      expect(result).not.toBeNull();
      expect(result).not.toHaveProperty('password');
      expect(result).toMatchObject({
        id: 'user-1',
        name: 'Ada Lovelace',
        email: 'ada@example.com',
      });
    });
  });

  describe('register', () => {
    it('hashes the password before passing it to UsersService', async () => {
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$12$newhash');
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { password: _pw, ...userWithoutPassword } = mockUser;
      usersService.create.mockResolvedValue(userWithoutPassword);

      await authService.register({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'plainpassword',
      });

      // Verify bcrypt.hash was called with the correct cost factor
      expect(bcrypt.hash).toHaveBeenCalledWith('plainpassword', 12);

      // Verify the hashed password (not the plain one) was sent to the database
      expect(usersService.create).toHaveBeenCalledWith({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: '$2b$12$newhash',
      });
    });

    it('returns the created user', async () => {
      (bcrypt.hash as jest.Mock).mockResolvedValue('$2b$12$newhash');
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { password: _pw, ...userWithoutPassword } = mockUser;
      usersService.create.mockResolvedValue(userWithoutPassword);

      const result = await authService.register({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'plainpassword',
      });

      expect(result).toMatchObject({ id: 'user-1', email: 'ada@example.com' });
    });
  });

  describe('login', () => {
    it('sets an httpOnly cookie on the response object', () => {
      const mockRes = { cookie: jest.fn() } as unknown as Response;

      authService.login({ id: 'user-1', email: 'ada@example.com' }, mockRes);

      expect(mockRes.cookie).toHaveBeenCalledWith(
        'token',
        'mock.jwt.token',
        expect.objectContaining({
          httpOnly: true,
          sameSite: 'lax',
          path: '/',
        }),
      );
    });

    it('signs the JWT with the correct payload', () => {
      const mockRes = { cookie: jest.fn() } as unknown as Response;

      authService.login({ id: 'user-1', email: 'ada@example.com' }, mockRes);

      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: 'user-1',
        email: 'ada@example.com',
      });
    });

    it('returns the user passed in', () => {
      const mockRes = { cookie: jest.fn() } as unknown as Response;
      const user = { id: 'user-1', email: 'ada@example.com' };

      const result = authService.login(user, mockRes);

      expect(result).toEqual(user);
    });
  });
});
