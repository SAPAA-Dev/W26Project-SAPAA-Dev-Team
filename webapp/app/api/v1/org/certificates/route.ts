import { certificateRoute, listCertificateReviews } from '@/lib/api/v1/server/certificates';

export const GET = certificateRoute(async (caller) => listCertificateReviews(caller));
