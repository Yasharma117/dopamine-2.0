// ds-quality-ignore-file: playground tooling.
// Everything the playground can render, discovered from the file system at build time.
import { composeStories } from "@storybook/react-vite";
import type { ComponentType } from "react";

type CsfModule = Record<string, unknown> & { default: { title?: string; tags?: string[] } };

const storyModules = import.meta.glob<CsfModule>("../../packages/ui/src/**/*.stories.tsx", { eager: true });
const storySources = import.meta.glob<string>("../../packages/ui/src/**/*.stories.tsx", { query: "?raw", import: "default" });
const screenModules = import.meta.glob<Record<string, unknown>>(["./screens/*.tsx", "../../templates/react-app/src/App.tsx"], { eager: true });
const screenSources = import.meta.glob<string>(["./screens/*.tsx", "../../templates/react-app/src/App.tsx"], { query: "?raw", import: "default", eager: true });

// Storybook's id scheme: sanitize(title) + "--" + sanitize(startCase(exportName)).
export const sanitize = (s: string) => s.toLowerCase().replace(/[ ’–—―′¿'`~!@#$%^&*()_|+\-=?;:'",.<>{}[\]\\/]/gi, "-").replace(/-+/g, "-").replace(/^-+|-+$/g, "");
const startCase = (s: string) => s.replace(/_/g, " ").replace(/([a-z0-9])([A-Z])/g, "$1 $2").trim();

export type StoryEntry = {
  id: string;
  title: string;
  name: string;
  exportName: string;
  file: string;
  group: string;
  Component: ComponentType & { play?: (ctx: { canvasElement: HTMLElement }) => Promise<void> };
  hasPlay: boolean;
  source: () => Promise<string>;
};
export type ScreenEntry = { id: string; file: string; Component: ComponentType; source: string };

export const stories: StoryEntry[] = Object.entries(storyModules).flatMap(([file, mod]) => {
  const title = mod.default?.title;
  if (!title) return [];
  const composed = composeStories(mod as never) as Record<string, StoryEntry["Component"]>;
  return Object.entries(composed).map(([exportName, Component]) => {
    const raw = mod[exportName] as { name?: string; play?: unknown } | undefined;
    return {
      id: `${sanitize(title)}--${sanitize(startCase(exportName))}`,
      title,
      name: raw?.name ?? startCase(exportName),
      exportName,
      file: file.replace("../../", ""),
      group: title.split("/")[0],
      Component,
      hasPlay: typeof raw?.play === "function",
      source: storySources[file]
    };
  });
});

const pickComponent = (mod: Record<string, unknown>): ComponentType | undefined =>
  (mod.default as ComponentType) ?? (Object.values(mod).find((v) => typeof v === "function" && /^[A-Z]/.test((v as { name?: string }).name ?? "")) as ComponentType | undefined);

export const screens: ScreenEntry[] = Object.entries(screenModules).flatMap(([file, mod]) => {
  const Component = pickComponent(mod);
  if (!Component) return [];
  const id = file.includes("templates/react-app") ? "starter-app" : file.replace(/^.*\/|\.tsx$/g, "");
  return [{ id, file: file.replace(/^\.\//, "playground/src/").replace("../../", ""), Component, source: screenSources[file] }];
});

export const GROUP_ORDER = ["Screens", "Recipes", "Patterns", "Components", "Decisions"];
