import {
  commands,
  workspace,
  window,
  ExtensionContext,
  TextEditor,
  TextDocument,
  Uri,
  ViewColumn,
  FileType,
  TabInputText,
  TabInputTextDiff,
  ConfigurationTarget,
} from 'vscode';

interface Config {
  readonly enable: boolean;
  readonly componentExtensions: readonly string[];
  readonly companionPatterns: readonly string[];
  readonly preserveFocus: boolean;
  readonly splitDirection: 'beside' | 'below';
}

function getConfig(uri?: Uri): Config {
  const cfg = workspace.getConfiguration('whereAreMyStyles', uri);
  return {
    enable: cfg.get<boolean>('enable', true),
    componentExtensions: cfg.get<string[]>('componentExtensions', ['.tsx', '.jsx', '.ts', '.js']),
    companionPatterns: cfg.get<string[]>('companionPatterns', ['.module.css', '.module.scss']),
    preserveFocus: cfg.get<boolean>('preserveFocus', true),
    splitDirection: cfg.get<'beside' | 'below'>('splitDirection', 'beside'),
  };
}

function isInDiffEditor(doc: TextDocument): boolean {
  return window.tabGroups.all.some(group =>
    group.tabs.some(tab =>
      tab.input instanceof TabInputTextDiff &&
      (tab.input.modified.fsPath === doc.uri.fsPath ||
        tab.input.original.fsPath === doc.uri.fsPath)
    )
  );
}

function shouldSkip(doc: TextDocument, cfg: Config): boolean {
  return (
    doc.uri.scheme !== 'file' ||
    cfg.companionPatterns.some(p => doc.uri.fsPath.endsWith(p)) ||
    isInDiffEditor(doc)
  );
}

function stripComponentExtension(fsPath: string, extensions: readonly string[]): string | undefined {
  const matched = extensions.find(ext => fsPath.endsWith(ext));
  return matched !== undefined ? fsPath.slice(0, -matched.length) : undefined;
}

async function findCompanion(uri: Uri, cfg: Config): Promise<Uri | undefined> {
  const stem = stripComponentExtension(uri.fsPath, cfg.componentExtensions);
  if (stem === undefined) { return undefined; }

  for (const pattern of cfg.companionPatterns) {
    const candidate = Uri.file(stem + pattern);
    try {
      const stat = await workspace.fs.stat(candidate);
      if (stat.type === FileType.File) { return candidate; }
    } catch { /* not found, try next */ }
  }

  return undefined;
}

async function syncCompanion(companionUri: Uri | undefined, cfg: Config): Promise<void> {
  if (companionUri === undefined) { return; }

  const existingGroup = window.tabGroups.all.find(group =>
    group.tabs.some(tab => {
      const { input } = tab;
      return input instanceof TabInputText && input.uri.fsPath === companionUri.fsPath;
    })
  );

  // Set layout before showing so the pane is already the right size when the file appears.
  if (window.tabGroups.all.length <= 2) {
    await commands.executeCommand('vscode.setEditorLayout', {
      orientation: cfg.splitDirection === 'below' ? 1 : 0,
      groups: [{ size: 0.67 }, { size: 0.33 }],
    });
  }

  await window.showTextDocument(companionUri, {
    viewColumn: existingGroup?.viewColumn ?? ViewColumn.Two,
    preserveFocus: cfg.preserveFocus,
    preview: false,
  });
}

export function activate(ctx: ExtensionContext): void {
  let debounceTimer: ReturnType<typeof setTimeout> | undefined;

  const handleActiveEditor = (editor: TextEditor | undefined): void => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const cfg = getConfig(editor?.document.uri);
      if (!cfg.enable) { return; }
      if (editor === undefined) { return; }

      const { document } = editor;
      if (shouldSkip(document, cfg)) { return; }

      findCompanion(document.uri, cfg)
        .then(companion => syncCompanion(companion, cfg))
        .catch(console.error);
    }, 150);
  };

  const handleManualOpen = (): Promise<void> => {
    const editor = window.activeTextEditor;
    if (editor === undefined) { return Promise.resolve(); }
    const { document } = editor;
    if (document.uri.scheme !== 'file') { return Promise.resolve(); }
    const cfg = getConfig(document.uri);
    return findCompanion(document.uri, cfg).then(companion => {
      if (companion === undefined) {
        void window.showInformationMessage('Where Are My Styles: No companion stylesheet found.');
        return;
      }
      return syncCompanion(companion, cfg);
    });
  };

  const handleToggle = (): Thenable<void> => {
    const cfg = workspace.getConfiguration('whereAreMyStyles');
    const current = cfg.get<boolean>('enable', true);
    return cfg.update('enable', !current, ConfigurationTarget.Global).then(() => {
      void window.showInformationMessage(
        `Where Are My Styles: Auto-open is now ${!current ? 'enabled' : 'disabled'}.`
      );
    });
  };

  ctx.subscriptions.push(
    window.onDidChangeActiveTextEditor(handleActiveEditor),
    commands.registerCommand('whereAreMyStyles.openCompanion', handleManualOpen),
    commands.registerCommand('whereAreMyStyles.toggle', handleToggle),
  );

  handleActiveEditor(window.activeTextEditor);
}

export function deactivate(): void {}
