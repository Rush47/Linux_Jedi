export interface JavaV21ArtifactDescriptor {
  relativePath: string;
  role: string;
  language: 'java' | 'xml' | 'dockerfile';
}

export interface JavaV21MigrationManifest {
  targetVersion: 'v21';
  buildVersion: 'linux-jedi-v21.0.0';
  javaLtsTarget: 'Java 21 LTS (OpenJDK 21 · Virtual Threads + Generational ZGC)';
  webHostRuntime: string;
  javaBinaryAvailableInSandbox: boolean;
  javaRuntimeNote: string;
  defaultLiveChatEngine: 'gemini';
  defaultLiveChatModel: 'gemini-3.5-flash-lite';
  fallbackLiveChatModel: 'gemini-3.1-flash-lite';
  localRamFootprintPolicy: 'ZERO_LOCAL_GGUF_RAM_BLOAT';
  artifacts: readonly JavaV21ArtifactDescriptor[];
  apiEndpoints: readonly string[];
}

export const JAVA_V21_MIGRATION_ARTIFACTS: readonly JavaV21ArtifactDescriptor[] = [
  {
    relativePath: 'java-v21/pom.xml',
    role: 'Konfiguracja Maven dla Java 21 LTS (release=21, executable JAR)',
    language: 'xml',
  },
  {
    relativePath: 'java-v21/Dockerfile',
    role: 'Obraz produkcyjny eclipse-temurin:21-jre-alpine z Generational ZGC (-Xmx256m)',
    language: 'dockerfile',
  },
  {
    relativePath: 'java-v21/src/main/java/com/omega/linuxjedi/LinuxJediV21Application.java',
    role: 'Serwer HTTP Java 21 na Virtual Threads (/api/v21/health, /api/v21/status, /api/v21/chat)',
    language: 'java',
  },
  {
    relativePath: 'java-v21/src/main/java/com/omega/linuxjedi/ApiEngineRouterV21.java',
    role: 'Router wszystkich silników API (Gemini 3.5 Flash Lite, vLLM OMEGA-1, OpenRouter, OpenAI, Hybrid SSH+MCP)',
    language: 'java',
  },
] as const;

export function isV21JavaMigrationDirective(payload: string): boolean {
  const clean = String(payload || '').trim();
  if (!clean) return false;
  if (/^omega-v21-ctl\b/i.test(clean)) return true;
  const textWithoutUrls = clean.replace(/https?:\/\/\S+/gi, '').trim();
  const looksLikeQuestion =
    /^(?:czy|co|jak|dlaczego|czemu|kiedy|gdzie|ile|kt[oó]ry|jaki)\b/i.test(clean) ||
    textWithoutUrls.endsWith('?');
  if (looksLikeQuestion && !/^\/root\b/i.test(clean)) {
    return false;
  }
  const hasV21TargetDeploy =
    /\b(?:migracj\w*|zmigruj|wdr[óo][żz]|przejd[źz]\s+(?:na|do)|aktualizacj\w*)[\s\S]{0,45}(?:now\w*\s+wersj\w*\s+)?v21(?:\.0)?\b/i.test(
      clean
    ) ||
    (/\bv21(?:\.0)?\b/i.test(clean) &&
      (/\bjava(?:\s*21)?\b/i.test(clean) ||
        /\b(napraw\w*\s+czat|swobodn\w*\s+rozmow|silnik\w*\s+api)\b/i.test(clean)));
  const mentionsJavaMigration =
    /\bjava(?:\s*21)?\b/i.test(clean) &&
    /\b(migracj\w*|zmigruj|wdr[óo][żz]|now\w*\s+wersj\w*)\b/i.test(clean);
  return hasV21TargetDeploy || mentionsJavaMigration;
}

export function buildJavaV21MigrationManifest(options: {
  nodeVersion?: string;
  javaBinaryAvailableInSandbox?: boolean;
  javaVersionOutput?: string | null;
}): JavaV21MigrationManifest {
  const javaAvailable = Boolean(options.javaBinaryAvailableInSandbox);
  const nodeVer = options.nodeVersion || 'Node.js v22';
  const javaNote = javaAvailable
    ? `Wykryto lokalne środowisko Java (${options.javaVersionOutput || 'OpenJDK 21'}) — gotowe do uruchomienia pakietu /java-v21.`
    : `W bieżącym kontenerze sandbox nie ma zainstalowanego binarnego OpenJDK (host webowy na porcie 3000 działa na ${nodeVer} + Vite + Express). Kompletny, gotowy do wdrożenia pakiet źródłowy i kontenerowy Java 21 LTS (Virtual Threads + ZGC) został wygenerowany w katalogu /java-v21/ (Dockerfile + pom.xml + kod Java 21).`;

  return {
    targetVersion: 'v21',
    buildVersion: 'linux-jedi-v21.0.0',
    javaLtsTarget: 'Java 21 LTS (OpenJDK 21 · Virtual Threads + Generational ZGC)',
    webHostRuntime: `${nodeVer} + Vite + Express (port 3000) + Pakiet Migracyjny Java 21 LTS (/java-v21/)`,
    javaBinaryAvailableInSandbox: javaAvailable,
    javaRuntimeNote: javaNote,
    defaultLiveChatEngine: 'gemini',
    defaultLiveChatModel: 'gemini-3.5-flash-lite',
    fallbackLiveChatModel: 'gemini-3.1-flash-lite',
    localRamFootprintPolicy: 'ZERO_LOCAL_GGUF_RAM_BLOAT',
    artifacts: JAVA_V21_MIGRATION_ARTIFACTS,
    apiEndpoints: [
      'GET /api/omega/v21/java-migration',
      'GET /api/omega/inference/status',
      'POST /api/omega/inference/test',
      'POST /api/omega/chat',
      'Java 21 Service: GET /api/v21/health | GET /api/v21/status | POST /api/v21/chat',
    ],
  };
}
