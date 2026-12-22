import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import * as argon2 from 'argon2';
import { UserRole, AuthResponseDto, UserProfileDto } from '@slotwise/contracts';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(
    email: string,
    password: string,
    name: string,
    role: UserRole = UserRole.CUSTOMER,
    businessId?: string,
  ): Promise<AuthResponseDto> {
    const existing = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await argon2.hash(password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
    });

    const user = await this.prisma.user.create({
      data: {
        email: email.toLowerCase(),
        name,
        passwordHash,
        role,
        businessId: businessId || null,
      },
    });

    const profile: UserProfileDto = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as any,
      businessId: user.businessId || undefined,
      createdAt: user.createdAt.toISOString(),
    };

    const token = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
      businessId: user.businessId,
    });

    return { token, user: profile };
  }

  async login(email: string, password: string): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const isValid = await argon2.verify(user.passwordHash, password);
    if (!isValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const profile: UserProfileDto = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as any,
      businessId: user.businessId || undefined,
      createdAt: user.createdAt.toISOString(),
    };

    const token = this.jwtService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
      businessId: user.businessId,
    });

    return { token, user: profile };
  }
}

