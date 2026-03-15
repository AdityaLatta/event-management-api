import { UserRepository } from '../users/user.repository';
import { RefreshTokenRepository } from './refreshToken.repository';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { createAuthRouter } from './auth.routes';

// Composition root — wires all auth dependencies
const userRepository = new UserRepository();
const refreshTokenRepository = new RefreshTokenRepository();
const authService = new AuthService(userRepository, refreshTokenRepository);
const authController = new AuthController(authService);

export const authRouter = createAuthRouter(authController);
