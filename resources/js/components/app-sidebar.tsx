import { Link } from '@inertiajs/react';
import {
    Bot,
    Building2,
    CreditCard,
    DollarSign,
    LayoutGrid,
    Package,
    PhoneOutgoing,
} from 'lucide-react';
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
import { index as campaignsIndex } from '@/routes/campaigns';
import { index as financeIndex } from '@/routes/finance';
import { index as organizationsIndex } from '@/routes/organizations';
import { index as packagesIndex } from '@/routes/packages';
import { index as paymentsIndex } from '@/routes/payments';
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
        ...(can('payments.view')
            ? [
                  {
                      title: 'Payments',
                      href: paymentsIndex(),
                      icon: CreditCard,
                  },
              ]
            : []),
        ...(can('finance.view')
            ? [
                  {
                      title: 'Finance',
                      href: financeIndex(),
                      icon: DollarSign,
                  },
              ]
            : []),
        ...(can('campaigns.view')
            ? [
                  {
                      title: 'Campaigns',
                      href: campaignsIndex(),
                      icon: PhoneOutgoing,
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
