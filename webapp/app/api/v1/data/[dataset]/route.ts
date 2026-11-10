import { route } from '@/lib/api/v1/server/auth';
import { readDataset } from '@/lib/api/v1/server/data';

type Ctx = { params: Promise<{ dataset: string }> };

export const GET = route<Ctx>(async (caller, request, { params }) =>
  readDataset(caller, (await params).dataset, new URL(request.url).searchParams)
);
