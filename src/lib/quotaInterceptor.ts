// C:\HDUD_DATA\hdud-web-app\src\lib\quotaInterceptor.ts

import type { UsageResponse } from "../hooks/useUsage";

export type QuotaBlockCode =
  | "PLAN_AUDIO_LIMIT_EXCEEDED"
  | "PLAN_MONTHLY_LIMIT_EXCEEDED"
  | "AI_EXTERNAL_BUDGET_EXHAUSTED"
  | "USAGE_NOT_AVAILABLE"
  | "INVALID_AUDIO_DURATION";

export type QuotaValidationResult =
  | {
      allowed: true;
      audioSeconds: number;
      remainingBefore: number;
      remainingAfter: number;
      maxAudioSeconds: number;
      monthlySeconds: number;
      consumedSeconds: number;
      reservedSeconds: number;
    }
  | {
      allowed: false;
      code: QuotaBlockCode;
      message: string;
      detail?: string;
      audioSeconds?: number;
      remainingBefore?: number;
      maxAudioSeconds?: number;
      monthlySeconds?: number;
      consumedSeconds?: number;
      reservedSeconds?: number;
    };

export type QuotaModalType =
  | "PLAN_AUDIO_LIMIT_EXCEEDED"
  | "PLAN_MONTHLY_LIMIT_EXCEEDED"
  | "AI_EXTERNAL_BUDGET_EXHAUSTED"
  | null;

type QuotaHandler = (type: Exclude<QuotaModalType, null>, detail?: string) => void;

let globalQuotaHandler: QuotaHandler | null = null;

export function setQuotaHandler(handler: QuotaHandler) {
  globalQuotaHandler = handler;
}

function triggerQuota(type: QuotaModalType, detail?: string) {
  if (!type) return;
  if (globalQuotaHandler) {
    globalQuotaHandler(type, detail);
  }
}

type HandleQuotaIfAnyOptions = {
  onQuotaExceeded?: QuotaHandler;
};

function safeNumber(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function extractQuotaPayload(payload: any): {
  type: QuotaModalType;
  detail?: string;
} {
  const type =
    payload?.type ||
    payload?.code ||
    payload?.error_code ||
    null;

  const detail =
    payload?.detail ||
    payload?.message ||
    payload?.error ||
    undefined;

  if (
    type === "PLAN_AUDIO_LIMIT_EXCEEDED" ||
    type === "PLAN_MONTHLY_LIMIT_EXCEEDED" ||
    type === "AI_EXTERNAL_BUDGET_EXHAUSTED"
  ) {
    return {
      type,
      detail,
    };
  }

  return {
    type: null,
    detail,
  };
}

export async function handleQuotaIfAny(
  responseOrPayload: Response | any,
  options?: HandleQuotaIfAnyOptions
): Promise<boolean> {
  if (!responseOrPayload) return false;

  let payload: any = null;

  if (typeof Response !== "undefined" && responseOrPayload instanceof Response) {
    if (responseOrPayload.ok) return false;

    try {
      payload = await responseOrPayload.clone().json();
    } catch {
      payload = null;
    }
  } else {
    payload = responseOrPayload;
  }

  const { type, detail } = extractQuotaPayload(payload);

  if (
    type === "PLAN_AUDIO_LIMIT_EXCEEDED" ||
    type === "PLAN_MONTHLY_LIMIT_EXCEEDED" ||
    type === "AI_EXTERNAL_BUDGET_EXHAUSTED"
  ) {
    if (options?.onQuotaExceeded) {
      options.onQuotaExceeded(type, detail);
    } else {
      triggerQuota(type, detail);
    }

    return true;
  }

  return false;
}

export function validateQuotaBeforeUpload(
  usage: UsageResponse | null,
  audioSecondsInput: number
): QuotaValidationResult {
  const audioSeconds = Math.max(0, Math.ceil(safeNumber(audioSecondsInput)));

  if (audioSeconds <= 0) {
    return {
      allowed: false,
      code: "INVALID_AUDIO_DURATION",
      message: "Não foi possível validar a duração do áudio.",
      detail: "A duração do áudio é inválida ou igual a zero.",
      audioSeconds,
    };
  }

  if (!usage?.ok) {
    return {
      allowed: false,
      code: "USAGE_NOT_AVAILABLE",
      message: "Não foi possível validar sua quota agora.",
      detail: "Recarregue os dados do plano e tente novamente.",
      audioSeconds,
    };
  }

  const maxAudioSeconds = Math.max(0, safeNumber(usage.plan?.max_audio_seconds));
  const monthlySeconds = Math.max(0, safeNumber(usage.plan?.monthly_seconds));
  const consumedSeconds = Math.max(0, safeNumber(usage.usage?.consumed_seconds));
  const reservedSeconds = Math.max(0, safeNumber(usage.usage?.reserved_seconds));
  const remainingBefore = Math.max(0, safeNumber(usage.usage?.remaining_seconds));

  if (maxAudioSeconds > 0 && audioSeconds > maxAudioSeconds) {
    return {
      allowed: false,
      code: "PLAN_AUDIO_LIMIT_EXCEEDED",
      message: "Este áudio excede o limite do seu plano.",
      detail: `Seu plano permite até ${maxAudioSeconds}s por áudio e este envio possui ${audioSeconds}s.`,
      audioSeconds,
      remainingBefore,
      maxAudioSeconds,
      monthlySeconds,
      consumedSeconds,
      reservedSeconds,
    };
  }

  const projectedUsage = consumedSeconds + reservedSeconds + audioSeconds;

  if (monthlySeconds > 0 && projectedUsage > monthlySeconds) {
    return {
      allowed: false,
      code: "PLAN_MONTHLY_LIMIT_EXCEEDED",
      message: "Seu saldo mensal não é suficiente para este áudio.",
      detail: `Restam ${remainingBefore}s no mês e este envio exige ${audioSeconds}s.`,
      audioSeconds,
      remainingBefore,
      maxAudioSeconds,
      monthlySeconds,
      consumedSeconds,
      reservedSeconds,
    };
  }

  return {
    allowed: true,
    audioSeconds,
    remainingBefore,
    remainingAfter: Math.max(0, remainingBefore - audioSeconds),
    maxAudioSeconds,
    monthlySeconds,
    consumedSeconds,
    reservedSeconds,
  };
}

export function quotaErrorToModalPayload(result: QuotaValidationResult): {
  type: QuotaModalType;
  detail?: string;
} {
  if (result.allowed) {
    return { type: null };
  }

  if (
    result.code === "PLAN_AUDIO_LIMIT_EXCEEDED" ||
    result.code === "PLAN_MONTHLY_LIMIT_EXCEEDED"
  ) {
    return {
      type: result.code,
      detail: result.detail,
    };
  }

  return {
    type: null,
    detail: result.detail || result.message,
  };
}

export function quotaPayloadToUserMessage(payload: any): string {
  const type =
    payload?.type ||
    payload?.code ||
    payload?.error_code ||
    null;

  if (type === "PLAN_AUDIO_LIMIT_EXCEEDED") {
    return "Este áudio excede o limite por envio do seu plano. Faça upgrade para continuar.";
  }

  if (type === "PLAN_MONTHLY_LIMIT_EXCEEDED") {
    return "Limite do plano atingido. Faça upgrade para continuar.";
  }

  if (type === "AI_EXTERNAL_BUDGET_EXHAUSTED") {
    return "Limite de processamento por IA externa atingido neste ciclo. Consulte Plano & Uso para continuar.";
  }

  return (
    payload?.detail ||
    payload?.message ||
    payload?.error ||
    "Não foi possível continuar por causa do limite do seu plano."
  );
}