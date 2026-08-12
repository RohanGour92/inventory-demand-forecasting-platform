import type { Request } from 'express';

export type Role = 'ADMIN' | 'MANAGER' | 'VIEWER';
export interface AuthUser { id: number; email: string; role: Role; }
export interface AuthRequest extends Request { user?: AuthUser; }
