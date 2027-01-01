import { useEffect, useState } from 'react'
import { Users, ShieldCheck, ArrowRight } from 'lucide-react'

import MemberApp from './MemberApp'
import MemberAuth from './MemberAuth'
import AdminApp from './admin/AdminApp'
import AdminLogin from './admin/AdminLogin'
import { supabase } from './services/supabase'

import './App.css'

type Panel = 'none' | 'member-auth' | 'member' | 'admin-login' | 'admin'

function App() {
  const [selectedPanel, setSelectedPanel] = useState<Panel>('none')
  const [checkingSession, setCheckingSession] = useState(true)

  // Verify existing login session
  useEffect(() => {
    let active = true

    const checkSession = async () => {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession()

        if (error) throw error

        if (!session) {
          if (active) {
            setSelectedPanel('none')
            setCheckingSession(false)
          }
          return
        }

        const { data: profile, error: profileError } =
          await supabase
            .from('profiles')
            .select('role')
            .eq('id', session.user.id)
            .maybeSingle()

        if (profileError || !profile) {
          await supabase.auth.signOut()

          if (active) {
            setSelectedPanel('none')
            setCheckingSession(false)
          }
          return
        }

        if (active) {
          if (profile.role === 'admin') {
            setSelectedPanel('admin')
          } else if (profile.role === 'member') {
            setSelectedPanel('member')
          } else {
            await supabase.auth.signOut()
            setSelectedPanel('none')
          }

          setCheckingSession(false)
        }
      } catch (error) {
        console.error('Session verification failed:', error)

        if (active) {
          setSelectedPanel('none')
          setCheckingSession(false)
        }
      }
    }

    checkSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setSelectedPanel('none')
      }
    })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  // Verify member session after successful login or registration
  const handleMemberAuthSuccess = async () => {
    try {
      const {
        data: { session },
        error,
      } = await supabase.auth.getSession()

      if (error) throw error

      if (!session) {
        throw new Error('Login session not found.')
      }

      const { data: profile, error: profileError } =
        await supabase
          .from('profiles')
          .select('role')
          .eq('id', session.user.id)
          .maybeSingle()

      if (profileError || profile?.role !== 'member') {
        await supabase.auth.signOut()
        alert('Access denied. Member account not found.')
        setSelectedPanel('none')
        return
      }

      setSelectedPanel('member')
    } catch (error) {
      console.error('Member verification failed:', error)
      alert('Unable to verify member account. Please login again.')
      await supabase.auth.signOut()
      setSelectedPanel('none')
    }
  }

  if (checkingSession) {
    return (
      <div className="panel-selection">
        <div className="panel-selection-content">
          <h2>Loading Dadaji Finance Portal...</h2>
          <p>Verifying your session. Please wait.</p>
        </div>
      </div>
    )
  }

  // Member authentication screen
  if (selectedPanel === 'member-auth') {
    return (
      <MemberAuth
        onAuthSuccess={handleMemberAuthSuccess}
      />
    )
  }

  // Member dashboard
  if (selectedPanel === 'member') {
    return <MemberApp />
  }

  // Admin dashboard
  if (selectedPanel === 'admin') {
    return <AdminApp />
  }

  // Separate admin login
  if (selectedPanel === 'admin-login') {
    return (
      <AdminLogin
        onLogin={() => setSelectedPanel('admin')}
        onBack={() => setSelectedPanel('none')}
      />
    )
  }

  return (
    <div className="panel-selection">

      <div className="panel-selection-header">
        <div className="brand-logo">
          <ShieldCheck size={28} />
        </div>

        <h1>DADAJI</h1>
        <p>FINANCE PORTAL</p>
      </div>

      <div className="panel-selection-content">
        <h2>Welcome to Dadaji Finance Portal</h2>
        <p>Select your portal to continue</p>

        <div className="panel-selection-cards">

          <button
            className="panel-selection-card"
            onClick={() => setSelectedPanel('member-auth')}
          >
            <div className="panel-card-icon member">
              <Users size={30} />
            </div>

            <h3>Member Panel</h3>

            <p>
              Access your wallet, income, team and account.
            </p>

            <span>
              Member Login <ArrowRight size={18} />
            </span>
          </button>

          <button
            className="panel-selection-card"
            onClick={() => setSelectedPanel('admin-login')}
          >
            <div className="panel-card-icon admin">
              <ShieldCheck size={30} />
            </div>

            <h3>Admin Panel</h3>

            <p>
              Manage members, funds, withdrawals and reports.
            </p>

            <span>
              Admin Login <ArrowRight size={18} />
            </span>
          </button>

        </div>
      </div>

      <footer>
        © 2026 Dadaji Finance Portal. All Rights Reserved.
      </footer>

    </div>
  )
}

export default App