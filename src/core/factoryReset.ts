import type { ChatTurnMessage, OmegaSystemState } from './types';
import { APP_FRONTEND_BUILD_VERSION } from './projectVersions';

export interface FactoryResetReportParams {
  state: OmegaSystemState;
  wipedMessagesCount: number;
  reason: string;
  triggeredCommand?: string;
  nowIso?: string;
}

/**
 * Detects an operator command (either plain chat or `/root ...`) asking to create, run,
 * or synchronize a factory reset that wipes all messages and re-initializes the system cleanly.
 */
export function isFactoryResetChatDirective(rawMessage: string): boolean {
  const clean = String(rawMessage || '').trim();
  if (!clean) return false;

  const mentionsFactoryReset =
    /(?:ustawie[ńn]\p{L}*\s+fabryczn\p{L}*|reset\p{L}*\s+fabryczn\p{L}*|factory[\s\-_]*reset|twardy\s+reset\s+systemu|czyst\p{L}*\s+start\s+systemu)/iu.test(
      clean
    );
  const mentionsWipeAndReinit =
    /(?:wyczy[śs][ćc]|skasuj|usu[ńn]|wipe)\s+(?:wszystki\p{L}*\s+)?(?:wiadomo[śs]c\p{L}*|czat\p{L}*|histori\p{L}*)/iu.test(
      clean
    ) &&
    /(?:skonfiguruj|ustaw|zainicjalizuj|od\s+nowa|fabryczn\p{L}*|optymaln\p{L}*)/iu.test(clean);

  const mentionsExplicitWipeAll =
    /(?:wyczy[śs][ćc]|skasuj|usu[ńn]|wipe)\s+(?:wszystki\p{L}*\s+(?:wiadomo[śs]c\p{L}*|czat\p{L}*|histori\p{L}*)|ca[łl]\p{L}*\s+(?:czat\p{L}*|histori\p{L}*))/iu.test(
      clean
    );

  if (!mentionsFactoryReset && !mentionsWipeAndReinit && !mentionsExplicitWipeAll) return false;

  const hasActionIntent =
    /^\/(?:root|sudo)\b/i.test(clean) ||
    /(?:^|[^\p{L}])(stw[óo]rz|przygotuj|wdr[óo][żz]|wykonaj|zr[óo]b|uruchom|przeprowad[źz]|przywr[óo][ćc]|wyczy[śs][ćc]|skasuj|usu[ńn]|zresetuj|resetuj|synchronizuj|od\s+nowa|factory[\s\-_]*reset)(?=$|[^\p{L}])/iu.test(
      clean
    );

  // Avoid false-positives on pure questions like "co to są ustawienia fabryczne?"
  const isPureExplanationQuestion =
    /^(?:co\s+to\s+(?:s[ąa]|jest)|jak\s+dzia[łl]a(?:j[ąa])?|czy\s+mo[żz]na|wyja[śs]nij)(?=$|[^\p{L}])/iu.test(
      clean
    ) &&
    !/(?:^|[^\p{L}])(wykonaj|zr[óo]b|uruchom|wdr[óo][żz]|przywr[óo][ćc]|wyczy[śs][ćc]|skasuj|usu[ńn]|zresetuj)(?=$|[^\p{L}])/iu.test(
      clean
    );

  return hasActionIntent && !isPureExplanationQuestion;
}

export interface ChatSyncMergeOptions {
  busy?: boolean;
  forceReplace?: boolean;
  singleChannelMessage?: ChatTurnMessage;
}

/**
 * Authoritative client-side chat merge helper used by fetchState, polling, and SSE sync.
 * Always accepts empty (`[]`) or shorter server message arrays so factory resets and chat wipes
 * immediately clear every connected browser tab.
 */
export function resolveSyncedChatMessages(
  prev: ChatTurnMessage[],
  incoming: ChatTurnMessage[] | null | undefined,
  options: ChatSyncMergeOptions = {}
): ChatTurnMessage[] {
  const { busy = false, forceReplace = false, singleChannelMessage } = options;

  if (!Array.isArray(incoming)) {
    if (
      singleChannelMessage &&
      (singleChannelMessage.channelId === 'monitor' || singleChannelMessage.channelId === 'broadcast') &&
      !prev.some((m) => m.id === singleChannelMessage.id)
    ) {
      return [...prev, singleChannelMessage];
    }
    return prev;
  }

  if (busy && !forceReplace) {
    if (
      singleChannelMessage &&
      (singleChannelMessage.channelId === 'monitor' || singleChannelMessage.channelId === 'broadcast') &&
      !prev.some((m) => m.id === singleChannelMessage.id)
    ) {
      return [...prev, singleChannelMessage];
    }
    return prev;
  }

  if (incoming.length === 0) {
    return prev.length === 0 ? prev : [];
  }

  if (
    prev.length === incoming.length &&
    prev.every(
      (m, idx) =>
        m.id === incoming[idx].id &&
        m.text === incoming[idx].text &&
        (m.appliedActions || []).join(',') === (incoming[idx].appliedActions || []).join(',')
    )
  ) {
    return prev;
  }

  return incoming;
}

