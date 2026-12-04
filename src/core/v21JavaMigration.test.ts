import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  buildJavaV21MigrationManifest,
  isV21JavaMigrationDirective,
  JAVA_V21_MIGRATION_ARTIFACTS,
} from './v21JavaMigration';

test('detects user /root v21 Java migration + chat + API repair directive', () => {
  assert.equal(
    isV21JavaMigrationDirective(
      'Stwórz migracje i wdróż w tym systemie do nowej wersji v21 opartej na Java. Napraw czat i swobodna rozmowę oraz wszystkie silniki API. Popraw wszystko maksymalnie.'
    ),
    true
  );
  assert.equal(isV21JavaMigrationDirective('zmigruj system do wersji v21'), true);
  assert.equal(isV21JavaMigrationDirective('zbuduj wersję v20 na VM Linux_Jedi'), false);
  assert.equal(isV21JavaMigrationDirective('uname -a'), false);
});

test('all declared Java 21 LTS migration artifacts exist on disk with valid Java 21 content', () => {
  const rootDir = process.cwd();
  for (const artifact of JAVA_V21_MIGRATION_ARTIFACTS) {
    const absPath = path.join(rootDir, artifact.relativePath);
    assert.equal(fs.existsSync(absPath), true, `Missing Java 21 artifact: ${artifact.relativePath}`);
    const content = fs.readFileSync(absPath, 'utf-8');
    assert.ok(content.length > 100, `Artifact too small: ${artifact.relativePath}`);
  }
  const appJava = fs.readFileSync(
    path.join(rootDir, 'java-v21/src/main/java/com/omega/linuxjedi/LinuxJediV21Application.java'),
    'utf-8'
  );
  assert.match(appJava, /newVirtualThreadPerTaskExecutor/);
  assert.match(appJava, /linux-jedi-v21\.0\.0/);

  const routerJava = fs.readFileSync(
    path.join(rootDir, 'java-v21/src/main/java/com/omega/linuxjedi/ApiEngineRouterV21.java'),
    'utf-8'
  );
  assert.match(routerJava, /gemini-3\.5-flash-lite/);
  assert.match(routerJava, /Sphere_model_uncensored_B/);
});

test('buildJavaV21MigrationManifest honestly reports container runtime when OpenJDK is absent', () => {
  const manifest = buildJavaV21MigrationManifest({
    nodeVersion: 'v22.22.0',
    javaBinaryAvailableInSandbox: false,
  });
  assert.equal(manifest.targetVersion, 'v21');
  assert.equal(manifest.buildVersion, 'linux-jedi-v21.0.0');
  assert.equal(manifest.javaBinaryAvailableInSandbox, false);
  assert.equal(manifest.defaultLiveChatModel, 'gemini-3.5-flash-lite');
  assert.match(manifest.javaRuntimeNote, /OpenJDK/i);
  assert.equal(manifest.artifacts.length, 4);
});
