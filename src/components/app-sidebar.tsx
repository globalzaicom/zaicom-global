"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import {
  FolderKanbanIcon,
  BriefcaseIcon,
  ShoppingBagIcon,
  UsersIcon,
} from "lucide-react"

import { NavMain } from "@/components/nav-main"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { UserButton } from "@/components/auth/user/user-button"
import logo from "../../public/zaicom-logo.svg"

const publicNavMain = [
  {
    title: "Categories",
    url: "/categories",
    icon: <FolderKanbanIcon />,
  },
  {
    title: "Services",
    url: "/services",
    icon: <BriefcaseIcon />,
  },
]

const authenticatedNavMain = [
  {
    title: "Orders",
    url: "/orders",
    icon: <ShoppingBagIcon />,
  },
]

const adminNavMain = [
  {
    title: "Manage Users",
    url: "/users",
    icon: <UsersIcon />,
  },
]

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  role?: "user" | "admin" | "merchant"
}

export function AppSidebar({ role, ...props }: AppSidebarProps) {
  const navItems = React.useMemo(() => {
    if (!role) {
      return publicNavMain
    }

    if (role === "admin") {
      return [...publicNavMain, ...authenticatedNavMain, ...adminNavMain]
    }

    return [...publicNavMain, ...authenticatedNavMain]
  }, [role])

  return (
      <Sidebar collapsible="offcanvas" {...props}>
        <SidebarHeader>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                  size="lg"
                  className="data-[slot=sidebar-menu-button]:p-1.5!"
                  render={<Link href="/" />}
              >
                <Image
                    src={logo}
                    alt="Zaicom Global Logo"
                    height={64}
                    width={64}
                    className="h-7 w-auto shrink-0 object-contain"
                />
                <span className="text-base font-semibold">Zaicom Global</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>
        <SidebarContent>
          <NavMain items={navItems} />
        </SidebarContent>
        <SidebarFooter>
          <UserButton />
        </SidebarFooter>
      </Sidebar>
  )
}