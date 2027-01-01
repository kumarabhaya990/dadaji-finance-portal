import { useEffect, useState } from 'react'
import {
  Users,
  Search,
  RefreshCw,
  Mail,
  CalendarDays,
  ShieldCheck,
  UserCircle
} from 'lucide-react'

import { supabase } from '../services/supabase'

type Member = {
  id: string
  full_name: string | null
  email: string | null
  role: string
  created_at: string | null
    user_id: string | null
}

function AllMembers() {
  const [members, setMembers] = useState<Member[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchMembers = async () => {
    setLoading(true)
    setError('')

    try {
      const { data, error: fetchError } = await supabase.rpc(
        'get_admin_members'
      )

      if (fetchError) {
        throw fetchError
      }

      setMembers((data || []) as Member[])
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load members.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMembers()
  }, [])

  const filteredMembers = members.filter((member) => {
    const searchText = search.toLowerCase()

    return (
      (member.full_name || '').toLowerCase().includes(searchText) ||
      (member.email || '').toLowerCase().includes(searchText) ||
      member.id.toLowerCase().includes(searchText)
    )
  })

  return (
    <div className="dashboard-body">

      <div className="page-heading">
        <div>
          <h2>All Members</h2>
          <p>View and manage all registered portal members.</p>
        </div>

        <button
          className="refresh-button"
          onClick={fetchMembers}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="stats-grid">

        <div className="stat-card">
          <div className="stat-icon">
            <Users size={22} />
          </div>
          <div>
            <p>Total Members</p>
            <h3>{members.length}</h3>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <UserCircle size={22} />
          </div>
          <div>
            <p>Member Accounts</p>
            <h3>
              {members.filter((member) => member.role === 'member').length}
            </h3>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <ShieldCheck size={22} />
          </div>
          <div>
            <p>Administrators</p>
            <h3>
              {members.filter((member) => member.role === 'admin').length}
            </h3>
          </div>
        </div>

      </div>

      <div className="content-card">

        <div className="members-toolbar">
          <div>
            <h3>Registered Members</h3>
            <p>{filteredMembers.length} accounts found</p>
          </div>

          <div className="members-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search name, email or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="empty-state">
            <RefreshCw size={25} />
            <p>Loading members...</p>
          </div>
        ) : error ? (
          <div className="empty-state">
            <p>{error}</p>
            <button onClick={fetchMembers}>Try Again</button>
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="empty-state">
            <Users size={35} />
            <h3>No Members Found</h3>
            <p>No registered accounts match your search.</p>
          </div>
        ) : (
          <div className="members-table-wrapper">
            <table className="members-table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Member ID</th>
                  <th>Role</th>
                  <th>Registration Date</th>
                </tr>
              </thead>

              <tbody>
                {filteredMembers.map((member) => (
                  <tr key={member.id}>
                    <td>
                      <div className="member-info">
                        <div className="member-avatar">
                          {(member.full_name || 'M')
                            .charAt(0)
                            .toUpperCase()}
                        </div>

                        <div>
                          <strong>
                            {member.full_name || 'Unnamed Member'}
                          </strong>
                          <span>
                            <Mail size={13} />
                            {member.email || 'No email'}
                          </span>
                        </div>
                      </div>
                    </td>

                    <td>
  <span className="member-id">
    {member.user_id || 'N/A'}
  </span>
</td>
                    <td>
                      <span
                        className={`member-role ${
                          member.role === 'admin' ? 'admin-role' : ''
                        }`}
                      >
                        {member.role}
                      </span>
                    </td>

                    <td>
                      <span className="member-date">
                        <CalendarDays size={15} />
                        {member.created_at
                          ? new Date(member.created_at).toLocaleDateString(
                              'en-IN',
                              {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric'
                              }
                            )
                          : 'N/A'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </div>

      <div className="page-footer">
        © 2026 Dadaji Finance Portal. Admin Panel.
      </div>

    </div>
  )
}

export default AllMembers