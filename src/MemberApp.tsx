import { useEffect, useState } from 'react'
import WalletPage from './pages/Wallet'
import IncomeDashboard from './pages/IncomeDashboard'
import IncomeReport from './pages/IncomeReport'
import Withdrawal from './pages/Withdrawal'
import Profile from './pages/Profile'
import WithdrawalReport from './WithdrawalReport'
import DirectMembers from './pages/DirectMembers'
import MyTeam from './pages/MyTeam'
import HelpSupport from './pages/HelpSupport'
import MatchingIncome from './pages/MatchingIncome'
import FundStatus from './pages/FundStatus'
import SettingsPage from './pages/Settings'
import FundRequest from './pages/FundRequest'
import Investment from './pages/Investment'
import { supabase } from './services/supabase'
import ROIIncome from './pages/ROIIncome'
import EWalletReport from './pages/EWalletReport'
import DirectIncome from './pages/DirectIncome'
import {
  LayoutDashboard,
  Wallet,
  Users,
  User,
  LogOut,
  Menu,
  X,
  TrendingUp,
  ArrowDownToLine,
  ArrowUpFromLine,
  Gift,
  Network,
  FileText,
  Bell,
  Search,
  ChevronDown,
  IndianRupee,
  CalendarDays,
  CircleDollarSign,
  CreditCard,
  Activity,
  UserPlus,
  MessageSquare,
  Lock,
  RefreshCw,
  Ticket,
  Receipt
} from 'lucide-react'

import './App.css'

type MemberProfile = {
  full_name: string
  user_id: string
  phone?: string
  role: string
  registration_status?: string
}

const navigation = [
  {
    title: 'MAIN',
    items: [
      { name: 'Dashboard', icon: LayoutDashboard },
      { name: 'New Registration', icon: UserPlus }
    ]
  },
  {
  title: 'ACCOUNT & FINANCE',
  items: [
    { name: 'Profile Update', icon: User },
    { name: 'Wallet Detail Update', icon: Wallet },
    { name: 'E-Wallet Report', icon: Receipt },
    { name: 'Change Password', icon: Lock }
  ]
},
 {
  title: 'MANAGE FUNDS',
  items: [
    { name: 'Fund Request', icon: CreditCard },
    { name: 'Fund Status', icon: Activity },
    { name: 'Fund Report', icon: FileText },
    { name: 'Member Topup', icon: IndianRupee },
    { name: 'Investment', icon: TrendingUp }
  ]
},
  {
    title: 'EARNINGS REPORT',
    items: [
      { name: 'Direct Income', icon: TrendingUp },
      { name: 'ROI Income', icon: CircleDollarSign },
      { name: 'Matching Income', icon: Network },
      { name: 'All Income Statement', icon: Receipt }
    ]
  },
  {
    title: 'WITHDRAWALS',
    items: [
      { name: 'Withdraw Request', icon: ArrowUpFromLine },
      { name: 'Withdraw Report', icon: ArrowDownToLine }
    ]
  },
  {
    title: 'NETWORK & TEAM',
    items: [
      { name: 'Direct Members', icon: Users },
      { name: 'Team Report', icon: Network }
    ]
  },
  {
    title: 'HELP & SUPPORT',
    items: [
      { name: 'Open Ticket', icon: Ticket },
      { name: 'My Support Tickets', icon: MessageSquare }
    ]
  }
]

const stats = [
  {
    title: 'TOTAL INCOME',
    value: '₹1,42,337.32',
    icon: TrendingUp,
    color: 'green',
    subtitle: 'All income records'
  },
  {
    title: 'WALLET BALANCE',
    value: '₹46,337.32',
    icon: Wallet,
    color: 'blue',
    subtitle: 'Available balance'
  },
  {
    title: 'TOTAL WITHDRAWAL',
    value: '₹96,000.00',
    icon: ArrowUpFromLine,
    color: 'purple',
    subtitle: 'Total withdrawn'
  },
  {
    title: 'DIRECT MEMBERS',
    value: '24',
    icon: Users,
    color: 'orange',
    subtitle: 'Your direct network'
  }
]

