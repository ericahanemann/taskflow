import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException } from '@nestjs/common';
import { UsersService } from './users.service';
import { PrismaService } from '../../prisma/prisma.service';

// Mock PrismaService to avoid hitting the real database in unit tests.
// The mock mirrors the shape of prisma.user.* methods we use.
const mockPrisma = {
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
};

describe('UsersService', () => {
  let usersService: UsersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();

    usersService = module.get<UsersService>(UsersService);
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('throws ConflictException when the email is already registered', async () => {
      // Simulate an existing user in the database
      mockPrisma.user.findUnique.mockResolvedValue({
        id: '1',
        email: 'ada@example.com',
      });

      await expect(
        usersService.create({
          name: 'Ada',
          email: 'ada@example.com',
          password: '$2b$12$alreadyhashed',
        }),
      ).rejects.toThrow(ConflictException);

      // create should never be called if the email exists
      expect(mockPrisma.user.create).not.toHaveBeenCalled();
    });

    it('returns the created user without the password field', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      // Simulate what Prisma returns with omit: { password: true }
      mockPrisma.user.create.mockResolvedValue({
        id: 'user-1',
        name: 'Ada',
        email: 'ada@example.com',
        createdAt: new Date(),
      });

      const result = await usersService.create({
        name: 'Ada',
        email: 'ada@example.com',
        password: '$2b$12$hashed',
      });

      expect(result).not.toHaveProperty('password');
      expect(result).toMatchObject({ id: 'user-1', email: 'ada@example.com' });
    });

    it('explicitly requests password omission from Prisma on create', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue({
        id: 'user-1',
        name: 'Ada',
        email: 'ada@example.com',
        createdAt: new Date(),
      });

      await usersService.create({
        name: 'Ada',
        email: 'ada@example.com',
        password: '$2b$12$hashed',
      });

      // Verify Prisma is called with omit password
      expect(mockPrisma.user.create).toHaveBeenCalledWith({
        data: {
          name: 'Ada',
          email: 'ada@example.com',
          password: '$2b$12$hashed',
        },
        omit: { password: true },
      });
    });

    it('maps Prisma unique constraint violation to ConflictException', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      // Simulate a race condition
      const prismaError: Error & { code?: string } = new Error(
        'Unique constraint failed',
      );
      prismaError.code = 'P2002'; // Prisma's unique constraint error code
      mockPrisma.user.create.mockRejectedValue(prismaError);

      await expect(
        usersService.create({
          name: 'Ada',
          email: 'ada@example.com',
          password: '$2b$12$hashed',
        }),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findById', () => {
    it('returns null for a non-existent user', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const result = await usersService.findById('nonexistent-id');

      expect(result).toBeNull();
    });

    it('returns an existing user without the password field', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        name: 'Ada',
        email: 'ada@example.com',
        createdAt: new Date(),
      });

      const result = await usersService.findById('user-1');

      expect(result).toMatchObject({
        id: 'user-1',
        email: 'ada@example.com',
      });
      expect(result).not.toHaveProperty('password');
    });

    it('explicitly requests password omission from Prisma', async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'ada@example.com',
        createdAt: new Date(),
      });

      await usersService.findById('user-1');

      // Verify Prisma is called with omit password
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        omit: { password: true },
      });
    });
  });

  describe('findByEmail', () => {
    it('returns the user including the password field (required for auth comparison)', async () => {
      // findByEmail intentionally returns the hash — AuthService needs it for bcrypt.compare.
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 'user-1',
        email: 'ada@example.com',
        password: '$2b$12$hashedvalue',
        createdAt: new Date(),
      });

      const result = await usersService.findByEmail('ada@example.com');

      expect(result).toHaveProperty('password');
    });
  });
});
