import { Link, useRouterState } from "@tanstack/react-router";
import { LogOut } from "lucide-react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { initials } from "@/lib/bank/format";

import { useBank } from "./bank-provider";
import { Logo } from "./logo";
import { NAV_ITEMS } from "./nav-items";

export function AppSidebar({ onLogout }: { onLogout: () => void }) {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const { user } = useBank();
  const collapsed = state === "collapsed" && !isMobile;
  const pathname = useRouterState({ select: (router) => router.location.pathname });

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 justify-center px-3">
        <Link to="/dashboard" onClick={() => setOpenMobile(false)} aria-label="NEXBANK home">
          <Logo compact={collapsed} />
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="text-[0.68rem] tracking-[0.14em] uppercase">
            Banking
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.to;
                return (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={item.title}
                      className="h-10 rounded-xl font-medium transition-colors data-[active=true]:font-semibold data-[active=true]:shadow-[inset_3px_0_0_var(--primary)]"
                    >
                      <Link to={item.to} onClick={() => setOpenMobile(false)}>
                        <item.icon className={active ? "text-primary-glow" : ""} />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="gap-2 p-3">
        {!collapsed && user && (
          <div className="flex items-center gap-3 rounded-xl border border-sidebar-border bg-background/40 p-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/20 text-xs font-bold text-primary-glow">
              {initials(user.fullName)}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold text-foreground">
                {user.fullName}
              </span>
              <span className="block truncate text-xs text-muted-foreground">{user.email}</span>
            </span>
          </div>
        )}
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip="Logout"
              onClick={onLogout}
              className="h-10 rounded-xl font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            >
              <LogOut />
              <span>Logout</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
