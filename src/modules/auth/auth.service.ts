import bcrypt from 'bcryptjs';
import { UserRepository } from '../users/user.repository';
import { RefreshTokenRepository } from './refreshToken.repository';
import { generateTokenPair, hashToken } from './jwt';
import { AppError } from '../../shared/errors/AppError';
import { logger } from '../../shared/logger';
import { RegisterInput, LoginInput } from './auth.schemas';

interface AuthResult {
  accessToken: string;
  refreshToken: string;
  accessExpiresIn: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  };
}

const BCRYPT_ROUNDS = 12;

export class AuthService {
  constructor(
    private readonly userRepo: UserRepository,
    private readonly refreshTokenRepo: RefreshTokenRepository
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    // Check if user already exists
    const existing = await this.userRepo.findByEmail(input.email);
    if (existing) {
      throw AppError.conflict('A user with this email already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

    // Create user
    const user = await this.userRepo.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: input.role,
    });

    // Generate tokens
    const tokens = generateTokenPair({
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    // Store refresh token hash
    await this.refreshTokenRepo.create({
      userId: user.id,
      tokenHash: tokens.refreshTokenHash,
      expiresAt: tokens.refreshExpiresAt,
    });

    logger.info({ userId: user.id, role: user.role }, 'User registered');

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      accessExpiresIn: tokens.accessExpiresIn,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.userRepo.findByEmail(input.email);

    if (!user) {
      throw AppError.unauthorized('Invalid email or password');
    }

    const passwordValid = await bcrypt.compare(input.password, user.password_hash);
    if (!passwordValid) {
      throw AppError.unauthorized('Invalid email or password');
    }

    // Generate tokens
    const tokens = generateTokenPair({
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    // Store refresh token
    await this.refreshTokenRepo.create({
      userId: user.id,
      tokenHash: tokens.refreshTokenHash,
      expiresAt: tokens.refreshExpiresAt,
    });

    logger.info({ userId: user.id }, 'User logged in');

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      accessExpiresIn: tokens.accessExpiresIn,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }

  async refreshAccessToken(refreshToken: string): Promise<Omit<AuthResult, 'user'>> {
    const tokenHash = hashToken(refreshToken);
    const storedToken = await this.refreshTokenRepo.findValidByHash(tokenHash);

    if (!storedToken) {
      throw AppError.unauthorized('Invalid or expired refresh token');
    }

    const user = await this.userRepo.findById(storedToken.user_id);
    if (!user) {
      throw AppError.unauthorized('User not found');
    }

    // Revoke the old token (token rotation)
    await this.refreshTokenRepo.revoke(storedToken.id);

    // Generate new token pair
    const tokens = generateTokenPair({
      sub: user.id,
      role: user.role,
      email: user.email,
    });

    // Store new refresh token
    await this.refreshTokenRepo.create({
      userId: user.id,
      tokenHash: tokens.refreshTokenHash,
      expiresAt: tokens.refreshExpiresAt,
    });

    logger.info({ userId: user.id }, 'Token refreshed');

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      accessExpiresIn: tokens.accessExpiresIn,
    };
  }

  async logout(refreshToken: string): Promise<void> {
    const tokenHash = hashToken(refreshToken);
    const storedToken = await this.refreshTokenRepo.findValidByHash(tokenHash);

    if (storedToken) {
      await this.refreshTokenRepo.revoke(storedToken.id);
      logger.info({ userId: storedToken.user_id }, 'User logged out');
    }
  }

  async getProfile(userId: string) {
    const user = await this.userRepo.findById(userId);
    if (!user) {
      throw AppError.notFound('User not found');
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.created_at,
    };
  }
}
