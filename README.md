# Where Are My Styles 👀

Open a component file, and its stylesheet appears right beside it

```
src/
├── Button.tsx        ← you open this
└── Button.module.css ← this opens automatically
```

The companion pane sits at 1/3 of the screen so your component stays front and centre.

---

## How it works

When you switch to a component file, the extension looks for a colocated stylesheet with the same name (e.g. `Button.tsx` → `Button.module.css`). If one exists, it opens in a split pane beside your component. Focus stays on the component.

No import scanning, no config required — just colocated files.

---

## Settings

All settings are under `whereAreMyStyles.*` and can be scoped per workspace.

| Setting               | Default                           | Description                                |
| --------------------- | --------------------------------- | ------------------------------------------ |
| `enable`              | `true`                            | Toggle the extension on or off             |
| `componentExtensions` | `[".tsx", ".jsx", ".ts", ".js"]`  | File types that trigger a companion lookup |
| `companionPatterns`   | `[".module.css", ".module.scss"]` | Suffixes to look for, in priority order    |
| `preserveFocus`       | `true`                            | Keep focus on the component after opening  |
| `splitDirection`      | `"beside"`                        | `"beside"` or `"below"`                    |

---

## Commands

| Command                                          | Description                                                                        |
| ------------------------------------------------ | ---------------------------------------------------------------------------------- |
| `Where Are My Styles: Open Companion Stylesheet` | Manually open the companion for the active file — works even when auto-open is off |
| `Where Are My Styles: Toggle Auto-Open`          | Flip the extension on or off without touching settings                             |

Tip: bind `whereAreMyStyles.openCompanion` to a keybinding for instant access.

---

## Install

```bash
code --install-extension where-are-my-styles.vsix
```

Or: **Extensions: Install from VSIX...** in the command palette.
