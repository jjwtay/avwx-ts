/** The site's navigation bar and sidebar. */
import type { DefaultTheme } from "vitepress";

import { API_PACKAGES, PACKAGE_PAGES } from "../scripts/api.ts";

const guideItems: DefaultTheme.SidebarItem[] = [
  { text: "Introduction", link: "/guide/introduction" },
  { text: "Getting started", link: "/guide/getting-started" },
  { text: "AWC or IWXXM", link: "/guide/formats" },
  { text: "Symbols", link: "/guide/symbols" },
  { text: "Contributing", link: "/guide/contributing" },
];

const packageItems = PACKAGE_PAGES.map((name) => ({ text: name, link: `/packages/${name}` }));

/** The reference of a package, with the pages of its other entry points under it. */
const apiItems: DefaultTheme.SidebarItem[] = PACKAGE_PAGES.map((name) => {
  const pages = API_PACKAGES.filter(({ dir }) => dir === `packages/${name}`);
  const main = pages.find(({ slug }) => slug === name);
  const others = pages
    .filter((page) => page !== main)
    .map((page) => ({ text: page.slug.slice(name.length + 1), link: `/api/${page.slug}` }));
  return {
    text: name,
    ...(main && { link: `/api/${name}` }),
    ...(others.length > 0 && { collapsed: true, items: others }),
  };
});

export const nav: DefaultTheme.NavItem[] = [
  { text: "Guide", link: "/guide/introduction", activeMatch: "/guide/" },
  { text: "Packages", items: packageItems, activeMatch: "/packages/" },
  { text: "API", link: "/api/", activeMatch: "/api/" },
];

export const sidebar: DefaultTheme.Sidebar = [
  { text: "Guide", items: guideItems },
  { text: "Packages", items: packageItems },
  {
    text: "API reference",
    collapsed: true,
    items: [{ text: "Overview", link: "/api/" }, ...apiItems],
  },
];
