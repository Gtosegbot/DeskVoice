/**
 * Envio de eventos de chamada para webhooks externos.
 *
 * Lê `SOCIALHUB_WEBHOOK_URL` e `DESKCRM_WEBHOOK_URL` do ambiente. Quando definidos,
 * dispara `POST` com o corpo do evento para cada URL configurada. Falhas de rede
 * nunca derrubam a chamada: o erro é apenas registrado no log.
 *
 * O corpo enviado segue o mesmo formato de `call_events` no banco, com os campos:
 *  - `event_type`: tipo do evento (call_started, call_answered, call_ended, ...)
 *  - `external_id`: id da chamada no DeskVoice
 *  - `organization_id`: id da organização
 *  - `channel_session_id`: id da sessão de canal (quando aplicável)
 *  - `phone_number`: número E.164 de origem/destino
 *  - `direction`: "inbound" | "outbound"
 *  - `status`: status da chamada
 *  - `started_at`, `ended_at`, `duration_seconds`
 */
import { messageOf, type Logger } from "./log";

type WebhookEvent = {
  event_type: string;
  external_id?: string | null;
  organization_id?: string | null;
  channel_session_id?: string | null;
  phone_number?: string | null;
  direction?: "inbound" | "outbound" | null;
  status?: string | null;
  started_at?: string | null;
  ended_at?: string | null;
  duration_seconds?: number | null;
};

function envUrl(name: string): string | null {
  const value = (typeof process !== "undefined" && process.env && process.env[name]) ?? "";
  return value.trim() || null;
}

const SOCIALHUB_URL = envUrl("SOCIALHUB_WEBHOOK_URL");
const DESKCRM_URL = envUrl("DESKCRM_WEBHOOK_URL");

const URLS = [SOCIALHUB_URL, DESKCRM_URL].filter((u): u is string => u !== null);

/**
 * Envia um evento de chamada para todos os webhooks configurados.
 * Nunca lança: falhas de rede são registradas e ignoradas.
 */
export async function notifyCallEvent(event: WebhookEvent, log: Logger): Promise<void> {
  if (URLS.length === 0) return;

  const body = JSON.stringify(event);

  await Promise.all(
    URLS.map(async (url) => {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "User-Agent": "DeskVoice-Webhook/1.0",
          },
          body,
          signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) {
          log("warn", `webhook ${url} respondeu ${res.status}`, { event_type: event.event_type });
        }
      } catch (error) {
        log("warn", `webhook ${url} falhou: ${messageOf(error)}`, {
          event_type: event.event_type,
        });
      }
    }),
  );
}

export { SOCIALHUB_URL, DESKCRM_URL };