export function buildFactoryResetWelcomeMessage(params: FactoryResetReportParams): ChatTurnMessage {
  const { state, wipedMessagesCount, reason, triggeredCommand } = params;
  const nowIso = params.nowIso || new Date().toISOString();
  const ramLine = state.realTelemetry
    ? `${state.realTelemetry.usedMemGb}/${state.realTelemetry.totalMemGb} GB`
    : 'czysty (0 MB lokalnych GGUF)';
  const fleetTotal =
    state.linuxJediDirectives?.fleetRegistryTotalUnits || state.fleetShips.length || 218;
  const activeModules = state.modules.filter((m) => m.status === 'ACTIVE').length;
  const shellCmd = 'omega-factory-reset --wipe-all-messages --reinit-optimal --version=v21 --quiet-bg';
  const execCode = [
    `[FACTORY_RESET_V21] STATUS=COMPLETED_SYNCED | REASON=${reason}`,
    `[1/4 CHAT_WIPE]      WIPED_MESSAGES=${wipedMessagesCount} | AUTO_RX_SPAM=DISABLED (manual ALARM HX ready)`,
    `[2/4 SYSTEM_REINIT]  VERSION=Linux_Jedi Client v21 (${APP_FRONTEND_BUILD_VERSION}) | MODULES=${activeModules}/${state.modules.length} | FLEET=${fleetTotal}/${fleetTotal}`,
    `[3/4 API_AND_CHAT]   ACTIVE_MODEL=${state.activeModel} | FREEFORM_CHAT=UNLOCKED | AI_BG_DAEMONS=0`,
    `[4/4 DELTA9_AND_RAM] INTEGRITY=${state.delta9.integrityPct}% | RAM=${ramLine} | EXIT_CODE=0`,
  ].join('\n');

  const triggerLine = triggeredCommand
    ? `• **Wykonana procedura z czatu:** \`${triggeredCommand.slice(0, 180)}\`\n`
    : '';

  return {
    id: `factory-reset-v21-${Date.now()}`,
    role: 'jyn',
    author: 'Linux_Jedi Client v21 · Ustawienia Fabryczne (Ring-0 ROOT UID=0)',
    channelId: 'all',
    aiPersonaId: 'operator_root',
    timestamp: nowIso,
    text:
      `### 🔄 Ustawienia Fabryczne Wykonane i Zsynchronizowane — \`Linux_Jedi Client v21\`\n` +
      triggerLine +
      `• **Wyczyszczona historia czatu:** usunięto **${wipedMessagesCount}** starych wiadomości, logów terminala i zaległych alertów (auto-spam w tle wyłączony — czat zostaje czysty).\n` +
      `• **Optymalna konfiguracja od nowa:** wersja **\`${APP_FRONTEND_BUILD_VERSION}\`** · silnik rozmowy **\`${state.activeModel}\`** (0 MB lokalnego RAM) · swobodna rozmowa **ODBLOKOWANA** · procesy AI w tle: **\`0\`**.\n` +
      `• **Stan systemu po re-inicjalizacji:** Flota \`${fleetTotal}/${fleetTotal}\` · Moduły \`${activeModules}/${state.modules.length}\` · Baza Delta-9 \`${state.delta9.integrityPct}%\` · RAM \`${ramLine}\`.\n` +
      `Możesz teraz pisać swobodnie na czystym czacie lub wydawać polecenia \`/root\`.`,
    execBlock: {
      title: `root@linux-jedi:~# ${shellCmd}`,
      command: shellCmd,
      code: execCode,
      language: 'bash',
      durationMs: 1.4,
      ok: true,
    },
    appliedActions: [
      `Ustawienia fabryczne: wyczyszczono ${wipedMessagesCount} starych wiadomości i zresetowano logi`,
      `Zainicjalizowano czystą konfigurację Linux_Jedi Client v21 (${state.activeModel} · 0 MB lokalnego RAM)`,
      'Wyłączono automatyczne dogrywanie alarmów Auto-RX w tle (czat pozostaje czysty)',
    ],
    quickReplies: [
      'Cześć! Sprawdźmy jak działa teraz czysty czat w v21.',
      '/root free -h && uname -a',
      '/root sprawdź status wszystkich silników API',
    ],
    intentCategory: 'factory_reset_v21',
    model: `${state.activeModel} · Factory Reset v21`,
    executionMs: 1.4,
    isRootExecution: true,
  };
}
