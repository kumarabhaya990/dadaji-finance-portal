import { useEffect, useRef, useState } from 'react'
import {
  Menu,
  ChevronDown,
  User,
  Settings,
  LogOut,
  X,
  Mail,
  ShieldCheck,
  Copy,
  Check
} from 'lucide-react'

import UpdateRecord from './UpdateRecord'
import AdminSidebar from './AdminSidebar'
import AdminDashboard from './AdminDashboard'
import AllMembers from './AllMembers'
import InvestmentManagement from './InvestmentManagement'
import PasswordCheck from './PasswordCheck'
import AddNews from './AddNews'
import ApproveKYC from './ApproveKYC'
import HeadingNews from './HeadingNews'
import EWalletReport from './EWalletReport'
import AddBankDetail from './AddBankDetail'
import MemberBlock from './MemberBlock'
import MatchingIncomeManagement from '../MatchingIncomeManagement'
import AdminNotifications from './AdminNotifications'
import IDRetopup from './IDRetopup'
import ChangePassword from './ChangePassword'
import ROIManagement from './ROIManagement'
import SuccessWithdrawal from './SuccessWithdrawal'
import NewRequest from './NewRequest'
import RejectWithdrawal from './RejectWithdrawal'
import FundTransferDebit from './FundTransferDebit'
import ActiveTeam from './ActiveTeam'
import NotActiveTeam from './NotActiveTeam'
import FundReport from './FundReport'
import FundWalletReport from './FundWalletReport'
import PendingWithdrawal from './PendingWithdrawal'
import AllIncomeReport from './AllIncomeReport'
import BinaryPlacement from './BinaryPlacement'
import AdminTickets from './AdminTickets'

import { supabase } from '../services/supabase'
import '../App.css'
import './AdminProfileDropdown.css'

