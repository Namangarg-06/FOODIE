import { UserRole } from '@biteroute/db';

export interface AuthUser {
  id: string;
  role: UserRole;
  email: string | null;
  phone: string | null;
}
