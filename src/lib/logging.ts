type LogValue = string | number | boolean | null;

// Callers pass selected event fields. Raw requests, credentials, and error messages stay out of logs.
export function logEvent(event: string, fields: Record<string, LogValue> = {}) {
  console.info(JSON.stringify({ event, ...fields }));
}
