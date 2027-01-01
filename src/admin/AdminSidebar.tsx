import { useEffect, useState } from 'react'
import {
  LayoutDashboard,
  Users,
  UserCog,
  KeyRound,
  ShieldCheck,
  Newspaper,
  Landmark,
  UserX,
  RefreshCw,
  Wallet,
  ArrowLeftRight,
  FileText,
  ArrowDownToLine,
  CheckCircle,
  XCircle,
  Network,
  UserCheck,
  UserPlus,
  BarChart3,
  Ticket,
  LockKeyhole,
  LogOut,
  X,
  ChevronDown,
  GitBranch,
  TrendingUp,
  Percent
} from 'lucide-react'

import type { LucideIcon } from 'lucide-react'
import { supabase } from '../services/supabase'

type AdminSidebarProps = {
  activePage: string
  setActivePage: (page: string) => void
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
}

type NavigationChild = {
  name: string
  icon: LucideIcon | typeof ClockIcon | typeof TrendingIcon
}

type NavigationItem = {
  name: string
  label?: string
  icon: LucideIcon
  children?: NavigationChild[]
}

type NavigationGroup = {
  heading: string
  items: NavigationItem[]
}

function AdminSidebar({
  activePage,
  setActivePage,
  sidebarOpen,
  setSidebarOpen
}: AdminSidebarProps) {
  const [expandedMenus, setExpandedMenus] = useState<string[]>(['Member'])

  const [adminName, setAdminName] = useState('Administrator')
  const [adminRole, setAdminRole] = useState('Admin')

  useEffect(() => {
    const fetchAdminProfile = async () => {
      try {
        const {
          data: { user },
          error: authError
        } = await supabase.auth.getUser()

        if (authError) throw authError
        if (!user) return

        const { data: profile, error } = await supabase
          .from('profiles')
          .select('full_name, role')
          .eq('id', user.id)
          .maybeSingle()

        if (error) throw error

        setAdminName(
          profile?.full_name ||
          user.user_metadata?.full_name ||
          user.email?.split('@')[0] ||
          'Administrator'
        )

        if (profile?.role) {
          setAdminRole(
            profile.role.charAt(0).toUpperCase() +
            profile.role.slice(1)
          )
        }
      } catch (error) {
        console.error('Sidebar admin profile error:', error)
      }
    }

    fetchAdminProfile()
  }, [])

  const adminInitial =
    adminName.trim().charAt(0).toUpperCase() || 'A'

  const navigation: NavigationGroup[] = [
    {
      heading: 'MAIN MENU',
      items: [
        {
          name: 'Admin Dashboard',
          label: 'Home',
          icon: LayoutDashboard
        }
      ]
    },
    {
      heading: 'MANAGEMENT',
      items: [
        {
          name: 'Member',
          icon: Users,
          children: [
            { name: 'All Members', icon: Users },
            { name: 'Update Record', icon: UserCog },
            { name: 'Password Check', icon: KeyRound },
            { name: 'Approve KYC', icon: ShieldCheck },
            { name: 'Add News', icon: Newspaper },
            { name: 'Heading News', icon: FileText },
            { name: 'Add Bank Detail', icon: Landmark },
            { name: 'Member Block/Unblock', icon: UserX },
            { name: 'ID Retopup', icon: RefreshCw }
          ]
        },
        {
          name: 'Binary Placement',
          icon: GitBranch
        },
        {
          name: 'Investment Management',
          icon: TrendingUp
        },
        {
          name: 'ROI Management',
          icon: Percent
        },
        {
          name: 'Matching Income Management',
          icon: BarChart3
        },
        {
          name: 'Fund Management',
          icon: Wallet,
          children: [
            { name: 'New Request', icon: ArrowDownToLine },
            { name: 'Fund Transfer/Debit', icon: ArrowLeftRight },
            { name: 'Fund Report', icon: FileText }
          ]
        },
        {
          name: 'Bank Withdrawal',
          icon: Landmark,
          children: [
            { name: 'Pending', icon: ClockIcon },
            { name: 'Success', icon: CheckCircle },
            { name: 'Reject', icon: XCircle }
          ]
        },
        {
          name: 'All Team',
          icon: Network,
          children: [
            { name: 'Active Team', icon: UserCheck },
            { name: 'Not Active Team', icon: UserPlus }
          ]
        },
        {
          name: 'Wallet Report',
          icon: BarChart3,
          children: [
            { name: 'Fund Wallet Report', icon: Wallet },
            { name: 'E Wallet Report', icon: ArrowLeftRight },
            { name: 'All Income Report', icon: TrendingIcon }
          ]
        }
      ]
    },
    {
      heading: 'OTHER',
      items: [
        { name: 'Ticket Manage', icon: Ticket },
        { name: 'Change Password', icon: LockKeyhole }
      ]
    }
  ]

  const toggleMenu = (menu: string) => {
    setExpandedMenus(current =>
      current.includes(menu)
        ? current.filter(item => item !== menu)
        : [...current, menu]
    )
  }

  const handleNavigation = (page: string) => {
    setActivePage(page)

    const parentMenu = navigation
      .flatMap(group => group.items)
      .find(item =>
        item.children?.some(child => child.name === page)
      )

    if (parentMenu) {
      setExpandedMenus(current =>
        current.includes(parentMenu.name)
          ? current
          : [...current, parentMenu.name]
      )
    }

    setSidebarOpen(false)
  }

  const handleLogout = async () => {
    const confirmed = window.confirm('Are you sure you want to logout?')

    if (!confirmed) return

    const { error } = await supabase.auth.signOut()

    if (error) {
      window.alert('Logout failed. Please try again.')
      return
    }

    setSidebarOpen(false)
  }

  return (
    <>
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>

        <div className="brand">
          <div className="brand-logo">
            <Wallet size={23} />
          </div>

          <div>
            <h2>DADAJI</h2>
            <span>FINANCE ADMIN</span>
          </div>

          <button
            className="close-sidebar"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={22} />
          </button>
        </div>

        <div className="sidebar-profile">
          <div className="profile-avatar">
            {adminInitial}
          </div>

          <div>
            <h4>{adminName}</h4>
            <p>{adminRole}</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          {navigation.map(group => (
            <div className="nav-group" key={group.heading}>
              <p className="nav-heading">{group.heading}</p>

              {group.items.map(item => {
                const Icon = item.icon
                const hasChildren = Boolean(item.children)
                const isExpanded = expandedMenus.includes(item.name)

                const isActive =
                  activePage.toLowerCase() === item.name.toLowerCase()

                return (
                  <div className="nav-parent" key={item.name}>

                    <button
                      className={`nav-item ${
                        isActive || (hasChildren && isExpanded)
                          ? 'active'
                          : ''
                      }`}
                      onClick={() =>
                        hasChildren
                          ? toggleMenu(item.name)
                          : handleNavigation(item.name)
                      }
                    >
                      <Icon size={18} />

                      <span>{item.label ?? item.name}</span>

                      {hasChildren && (
                        <ChevronDown
                          size={16}
                          className={`submenu-arrow ${
                            isExpanded ? 'submenu-arrow-open' : ''
                          }`}
                        />
                      )}
                    </button>

                    {hasChildren && isExpanded && (
                      <div className="submenu">
                        {item.children?.map(child => {
                          const ChildIcon = child.icon

                          return (
                            <button
                              key={child.name}
                              className={`submenu-item ${
                                activePage.toLowerCase() ===
                                child.name.toLowerCase()
                                  ? 'active'
                                  : ''
                              }`}
                              onClick={() => handleNavigation(child.name)}
                            >
                              <ChildIcon size={16} />
                              <span>{child.name}</span>
                            </button>
                          )
                        })}
                      </div>
                    )}

                  </div>
                )
              })}
            </div>
          ))}
        </nav>

        <button className="logout-button" onClick={handleLogout}>
          <LogOut size={17} />
          Logout
        </button>

      </aside>
    </>
  )
}

function ClockIcon(props: { size?: number }) {
  return <span style={{ fontSize: props.size ? 16 : 14 }}>◷</span>
}

function TrendingIcon(props: { size?: number }) {
  return <span style={{ fontSize: props.size ? 16 : 14 }}>↗</span>
}

export default AdminSidebar