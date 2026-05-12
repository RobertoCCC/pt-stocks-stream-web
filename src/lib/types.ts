/**
 * Wire types that mirror Go's `internal/quote` package. Keeping the shape
 * 1:1 with the server means we can `JSON.parse` straight into these types
 * without any field-name mapping.
 *
 * If a field is missing on the wire (e.g. Volume on first tick) the parser
 * leaves it `undefined`; rendering code should default to a placeholder
 * rather than crash.
 */

export type MessageType = "snapshot" | "tick" | "ping";

export interface Quote {
  Symbol: string;
  Name?: string;
  Price: number;
  Currency?: string;
  Change?: number;
  ChangePercent?: number;
  Volume?: number;
  Timestamp?: string;
}

export interface Message {
  type: MessageType;
  quotes?: Quote[];
  seq: number;
  server_ts: number; // milliseconds since epoch
}