function MemberApp() {
  const [activePage, setActivePage] = useState('Dashboard')
  const [openGroup, setOpenGroup] = useState<string | null>('MAIN')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [profile, setProfile] = useState<MemberProfile | null>(null)
  const [profileLoading, setProfileLoading] = useState(true)

  useEffect(() => {
    const loadMemberProfile = async () => {
      try {
        const {
          data: { user },
          error: userError
        } = await supabase.auth.getUser()

        if (userError) throw userError

        if (!user) {
          setProfile(null)
          return
        }

        const { data, error } = await supabase
          .from('profiles')
          .select(
            'full_name, user_id, phone, role, registration_status'
          )
          .eq('id', user.id)
          .single()

        if (error) throw error

        setProfile(data)
      } catch (error) {
        console.error('Member profile loading failed:', error)
      } finally {
        setProfileLoading(false)
      }
    }

    loadMemberProfile()
  }, [])

  const memberName = profile?.full_name || 'Member'
  const memberId = profile?.user_id || 'Not Available'
  const memberInitial = memberName.charAt(0).toUpperCase()

  const accountStatus =
    profile?.registration_status === 'rejected'
      ? 'Rejected'
      : profile?.registration_status === 'pending'
        ? 'Pending'
        : 'Active'

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut()

    if (error) {
      alert('Logout failed: ' + error.message)
    }
  }

  const renderDashboard = () => (
    <div className="dashboard-body">

      <div className="welcome-section">
        <div>
          <h1>
            Hello, {profileLoading ? 'Loading...' : memberName}! 👋
          </h1>
          <p>Here's what's happening with your account today.</p>
        </div>

        <div className="date-badge">
          <CalendarDays size={17} />
          <span>Member Dashboard</span>
        </div>
      </div>

      <div className="member-banner">

        <div className="member-info">
          <div className="member-icon">
            <User size={27} />
          </div>

          <div>
            <span>MEMBER ID</span>
            <h2>{memberId}</h2>
            <p>{memberName}</p>
          </div>
        </div>

        <div className="member-status">
          <span>ACCOUNT STATUS</span>
          <strong>
            <i></i>
            {profileLoading ? 'Loading...' : accountStatus}
          </strong>
        </div>

        <div className="member-plan">
          <span>MEMBERSHIP</span>
          <h3>Basic Plan</h3>
        </div>

      </div>

      <div className="section-title">
        <div>
          <h2>Financial Overview</h2>
          <p>Your account summary</p>
        </div>
      </div>

      <div className="stats-grid">

        {stats.map((stat) => {
          const Icon = stat.icon

          return (
            <div className="stat-card" key={stat.title}>

              <div className={`stat-icon ${stat.color}`}>
                <Icon size={24} />
              </div>

              <div className="stat-details">
                <p>{stat.title}</p>
                <h2>{stat.value}</h2>
                <span>{stat.subtitle}</span>
              </div>

            </div>
          )
        })}

      </div>

      <div className="section-title">
        <div>
          <h2>Income Breakdown</h2>
          <p>Your different income categories</p>
        </div>
      </div>

      <div className="income-grid">

        <div className="income-card">
          <div className="income-card-top">
            <div className="income-icon green">
              <Gift size={22} />
            </div>
            <span>Signup Bonus</span>
          </div>
          <h2>₹0.00</h2>
          <p>Registration income</p>
        </div>

        <div className="income-card">
          <div className="income-card-top">
            <div className="income-icon blue">
              <Users size={22} />
            </div>
            <span>Direct Income</span>
          </div>
          <h2>₹0.00</h2>
          <p>Referral income</p>
        </div>

        <div className="income-card">
          <div className="income-card-top">
            <div className="income-icon purple">
              <CircleDollarSign size={22} />
            </div>
            <span>ROI Income</span>
          </div>
          <h2>₹0.00</h2>
          <p>Daily ROI income</p>
        </div>

        <div className="income-card">
          <div className="income-card-top">
            <div className="income-icon orange">
              <Network size={22} />
            </div>
            <span>Matching Income</span>
          </div>
          <h2>₹0.00</h2>
          <p>Daily matching income</p>
        </div>

      </div>

      <div className="section-title">
        <div>
          <h2>Investment Overview</h2>
          <p>Your investment information</p>
        </div>
      </div>

      <div className="investment-grid">

        <div className="investment-card">
          <div className="investment-heading">
            <div className="investment-icon">
              <CircleDollarSign size={24} />
            </div>
            <span>Basic Plan Investment</span>
          </div>

          <h2>₹0.00</h2>
          <p>Total basic plan investment</p>
        </div>

        <div className="investment-card">
          <div className="investment-heading">
            <div className="investment-icon">
              <TrendingUp size={24} />
            </div>
            <span>Basic ROI Income</span>
          </div>

          <h2>₹0.00</h2>
          <p>Basic plan ROI</p>
        </div>

        <div className="investment-card">
          <div className="investment-heading">
            <div className="investment-icon">
              <Wallet size={24} />
            </div>
            <span>FD Investment</span>
          </div>

          <h2>₹0.00</h2>
          <p>Total FD investment</p>
        </div>

        <div className="investment-card">
          <div className="investment-heading">
            <div className="investment-icon">
              <TrendingUp size={24} />
            </div>
            <span>FD ROI Income</span>
          </div>

          <h2>₹0.00</h2>
          <p>Fixed deposit ROI</p>
        </div>

      </div>

      <div className="referral-card">

        <div>
          <h2>My Referral Link</h2>
          <p>Share your referral link with others.</p>
        </div>

        <div className="referral-link">
          <input
            value="Registration link will appear here"
            readOnly
          />

          <button
            onClick={() =>
              alert('Referral link will be activated later.')
            }
          >
            Copy Link
          </button>
        </div>

      </div>

      <footer className="footer">
        © 2026 Dadaji Finance Portal. All Rights Reserved.
      </footer>

    </div>
  )

  const renderPage = () => {
    switch (activePage) {

      case 'Dashboard':
        return renderDashboard()

      case 'Profile Update':
        return <Profile />

      case 'Wallet Detail Update':
      case 'My Wallet':
        return <WalletPage />

      case 'Change Password':
        return <SettingsPage />

      case 'Fund Request':
        return <FundRequest />

      case 'Fund Status':
        return <FundStatus />

      case 'Withdraw Request':
        return <Withdrawal />

      case 'Withdraw Report':
        return <WithdrawalReport />

      case 'Direct Members':
        return <DirectMembers />

      case 'Team Report':
        return <MyTeam />

      case 'Open Ticket':
      case 'My Support Tickets':
        return <HelpSupport />

      case 'Direct Income':
  return <DirectIncome />

case 'ROI Income':
  return <ROIIncome />

case 'Matching Income':
  return <MatchingIncome />

case 'Income Dashboard':
  return <IncomeDashboard />

      case 'Income Report':
      case 'All Income Statement':
        return <IncomeReport />

       case 'Investment':
  return <Investment />

  case 'E-Wallet Report':
  return <EWalletReport />

      default:
        return (
          <div className="dashboard-body">

            <div className="section-title">
              <div>
                <h2>{activePage}</h2>
                <p>This section is being prepared.</p>
              </div>
            </div>

            <div className="stat-card">

              <div className="stat-icon blue">
                <RefreshCw size={24} />
              </div>

              <div className="stat-details">
                <h2>Coming Soon</h2>
                <p>
                  The {activePage} page is under development.
                </p>
                <span>We will activate this feature soon.</span>
              </div>

            </div>

          </div>
        )
    }
  }

  return (
    <div className="app-container">

      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>

        <div className="brand">

          <div className="brand-logo">
            <IndianRupee size={27} />
          </div>

          <div>
            <h2>DADAJI</h2>
            <span>FINANCE PORTAL</span>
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
            {memberInitial}
          </div>

          <div>
            <h4>{profileLoading ? 'Loading...' : memberName}</h4>
            <p>Member ID: {memberId}</p>
          </div>

        </div>

        <nav className="sidebar-nav">

          {navigation.map((group) => {

            const isOpen = openGroup === group.title

            return (
              <div className="nav-group" key={group.title}>

                <button
                  className={`nav-heading-toggle ${isOpen ? 'open' : ''}`}
                  onClick={() =>
                    setOpenGroup(isOpen ? null : group.title)
                  }
                >
                  <span className="nav-heading">
                    {group.title}
                  </span>

                  <ChevronDown
                    size={15}
                    className={`nav-chevron ${isOpen ? 'rotated' : ''}`}
                  />
                </button>

                <div className={`nav-group-items ${isOpen ? 'expanded' : ''}`}>

                  {group.items.map((item) => {

                    const Icon = item.icon

                    return (
                      <button
                        key={item.name}
                        className={`nav-item ${
                          activePage === item.name ? 'active' : ''
                        }`}
                        onClick={() => {
                          setActivePage(item.name)
                          setOpenGroup(group.title)
                          setSidebarOpen(false)
                        }}
                      >
                        <Icon size={19} />
                        <span>{item.name}</span>
                      </button>
                    )
                  })}

                </div>

              </div>
            )
          })}

          <div className="nav-group">

            <p className="nav-heading">
              SESSION
            </p>

            <button
              className="nav-item"
              onClick={handleLogout}
            >
              <LogOut size={19} />
              <span>Logout</span>
            </button>

          </div>

        </nav>
      </aside>

      <main className="main-content">

        <header className="topbar">

          <div className="topbar-left">

            <button
              className="menu-button"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={23} />
            </button>

            <div>
              <h2>{activePage}</h2>
              <p>Welcome to Dadaji Finance Portal</p>
            </div>

          </div>

          <div className="topbar-right">

            <div className="search-box">
              <Search size={18} />
              <input placeholder="Search anything..." />
            </div>

            <button className="notification-button">
              <Bell size={21} />
              <span></span>
            </button>

            <div className="topbar-user">

              <div className="small-avatar">
                {memberInitial}
              </div>

              <div>
                <h4>{profileLoading ? 'Loading...' : memberName}</h4>
                <p>Member</p>
              </div>

              <ChevronDown size={17} />

            </div>

          </div>

        </header>

        {renderPage()}

      </main>

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

    </div>
  )
}

export default MemberApp