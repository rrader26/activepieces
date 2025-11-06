import { ChevronRightIcon } from 'lucide-react';
import { ComponentType, SVGProps } from 'react';
import { useLocation } from 'react-router-dom';

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubItem,
} from '@/components/ui/sidebar-shadcn';

import { ApSidebarItem, SidebarItemType } from './ap-sidebar-item';

export type SidebarGeneralItemType = SidebarItemType | SidebarGroupType;

export type SidebarGroupType = {
  name?: string;
  label: string;
  icon?: ComponentType<SVGProps<SVGSVGElement>>;
  items: SidebarGeneralItemType[];
  type: 'group';
  open: boolean;
  setOpen: (open: boolean) => void;
  isActive?: (pathname: string) => boolean;
  show?: boolean;
  isSubItem?: boolean;
};

export function ApSidebareGroup(item: SidebarGroupType) {
  const location = useLocation();
  return (
    <Collapsible
      defaultOpen={item.isActive?.(location.pathname)}
      className="group/collapsible"
      onOpenChange={(open) => item.setOpen(open)}
    >
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton className="px-2 mb-1 py-5">
            {item.icon && <item.icon className="size-4" />}
            <span>{item.label}</span>
            <ChevronRightIcon
              className={`${item.open && 'rotate-90'} ml-auto duration-150`}
            />
          </SidebarMenuButton>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <SidebarMenuSub>
            {item.items.map(
              (subItem, index) => {
                if (!subItem.show) return null;
                
                if (subItem.type === 'group') {
                  // Render nested group
                  return (
                    <div key={subItem.label || index} className="pl-4">
                      <ApSidebareGroup {...subItem} />
                    </div>
                  );
                } else {
                  // Render link
                  return (
                    <SidebarMenuSubItem key={subItem.label || index}>
                      <SidebarMenuButton asChild>
                        <ApSidebarItem
                          to={subItem.to}
                          label={subItem.label}
                          icon={subItem.icon}
                          notification={subItem.notification}
                          locked={subItem.locked}
                          isActive={subItem.isActive}
                          type={subItem.type}
                        />
                      </SidebarMenuButton>
                    </SidebarMenuSubItem>
                  );
                }
              },
            )}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}
