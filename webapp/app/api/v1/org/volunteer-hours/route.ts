import { route } from '@/lib/api/v1/server/auth';
import { volunteerHours } from '@/lib/api/v1/server/volunteerHours';

export const GET = route((caller, request) => volunteerHours(caller, request));
