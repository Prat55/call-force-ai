import { Link } from '@inertiajs/react';
import { Bot, Building2, LayoutGrid, Package } from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import {
    Sidebar,
    SidebarContent,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { usePermission } from '@/hooks/use-permission';
import { dashboard } from '@/routes';
import { index as agentsIndex } from '@/routes/agents';
import { index as organizationsIndex } from '@/routes/organizations';
import { index as packagesIndex } from '@/routes/packages';
import type { NavItem } from '@/types';

export function AppSidebar() {
    const { can } = usePermission();

    const mainNavItems: NavItem[] = [
        ...(can('dashboard.view')
            ? [
                  {
                      title: 'Dashboard',
                      href: dashboard(),
                      icon: LayoutGrid,
                  },
              ]
            : []),
        ...(can('organizations.view')
            ? [
                  {
                      title: 'Organizations',
                      href: organizationsIndex(),
                      icon: Building2,
                  },
              ]
            : []),
        ...(can('agents.view')
            ? [
                  {
                      title: 'Agents',
                      href: agentsIndex(),
                      icon: Bot,
                  },
              ]
            : []),
        ...(can('packages.view')
            ? [
                  {
                      title: 'Packages',
                      href: packagesIndex(),
                      icon: Package,
                  },
              ]
            : []),
    ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>
        </Sidebar>
    );
}
