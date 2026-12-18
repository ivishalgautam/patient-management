"use client";
import { useMemo } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";

const TILE =
  // On the green sidebar fill: text in the fill's foreground, the active tile a translucent lift.
  "text-primary-foreground/80 data-[active=true]:bg-primary-foreground/20 data-[active=true]:text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground duration-300 " +
  "group-data-[collapsible=icon]:flex group-data-[collapsible=icon]:size-16! group-data-[collapsible=icon]:flex-col " +
  "group-data-[collapsible=icon]:items-center group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:gap-1 " +
  "group-data-[collapsible=icon]:rounded-2xl group-data-[collapsible=icon]:p-1.5!";
const TILE_LABEL =
  "group-data-[collapsible=icon]:block group-data-[collapsible=icon]:w-full group-data-[collapsible=icon]:text-center! " +
  "group-data-[collapsible=icon]:text-[10px] group-data-[collapsible=icon]:leading-3 group-data-[collapsible=icon]:whitespace-normal!";

const matches = (pathname, url) => !!url && url !== "#" && (pathname === url || pathname.startsWith(`${url}/`));

// The one sidebar URL the page belongs to: the longest that matches, so
// /accounts/cash-book lights up "Cash book" and not also "Collections" (/accounts).
function activeUrl(items, pathname) {
  let best = null;
  for (const item of items) {
    for (const url of [item.url, ...(item.items ?? []).map((s) => s.url)]) {
      if (matches(pathname, url) && (!best || url.length > best.length)) best = url;
    }
  }
  return best;
}

function NavItem({ item, current }) {
  const subItems = item.items ?? [];
  const href = item.url !== "#" ? item.url : subItems[0]?.url ?? "#";
  const active = !!current && (item.url === current || subItems.some((s) => s.url === current));
  const Icon = item.icon;

  if (!subItems.length) {
    return (
      <SidebarMenuItem>
        <SidebarMenuButton asChild tooltip={item.title} isActive={active} className={TILE}>
          <Link href={href}>
            {Icon && <Icon className="group-data-[collapsible=icon]:size-5" />}
            <span className={TILE_LABEL}>{item.title}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    );
  }

  return (
    <Collapsible asChild defaultOpen={active} className="group/collapsible">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton tooltip={item.title} isActive={active} className={TILE}>
            {Icon && <Icon className="group-data-[collapsible=icon]:size-5" />}
            <span className={TILE_LABEL}>{item.title}</span>
            <ChevronRight className="ml-auto transition-transform duration-200 group-data-[collapsible=icon]:hidden group-data-[state=open]/collapsible:rotate-90" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub className="border-primary-foreground/20">
            {subItems.map((sub) => (
              <SidebarMenuSubItem key={sub.url}>
                <SidebarMenuSubButton
                  asChild
                  isActive={sub.url === current}
                  className="text-primary-foreground/80 hover:bg-primary-foreground/10 hover:text-primary-foreground data-[active=true]:bg-primary-foreground/20 data-[active=true]:text-primary-foreground"
                >
                  <Link href={sub.url}>
                    <span>{sub.title}</span>
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}

// Sidebar items grouped under their group label (BW Task's nav).
export function NavMain({ items }) {
  const pathname = usePathname();
  const { id } = useParams();
  const path = id ? pathname.replace(id, "[id]") : pathname;
  const groups = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      const key = item.group || "General";
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return [...map.entries()];
  }, [items]);
  const current = activeUrl(items, path);

  return groups.map(([group, groupItems]) => (
    <SidebarGroup key={group} className="group-data-[collapsible=icon]:px-1.5">
      <SidebarGroupLabel className="text-primary-foreground/65">{group}</SidebarGroupLabel>
      <SidebarMenu className="group-data-[collapsible=icon]:gap-1">
        {groupItems.map((item) => (
          <NavItem key={item.title} item={item} current={current} />
        ))}
      </SidebarMenu>
    </SidebarGroup>
  ));
}
