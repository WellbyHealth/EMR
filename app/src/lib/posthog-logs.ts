import { SeverityNumber, type Logger } from "@opentelemetry/api-logs";
import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { resourceFromAttributes } from "@opentelemetry/resources";

// Server-only PostHog log export. This is a dedicated logger: only lines emitted through
// `phLog` below are sent to PostHog. The app's existing console/other logging is not exported.
let provider: LoggerProvider | null | undefined;
let logger: Logger | null = null;

function init(): Logger | null {
  if (provider !== undefined) return logger;
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
  if (!token || !host) {
    if (process.env.NODE_ENV !== "production") {
      const missing = !token ? "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN" : "NEXT_PUBLIC_POSTHOG_HOST";
      console.warn(`${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`);
    }
    provider = null;
    return null;
  }
  try {
    provider = new LoggerProvider({
      resource: resourceFromAttributes({ "service.name": "arrow-emr" }),
      processors: [
        new BatchLogRecordProcessor({
          exporter: new OTLPLogExporter({
            url: `${host.replace(/\/+$/, "")}/i/v1/logs`,
            headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          }),
        }),
      ],
    });
    // Taken from the provider we built, not the global `logs` API, which can stay a no-op.
    logger = provider.getLogger("arrow-emr-server");
  } catch {
    provider = null;
    logger = null;
  }
  return logger;
}

type Attrs = Record<string, string | number | boolean>;

/** Emit one PostHog log line. Never throws, never waits on delivery. Attributes must carry no PHI/PII. */
export function phLog(level: "info" | "warn" | "error", body: string, attributes: Attrs = {}): void {
  try {
    init()?.emit({
      body,
      severityNumber: level === "error" ? SeverityNumber.ERROR : level === "warn" ? SeverityNumber.WARN : SeverityNumber.INFO,
      severityText: level.toUpperCase(),
      attributes,
    });
  } catch {
    // Logging must never break the app.
  }
}

/** Flush buffered lines with a bounded wait; call after the response (e.g. inside `after()`). */
export async function flushPhLogs(): Promise<void> {
  try {
    if (!provider) return;
    await Promise.race([provider.forceFlush(), new Promise<void>((resolve) => setTimeout(resolve, 3000))]);
  } catch {
    // Delivery failures are ignored.
  }
}
