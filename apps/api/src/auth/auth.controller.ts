import { Controller, Post, Body, Get, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './auth.guard';
import { CurrentUser } from './current-user.decorator';
import { UserProfileDto, UserRole } from '@slotwise/contracts';

class RegisterBody {
  email!: string;
  password!: string;
  name!: string;
  role?: UserRole;
  businessId?: string;
}

class LoginBody {
  email!: string;
  password!: string;
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() body: RegisterBody) {
    return this.authService.register(body.email, body.password, body.name, body.role, body.businessId);
  }

  @Post('login')
  async login(@Body() body: LoginBody) {
    return this.authService.login(body.email, body.password);
  }

  @Get('session')
  @UseGuards(JwtAuthGuard)
  async getSession(@CurrentUser() user: UserProfileDto) {
    return { user };
  }
}

