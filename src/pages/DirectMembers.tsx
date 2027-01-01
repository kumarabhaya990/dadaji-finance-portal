import { useEffect, useMemo, useState } from 'react'
import {
  Users,
  Search,
  UserCheck,
  UserX,
  RefreshCw
} from 'lucide-react'

import { supabase } from '../services/supabase'
import '../App.css'
import './DirectMembers.css'

type Member = {
  id: string
  user_id: string
  full_name: string
  phone: string | null
  created_at: string
  registration_status: string
  placement_status: string | null
  is_blocked: boolean
}

function DirectMembers() {
  const [members, setMembers] = useState<Member[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const isActive = (member: Member) =>
    member.registration_status === 'approved' &&
    member.placement_status === 'placed' &&
    !member.is_blocked

  const fetchMembers = async () => {
    setLoading(true)
    setError('')

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser()

      if (authError) throw authError

      const user = authData.user

      if (!user) {
        throw new Error('Please login again.')
      }

      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select(`
          id,
          user_id,
          full_name,
          phone,
          created_at,
          registration_status,
          placement_status,
          is_blocked
        `)
        .eq('role', 'member')
        .eq('sponsor_id', user.id)
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError

      setMembers((data || []) as Member[])
    } catch (err: any) {
      setError(err.message || 'Unable to load direct members.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMembers()
  }, [])

  const activeCount = members.filter(isActive).length
  const inactiveCount = members.length - activeCount

  const filteredMembers = useMemo(() => {
    return members.filter(member => {
      const query = search.toLowerCase()

      const matchesSearch =
        member.full_name?.toLowerCase().includes(query) ||
        member.user_id?.toLowerCase().includes(query)

      const active = isActive(member)

      const matchesStatus =
        !statusFilter ||
        (statusFilter === 'active' && active) ||
        (statusFilter === 'inactive' && !active)

      return matchesSearch && matchesStatus
    })
  }, [members, search, statusFilter])

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })

  return (
    <div className="dashboard-body direct-members-page">

      <div className="welcome-section">
        <div>
          <h1>My Direct Members</h1>
          <p>View your directly referred members.</p>
        </div>

        <button className="team-refresh-btn" onClick={fetchMembers}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="stats-grid">

        <div className="stat-card">
          <div className="stat-info">
            <p>Total Direct Members</p>
            <h2>{members.length}</h2>
            <span>All direct referrals</span>
          </div>
          <Users size={25} />
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <p>Active Members</p>
            <h2>{activeCount}</h2>
            <span>Approved and placed</span>
          </div>
          <UserCheck size={25} />
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <p>Inactive Members</p>
            <h2>{inactiveCount}</h2>
            <span>Pending, blocked or inactive</span>
          </div>
          <UserX size={25} />
        </div>

      </div>

      <div className="content-card">

        <div className="section-heading">
          <h2>Direct Members List</h2>
        </div>

        <div className="report-filters">

          <div className="search-box">
            <Search size={16} />

            <input
              type="text"
              placeholder="Search member name or ID..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="">All Members</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>

        </div>

        {error && (
          <div className="team-error">{error}</div>
        )}

        <div className="table-wrapper">
          <table className="data-table">

            <thead>
              <tr>
                <th>Member ID</th>
                <th>Member Name</th>
                <th>Joining Date</th>
                <th>Mobile Number</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan={5} className="empty-table">
                    Loading members...
                  </td>
                </tr>
              ) : filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="empty-table">
                    <Users size={30} />
                    <p>No direct members found.</p>
                  </td>
                </tr>
              ) : (
                filteredMembers.map(member => (
                  <tr key={member.id}>
                    <td>{member.user_id}</td>
                    <td>{member.full_name}</td>
                    <td>{formatDate(member.created_at)}</td>
                    <td>{member.phone || '-'}</td>
                    <td>
                      <span className={`team-status ${
                        isActive(member) ? 'active' : 'inactive'
                      }`}>
                        {isActive(member) ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </tr>
                ))
              )}

            </tbody>

          </table>
        </div>

      </div>

      <div className="dashboard-footer">
        © 2027 DADAJI FINANCE PORTAL. All Rights Reserved.
      </div>

    </div>
  )
}

export default DirectMembers