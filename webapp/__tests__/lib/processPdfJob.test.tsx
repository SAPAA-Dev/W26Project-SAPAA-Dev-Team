import { processPdfJob } from '@/lib/pdf/processPdfJob';
import { renderToBuffer } from '@react-pdf/renderer';
import { fetchReportData } from '@/lib/pdf/pdfDataFetcher';

const mockFrom = jest.fn();
jest.mock('@/utils/supabase/server', () => ({
  createServerSupabase: () => ({ from: mockFrom }),
}));

jest.mock('@react-pdf/renderer', () => ({
  renderToBuffer: jest.fn(),
}));

jest.mock('@/lib/pdf/inspectionReport', () => ({
  InspectionReportDocument: jest.fn(),
}));

jest.mock('@/lib/pdf/pdfDataFetcher', () => ({
  fetchReportData: jest.fn(),
}));

const mockS3Send = jest.fn();
jest.mock('@aws-sdk/client-s3', () => ({
  S3Client: jest.fn().mockImplementation(() => ({
    get send() {
      return mockS3Send;
    },
  })),
  PutObjectCommand: jest.fn().mockImplementation((input) => ({ input })),
}));

describe('processPdfJob', () => {
  const mockSelect = jest.fn();
  const mockUpdate = jest.fn();
  const mockWriteResult = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    mockWriteResult.mockReset().mockResolvedValue({ data: { id: 'job-123' }, error: null });
    jest.spyOn(console, 'error').mockImplementation(() => {});

    mockFrom.mockReturnValue({
      select: () => ({
        eq: () => ({
          single: mockSelect,
        }),
      }),
      update: (fields: unknown) => {
        mockUpdate(fields);
        const builder: Record<string, jest.Mock> = {};
        for (const method of ['eq', 'in', 'select']) builder[method] = jest.fn(() => builder);
        builder.maybeSingle = mockWriteResult;
        return builder;
      },
    });

    mockSelect.mockResolvedValue({
      data: {
        id: 'job-123',
        created_by: 'user-1',
        request_payload: { mode: 'site', siteName: 'Elk Island', options: {} },
      },
      error: null,
    });

    (fetchReportData as jest.Mock).mockResolvedValue({
      sites: [],
      generatedAt: new Date().toISOString(),
      options: {},
    });
    (renderToBuffer as jest.Mock).mockResolvedValue(Buffer.from('fake-pdf'));
    mockS3Send.mockResolvedValue({});
  });

  it('(7.0.6 AT1, AT4) marks the job processing, then complete, on success', async () => {
    await processPdfJob('job-123');

    expect(mockUpdate).toHaveBeenCalledWith({ status: 'processing' });
    expect(mockS3Send).toHaveBeenCalled();
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'complete', storage_path: expect.any(String) })
    );
    expect(new Set(mockFrom.mock.calls.map(([table]) => table))).toEqual(new Set(['S26_pdf_jobs']));
  });

  it('(F006 AT2) marks the job failed before rendering if the report data cannot be loaded', async () => {
    (fetchReportData as jest.Mock).mockRejectedValue(new Error('DB error'));

    await expect(processPdfJob('job-123')).rejects.toThrow('DB error');

    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'failed', error: 'The export failed while reading the reports. Try again.' })
    );
    expect(renderToBuffer).not.toHaveBeenCalled();
    expect(mockS3Send).not.toHaveBeenCalled();
  });

  it('throws and marks the job failed if S3 upload fails', async () => {
    mockS3Send.mockRejectedValue(new Error('S3 upload failed'));

    await expect(processPdfJob('job-123')).rejects.toThrow('S3 upload failed');

    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'failed', error: 'The export failed while saving the PDF file. Try again.' })
    );
  });

  it('US 7.0.6 AT4: a failed export of 51 reports only marks its job failed', async () => {
    const responses = Array.from({ length: 51 }, (_, i) => ({ id: i + 1, answers: [] }));
    (fetchReportData as jest.Mock).mockResolvedValue({
      sites: [{ siteName: 'Elk Island', county: null, responses }],
      generatedAt: new Date().toISOString(),
      options: {},
    });
    (renderToBuffer as jest.Mock).mockRejectedValue(new Error('Render failed'));

    await expect(processPdfJob('job-123')).rejects.toThrow('Render failed');

    expect(mockUpdate).toHaveBeenLastCalledWith({ status: 'failed', error: 'The export failed while making the PDF. Try again.' });
    expect(mockS3Send).not.toHaveBeenCalled();
    // Only the job row is written; no stored report is touched.
    expect(new Set(mockFrom.mock.calls.map(([table]) => table))).toEqual(new Set(['S26_pdf_jobs']));
  });

  it('throws if the job itself is not found', async () => {
    mockSelect.mockResolvedValue({ data: null, error: { message: 'not found' } });

    await expect(processPdfJob('missing-job')).rejects.toThrow('Job not found');
  });

  it.each([0, 1])('(7.0.6 AT4; #358) detects a failed status write at step %i', async (step) => {
    const failure = { message: 'private database details' };
    if (step === 1) mockWriteResult.mockResolvedValueOnce({ data: { id: 'job-123' }, error: null });
    mockWriteResult.mockResolvedValueOnce({ data: null, error: failure });
    await expect(processPdfJob('job-123')).rejects.toEqual(failure);
    expect(mockUpdate).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'failed' }));
    expect(JSON.stringify(mockUpdate.mock.calls)).not.toContain(failure.message);
    if (step === 0) expect(fetchReportData).not.toHaveBeenCalled();
  });

  it('(7.0.6 AT4; #358) reports failure when the failure status cannot be saved', async () => {
    (renderToBuffer as jest.Mock).mockRejectedValueOnce(new Error('render failed'));
    mockWriteResult.mockResolvedValueOnce({ data: { id: 'job-123' }, error: null });
    const failure = { message: 'database unavailable' };
    mockWriteResult.mockResolvedValueOnce({ data: null, error: failure });
    await expect(processPdfJob('job-123')).rejects.toEqual(failure);
    expect(console.error).toHaveBeenCalledWith('PDF job failure status could not be saved', { jobId: 'job-123', error: failure });
  });

  it('(7.0.6 AT1; #358) does not run a job that another worker has claimed', async () => {
    mockWriteResult.mockResolvedValueOnce({ data: null, error: null });
    await processPdfJob('job-123');
    expect(fetchReportData).not.toHaveBeenCalled();
    expect(mockS3Send).not.toHaveBeenCalled();
  });
});
