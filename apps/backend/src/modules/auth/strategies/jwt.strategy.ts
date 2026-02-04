import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable } from '@nestjs/common';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor() {
        const jwtSecret = process.env.JWT_SECRET;

        if (!jwtSecret) {
        console.error('ALERTA: JWT_SECRET no llegó a la Estrategia en Docker');
        }

        super({
        jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
        ignoreExpiration: false,
        secretOrKey: jwtSecret as string,
        });
    }

    async validate(payload: any) {
        return { 
        userId: payload.sub, 
        email: payload.email, 
        role: payload.role 
        };
    }
}