import { certificateRoute, listCertificateOptions } from '@/lib/api/v1/server/certificates';

export const GET = certificateRoute(() => listCertificateOptions());