function AdminApp() {
  const [activePage, setActivePage] = useState('Admin Dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const [adminName, setAdminName] = useState('Administrator')
  const [adminRole, setAdminRole] = useState('Admin')
  const [adminEmail, setAdminEmail] = useState('')
  const [adminUserId, setAdminUserId] = useState('')
  const [profileLoading, setProfileLoading] = useState(true)

  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [profileModalOpen, setProfileModalOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  const profileRef = useRef<HTMLDivElement>(null)

  // Fetch logged-in admin profile
  useEffect(() => {
    const fetchAdminProfile = async () => {
      try {
        const {
          data: { user },
          error: authError
        } = await supabase.auth.getUser()

        if (authError) throw authError

        if (!user) {
          setProfileLoading(false)
          return
        }

        setAdminEmail(user.email || '')

        const { data: profile, error } = await supabase
          .from('profiles')
          .select('full_name, role, user_id')
          .eq('id', user.id)
          .maybeSingle()

        if (error) throw error

        if (profile) {
          setAdminName(
            profile.full_name ||
            user.user_metadata?.full_name ||
            user.email?.split('@')[0] ||
            'Administrator'
          )

          setAdminRole(
            profile.role
              ? profile.role.charAt(0).toUpperCase() +
                profile.role.slice(1)
              : 'Admin'
          )

          setAdminUserId(profile.user_id || '')
        } else {
          setAdminName(
            user.user_metadata?.full_name ||
            user.email?.split('@')[0] ||
            'Administrator'
          )
        }
      } catch (error) {
        console.error('Admin profile loading error:', error)
      } finally {
        setProfileLoading(false)
      }
    }

    fetchAdminProfile()
  }, [])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        profileRef.current &&
        !profileRef.current.contains(event.target as Node)
      ) {
        setProfileMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
    }
  }, [])

  // Close modal with Escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfileModalOpen(false)
        setProfileMenuOpen(false)
      }
    }

    document.addEventListener('keydown', handleEscape)

    return () => {
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  const getInitial = () => {
    return adminName.trim().charAt(0).toUpperCase() || 'A'
  }

  // Open profile details
  const handleProfileDetails = () => {
    setProfileMenuOpen(false)
    setProfileModalOpen(true)
  }

  // Account settings
  const handleAccountSettings = () => {
    setProfileMenuOpen(false)
    setActivePage('Change Password')
  }

  // Logout
  const handleLogout = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to logout from the Admin Panel?'
    )

    if (!confirmed) return

    const { error } = await supabase.auth.signOut()

    if (error) {
      alert('Logout failed: ' + error.message)
    }
  }

  // Copy User ID
  const handleCopyUserId = async () => {
    if (!adminUserId) return

    try {
      await navigator.clipboard.writeText(adminUserId)
      setCopied(true)

      setTimeout(() => {
        setCopied(false)
      }, 2000)
    } catch {
      alert('Unable to copy User ID.')
    }
  }

  const renderPage = () => {
    const currentPage = activePage.trim().toLowerCase()

    switch (currentPage) {
      case 'admin dashboard':
        return <AdminDashboard />

      case 'all members':
        return <AllMembers />

      case 'update record':
        return <UpdateRecord />

      case 'password check':
        return <PasswordCheck />

      case 'approve kyc':
        return <ApproveKYC />

      case 'add news':
        return <AddNews />

      case 'heading news':
        return <HeadingNews />

      case 'add bank detail':
        return <AddBankDetail />

      case 'member block/unblock':
        return <MemberBlock />

      case 'id retopup':
        return <IDRetopup />

      case 'binary placement':
        return <BinaryPlacement />

      case 'new request':
        return <NewRequest />

      case 'fund transfer/debit':
        return <FundTransferDebit />

      case 'fund report':
        return <FundReport />

      case 'pending':
        return <PendingWithdrawal />

      case 'success':
        return <SuccessWithdrawal />

      case 'reject':
        return <RejectWithdrawal />

      case 'active team':
        return <ActiveTeam />

      case 'not active team':
        return <NotActiveTeam />

      case 'fund wallet report':
        return <FundWalletReport />

      case 'e wallet report':
        return <EWalletReport />

      case 'all income report':
        return <AllIncomeReport />

      case 'investment management':
        return <InvestmentManagement />

      case 'roi management':
        return <ROIManagement />

      case 'matching income management':
        return <MatchingIncomeManagement />

      case 'ticket manage':
        return <AdminTickets />

      case 'change password':
        return <ChangePassword />

      default:
        return (
          <div className="dashboard-body">
            <div className="page-heading">
              <div>
                <h2>{activePage}</h2>
                <p>
                  Manage {activePage.toLowerCase()} from the admin panel.
                </p>
              </div>
            </div>

            <div className="content-card">
              <div className="empty-state">
                <h3>{activePage}</h3>
                <p>
                  This section will be developed in the next steps.
                </p>
              </div>
            </div>

            <div className="page-footer">
              © 2027 Dadaji Finance Portal. Admin Panel.
            </div>
          </div>
        )
    }
  }

  return (
    <div className="app-container">

      <AdminSidebar
        activePage={activePage}
        setActivePage={setActivePage}
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
      />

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
              <p>Dadaji Finance Portal / Admin</p>
            </div>
          </div>

          <div className="topbar-right">

            <AdminNotifications onNavigate={setActivePage} />

            {/* Admin Profile Dropdown */}
            <div className="admin-profile-wrapper" ref={profileRef}>

              <button
                className={`topbar-user admin-profile-trigger ${
                  profileMenuOpen ? 'active' : ''
                }`}
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                aria-expanded={profileMenuOpen}
              >
                <div className="small-avatar">
                  {getInitial()}
                </div>

                <div className="admin-profile-trigger-info">
                  <h4>
                    {profileLoading ? 'Loading...' : adminName}
                  </h4>
                  <p>{adminRole}</p>
                </div>

                <ChevronDown
                  size={15}
                  className={profileMenuOpen ? 'profile-chevron-open' : ''}
                />
              </button>

              {profileMenuOpen && (
                <div className="admin-profile-dropdown">

                  <div className="profile-dropdown-header">
                    <div className="profile-dropdown-avatar">
                      {getInitial()}
                    </div>

                    <div>
                      <h3>{adminName}</h3>
                      <p>{adminEmail || 'Admin Account'}</p>
                      <span>{adminRole}</span>
                    </div>
                  </div>

                  <div className="profile-dropdown-divider" />

                  <button
                    className="profile-dropdown-item"
                    onClick={handleProfileDetails}
                  >
                    <User size={18} />
                    <span>
                      <strong>Profile Details</strong>
                      <small>View your account information</small>
                    </span>
                  </button>

                  <button
                    className="profile-dropdown-item"
                    onClick={handleAccountSettings}
                  >
                    <Settings size={18} />
                    <span>
                      <strong>Account Settings</strong>
                      <small>Change your password</small>
                    </span>
                  </button>

                  <div className="profile-dropdown-divider" />

                  <button
                    className="profile-dropdown-item profile-logout-item"
                    onClick={handleLogout}
                  >
                    <LogOut size={18} />
                    <span>
                      <strong>Logout</strong>
                      <small>Sign out from your account</small>
                    </span>
                  </button>

                </div>
              )}

            </div>

          </div>

        </header>

        {renderPage()}

      </main>

      {/* Profile Details Modal */}
      {profileModalOpen && (
        <div
          className="admin-profile-modal-overlay"
          onClick={() => setProfileModalOpen(false)}
        >
          <div
            className="admin-profile-modal"
            onClick={(event) => event.stopPropagation()}
          >

            <div className="admin-profile-modal-header">
              <div>
                <h2>Admin Profile</h2>
                <p>Your account information</p>
              </div>

              <button
                className="profile-modal-close"
                onClick={() => setProfileModalOpen(false)}
                aria-label="Close profile"
              >
                <X size={20} />
              </button>
            </div>

            <div className="profile-modal-user">
              <div className="profile-modal-avatar">
                {getInitial()}
              </div>

              <h3>{adminName}</h3>
              <span>{adminRole}</span>
            </div>

            <div className="profile-detail-list">

              <div className="profile-detail-row">
                <div className="profile-detail-icon">
                  <User size={18} />
                </div>

                <div className="profile-detail-content">
                  <small>Full Name</small>
                  <strong>{adminName}</strong>
                </div>
              </div>

              <div className="profile-detail-row">
                <div className="profile-detail-icon">
                  <Mail size={18} />
                </div>

                <div className="profile-detail-content">
                  <small>Email Address</small>
                  <strong>{adminEmail || 'Not available'}</strong>
                </div>
              </div>

              <div className="profile-detail-row">
                <div className="profile-detail-icon">
                  <ShieldCheck size={18} />
                </div>

                <div className="profile-detail-content">
                  <small>Account Role</small>
                  <strong>{adminRole}</strong>
                </div>
              </div>

              <div className="profile-detail-row">
                <div className="profile-detail-icon">
                  <User size={18} />
                </div>

                <div className="profile-detail-content">
                  <small>User ID</small>
                  <strong>
                    {adminUserId || 'Not assigned'}
                  </strong>
                </div>

                {adminUserId && (
                  <button
                    className="profile-copy-button"
                    onClick={handleCopyUserId}
                    title="Copy User ID"
                  >
                    {copied ? <Check size={17} /> : <Copy size={17} />}
                  </button>
                )}
              </div>

            </div>

            <button
              className="profile-modal-settings-button"
              onClick={() => {
                setProfileModalOpen(false)
                setActivePage('Change Password')
              }}
            >
              <Settings size={17} />
              Account Settings
            </button>

          </div>
        </div>
      )}

    </div>
  )
}

export default AdminApp