import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { AppResponse } from '../../shared/response/AppResponse';

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.register(req.body);
    AppResponse.created({ res, message: 'User registered successfully', data: result });
  };

  login = async (req: Request, res: Response): Promise<void> => {
    const result = await this.authService.login(req.body);
    AppResponse.success({ res, message: 'Login successful', data: result });
  };

  refresh = async (req: Request, res: Response): Promise<void> => {
    const { refreshToken } = req.body;
    const result = await this.authService.refreshAccessToken(refreshToken);
    AppResponse.success({ res, message: 'Token refreshed', data: result });
  };

  logout = async (req: Request, res: Response): Promise<void> => {
    const { refreshToken } = req.body;
    await this.authService.logout(refreshToken);
    AppResponse.success({ res, message: 'Logged out successfully' });
  };

  me = async (req: Request, res: Response): Promise<void> => {
    const profile = await this.authService.getProfile(req.user!.id);
    AppResponse.success({ res, message: 'Profile retrieved', data: profile });
  };
}
