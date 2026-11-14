export default function PdfOpenLink({ jobId, className }: { jobId: string; className: string }) {
  return (
    <a
      href={`/api/pdf/status/${encodeURIComponent(jobId)}?open=1`}
      target="_blank"
      rel="noopener noreferrer"
      className={`${className} focus-visible:outline-2 focus-visible:outline-offset-2`}
    >
      Open PDF (opens in a new tab)
    </a>
  );
}
