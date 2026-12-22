import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from '../prisma/prisma.service';
import { UserProfileDto } from '@slotwise/contracts';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly prisma: PrismaService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: process.env.JWT_SECRET || 'super-secure-jwt-secret-key-slotwise-production-ready',
    });
  }

  async validate(payload: { sub: string; email: string; role: string; businessId?: string }): Promise<UserProfileDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: payload.sub },
    });

    if (!user) {
      throw new UnauthorizedException('User account no longer exists');
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role as any,
      businessId: user.businessId || undefined,
      createdAt: user.createdAt.toISOString(),
    };
  }
}

