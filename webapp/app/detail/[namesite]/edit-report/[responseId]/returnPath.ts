export interface ReportEditOrigin {
  /** True when the v2 report page opened the editor with ?from=v2. */
  fromV2: boolean;
  responseId: number;
  namesite: string;
  /** The same-app v2 page that opened the editor, with its query flags, for example ?includeInactive=1. */
  returnTo?: string | null;
}

/** Only an app page under /v2/ is accepted, so a crafted link cannot send the editor to another site. */
export function safeReturnTo(value: string | null | undefined): string | null {
  if (!value || !value.startsWith('/v2/')) return null;
  return value;
}

function v2Destination(origin: ReportEditOrigin): string | null {
  const returnTo = safeReturnTo(origin.returnTo);
  if (returnTo) return returnTo;
  if (origin.fromV2 && Number.isInteger(origin.responseId) && origin.responseId > 0) {
    return `/v2/reports/${origin.responseId}`;
  }
  return null;
}

/** Cancel and Back return to the v2 page that opened the editor, or to the classic site page. */
export function cancelDestination(origin: ReportEditOrigin): string {
  const destination = v2Destination(origin);
  if (destination) return destination;
  return `/detail/${encodeURIComponent(origin.namesite)}`;
}

/** A save returns to the v2 page that opened the editor, or to the classic site page with the saved report open. */
export function saveDestination(origin: ReportEditOrigin): string {
  const destination = v2Destination(origin);
  if (destination) return destination;
  if (!Number.isInteger(origin.responseId) || origin.responseId <= 0) {
    return `/detail/${encodeURIComponent(origin.namesite)}`;
  }
  return `/detail/${encodeURIComponent(origin.namesite)}?report=${origin.responseId}`;
}
