import { useEffect, useMemo, useState } from 'react'
import {
  Users,
  Search,
  Network,
  UserCheck,
  Layers,
  RefreshCw
} from 'lucide-react'

import { supabase } from '../services/supabase'
import '../App.css'
import './MyTeam.css'

type Member = {
  id: string
  user_id: string
  full_name: string
  phone: string | null
  created_at: string
  sponsor_id: string | null
  registration_status: string
  placement_status: string | null
  is_blocked: boolean
  level?: number
}

function MyTeam() {
  const [members, setMembers] = useState<Member[]>([])
  const [search, setSearch] = useState('')
  const [levelFilter, setLevelFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const isActive = (member: Member) =>
    member.registration_status === 'approved' &&
    member.placement_status === 'placed' &&
    !member.is_blocked

  const fetchTeam = async () => {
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
          sponsor_id,
          registration_status,
          placement_status,
          is_blocked
        `)
        .eq('role', 'member')

      if (fetchError) throw fetchError

      const allMembers = (data || []) as Member[]

      // Build complete referral hierarchy using sponsor_id.
      const team: Member[] = []
      const visited = new Set<string>([user.id])

      let currentLevelIds = [user.id]
      let level = 1

      while (currentLevelIds.length > 0) {
        const nextLevel = allMembers.filter(member =>
          member.sponsor_id !== null &&
          currentLevelIds.includes(member.sponsor_id) &&
          !visited.has(member.id)
        )

        if (nextLevel.length === 0) break

        nextLevel.forEach(member => {
          visited.add(member.id)
          team.push({ ...member, level })
        })

        currentLevelIds = nextLevel.map(member => member.id)
        level++
      }

      setMembers(team)
    } catch (err: any) {
      setError(err.message || 'Unable to load team members.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTeam()
  }, [])

  const activeCount = members.filter(isActive).length

  const levelOne = members.filter(m => m.level === 1).length


  const filteredMembers = useMemo(() => {
    return members.filter(member => {
      const query = search.toLowerCase()
  
      const matchesSearch =
        member.full_name?.toLowerCase().includes(query) ||
        member.user_id?.toLowerCase().includes(query) ||
        (member.sponsor_id || '').toLowerCase().includes(query)

      const active = isActive(member)

      const matchesStatus =
        !statusFilter ||
        (statusFilter === 'active' && active) ||
        (statusFilter === 'inactive' && !active)

      const matchesLevel =
        !levelFilter || String(member.level) === levelFilter

      return matchesSearch && matchesStatus && matchesLevel
    })
  }, [members, search, levelFilter, statusFilter])

  const formatDate = (date: string) =>
    new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })

  return (
    <div className="dashboard-body my-team-page">

      <div className="welcome-section">
        <div>
          <h1>My Team</h1>
          <p>View your complete team network and member levels.</p>
        </div>

        <button className="team-refresh-btn" onClick={fetchTeam}>
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="stats-grid">

        <div className="stat-card">
          <div className="stat-info">
            <p>Total Team Members</p>
            <h2>{members.length}</h2>
            <span>All referral levels</span>
          </div>
          <Network size={25} />
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <p>Level 1 Members</p>
            <h2>{levelOne}</h2>
            <span>Direct members</span>
          </div>
          <Users size={25} />
        </div>

        <div className="stat-card">
          <div className="stat-info">
            <p>Active Team Members</p>
            <h2>{activeCount}</h2>
            <span>Approved and placed</span>
          </div>
          <UserCheck size={25} />
        </div>

      </div>

      <div className="content-card">

        <div className="section-heading">
          <h2>Team Level Overview</h2>
        </div>

        <div className="stats-grid">

          {[1, 2, 3].map(level => {
            const count = members.filter(
              member => member.level === level
            ).length

            return (
              <div className="stat-card" key={level}>
                <div className="stat-info">
                  <p>Level {level}</p>
                  <h2>{count}</h2>
                  <span>
                    {level === 1
                      ? 'Direct team'
                      : `Level ${level} referrals`}
                  </span>
                </div>
                <Layers size={22} />
              </div>
            )
          })}

        </div>

      </div>

      <div className="content-card">

        <div className="section-heading">
          <h2>Team Members List</h2>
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
            value={levelFilter}
            onChange={e => setLevelFilter(e.target.value)}
          >
            <option value="">All Levels</option>
            <option value="1">Level 1</option>
            <option value="2">Level 2</option>
            <option value="3">Level 3</option>
          </select>

          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
          >
            <option value="">All Status</option>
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
                <th>Sponsor ID</th>
                <th>Level</th>
                <th>Joining Date</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan={6} className="empty-table">
                    Loading team...
                  </td>
                </tr>
              ) : filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-table">
                    <Users size={30} />
                    <p>No team members found.</p>
                  </td>
                </tr>
              ) : (
                filteredMembers.map(member => (
                  <tr key={member.id}>
                    <td>{member.user_id}</td>
                    <td>{member.full_name}</td>
                    <td>{member.sponsor_id || '-'}</td>
                    <td>
                      <span className="team-level">
                        Level {member.level}
                      </span>
                    </td>
                    <td>{formatDate(member.created_at)}</td>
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

export default MyTeam