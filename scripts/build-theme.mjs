import { randomUUID } from 'node:crypto';
import { readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const OBSIDIAN_SCROLL_EDGE_FADE = `/* Compositor-only scroll edge fade for Obsidian sidebar lists. */
@supports (container-type: scroll-state) {
  @media (forced-colors: none) and (prefers-contrast: no-preference) {
    .nav-files-container {
      --studio-fade-top: calc(var(--size-4-1) * -1);
      --studio-fade-bottom: calc(var(--size-4-6) * -1);
    }

    .search-result-container {
      --studio-fade-top: calc(var(--size-4-3) * -1);
      --studio-fade-bottom: calc(var(--size-4-3) * -1);
    }

    .tag-container {
      --studio-fade-top: calc(var(--size-4-3) * -1);
      --studio-fade-bottom: calc(var(--size-4-8) * -1);
    }

    :is(.nav-files-container, .search-result-container, .tag-container) {
      container-type: scroll-state;
    }

    :is(.nav-files-container, .search-result-container, .tag-container)::before,
    :is(.nav-files-container, .search-result-container, .tag-container)::after {
      content: '';
      position: sticky;
      z-index: 1;
      display: block;
      height: 14px;
      opacity: 0;
      pointer-events: none;
      will-change: opacity;
    }

    :is(.nav-files-container, .search-result-container, .tag-container)::before {
      top: var(--studio-fade-top, 0);
      margin-bottom: -14px;
      background: linear-gradient(to bottom, var(--background-secondary), transparent);
    }

    :is(.nav-files-container, .search-result-container, .tag-container)::after {
      bottom: var(--studio-fade-bottom, 0);
      margin-top: -14px;
      background: linear-gradient(to top, var(--background-secondary), transparent);
    }

    @container scroll-state(scrollable: top) {
      :is(.nav-files-container, .search-result-container, .tag-container)::before {
        opacity: 1;
      }
    }

    @container scroll-state(scrollable: bottom) {
      :is(.nav-files-container, .search-result-container, .tag-container)::after {
        opacity: 1;
      }
    }
  }
}`;

export async function assembleTheme() {
  const sources = await Promise.all(
    ['palette', 'interface', 'controls', 'density'].map((name) =>
      readFile(new URL(`../src/${name}.css`, import.meta.url), 'utf8'),
    ),
  );
  sources.push(OBSIDIAN_SCROLL_EDGE_FADE);
  return `/* @size-limit-exempt: generated from the theme sources and shared list styles. */\n\n${sources.map((source) => source.trimEnd()).join('\n\n')}\n`;
}

if (
  process.argv.includes('--write') &&
  process.argv[1] &&
  pathToFileURL(await realpath(process.argv[1])).href === import.meta.url
) {
  const css = await assembleTheme();
  const stage = new URL(`../.theme-${randomUUID()}.tmp`, import.meta.url);
  try {
    await writeFile(stage, css, { flag: 'wx' });
    await rename(stage, new URL('../theme.css', import.meta.url));
  } finally {
    await rm(stage, { force: true });
  }
}
