import { useEffect, useMemo, useState } from 'react'
import {
  Users,
  UserX,
  Clock,
  XCircle,
  ShieldBan,
  Search,
  RefreshCw,
  Download,
  CalendarDays
} from 'lucide-react'
import { supabase } from '../services/supabase'

type Profile = {
  id: string
  user_id: string | null
  full_name: string | null
  phone: string | null
  role: string
  registration_status: string
  is_blocked: boolean | null
  blocked_reason: string | null
  sponsor_id: string | null
  created_at: string
}

type TeamMember = Profile & {
  sponsor?: Profile
  directTeamCount: number
  memberStatus: string
}

export default function NotActiveTeam() {
  const [members, setMembers] = useState<TeamMember[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchTeam = async () => {
    setLoading(true)

    const { data, error } = await supabase
      .from('profiles')
      .select(`
        id,
        user_id,
        full_name,
        phone,
        role,
        registration_status,
        is_blocked,
        blocked_reason,
        sponsor_id,
        created_at
      `)
      .eq('role', 'member')
      .order('created_at', { ascending: false })

    if (error) {
      alert(error.message)
      setLoading(false)
      return
    }

    const allMembers = (data || []) as Profile[]

    const inactiveMembers = allMembers.filter(member =>
      member.is_blocked === true ||
      member.registration_status !== 'approved'
    )

    const profileMap = new Map(
      allMembers.map(member => [member.id, member])
    )

    const teamCounts: Record<string, number> = {}

    allMembers.forEach(member => {
      if (member.sponsor_id) {
        teamCounts[member.sponsor_id] =
          (teamCounts[member.sponsor_id] || 0) + 1
      }
    })

    const formattedMembers: TeamMember[] = inactiveMembers.map(member => {
      let memberStatus = 'INACTIVE'

      if (member.is_blocked) {
        memberStatus = 'BLOCKED'
      } else if (member.registration_status === 'pending') {
        memberStatus = 'PENDING'
      } else if (member.registration_status === 'rejected') {
        memberStatus = 'REJECTED'
      }

      return {
        ...member,
        sponsor: member.sponsor_id
          ? profileMap.get(member.sponsor_id)
          : undefined,
        directTeamCount: teamCounts[member.id] || 0,
        memberStatus
      }
    })

    setMembers(formattedMembers)
    setLoading(false)
  }

  useEffect(() => {
    fetchTeam()
  }, [])

  const pendingCount = members.filter(
    member => member.memberStatus === 'PENDING'
  ).length

  const rejectedCount = members.filter(
    member => member.memberStatus === 'REJECTED'
  ).length

  const blockedCount = members.filter(
    member => member.memberStatus === 'BLOCKED'
  ).length

  const filteredMembers = useMemo(() => {
    return members.filter(member => {
      const query = search.toLowerCase()

      const matchesSearch =
        (member.user_id || '').toLowerCase().includes(query) ||
        (member.full_name || '').toLowerCase().includes(query) ||
        (member.phone || '').toLowerCase().includes(query) ||
        (member.sponsor?.user_id || '').toLowerCase().includes(query) ||
        (member.sponsor?.full_name || '').toLowerCase().includes(query)

      const joiningDate = member.created_at.slice(0, 10)

      const matchesStatus =
        statusFilter === 'all' ||
        member.memberStatus === statusFilter

      return (
        matchesSearch &&
        matchesStatus &&
        (!fromDate || joiningDate >= fromDate) &&
        (!toDate || joiningDate <= toDate)
      )
    })
  }, [members, search, statusFilter, fromDate, toDate])

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  const exportCSV = () => {
    const headers = [
      'Member UID',
      'Member Name',
      'Phone',
      'Sponsor UID',
      'Sponsor Name',
      'Direct Team',
      'Registration Status',
      'Member Status',
      'Blocked Reason',
      'Joining Date'
    ]

    const rows = filteredMembers.map(member => [
      member.user_id || '',
      member.full_name || '',
      member.phone || '',
      member.sponsor?.user_id || '',
      member.sponsor?.full_name || '',
      member.directTeamCount,
      member.registration_status,
      member.memberStatus,
      member.blocked_reason || '',
      member.created_at
    ])

    const csv = [headers, ...rows]
      .map(row =>
        row.map(value =>
          `"${String(value).replace(/"/g, '""')}"`
        ).join(',')
      )
      .join('\n')

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;'
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'not-active-team-report.csv'
    link.click()

    URL.revokeObjectURL(url)
  }

  const resetFilters = () => {
    setSearch('')
    setStatusFilter('all')
    setFromDate('')
    setToDate('')
  }

  const getStatusIcon = (status: string) => {
    if (status === 'BLOCKED') return <ShieldBan size={14} />
    if (status === 'PENDING') return <Clock size={14} />
    if (status === 'REJECTED') return <XCircle size={14} />
    return <UserX size={14} />
  }

  return (
    <div className="not-active-page">

      <div className="not-active-header">
        <div className="not-active-header-icon">
          <UserX size={27} />
        </div>

        <div className="not-active-heading">
          <h2>Not Active Team</h2>
          <p>Monitor pending, rejected and blocked members.</p>
        </div>

        <button
          className="not-active-refresh"
          onClick={fetchTeam}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="not-active-stats">

        <div className="not-active-stat">
          <div className="not-active-stat-icon total">
            <Users size={22} />
          </div>
          <div>
            <span>Total Inactive</span>
            <h3>{members.length}</h3>
          </div>
        </div>

        <div className="not-active-stat">
          <div className="not-active-stat-icon pending">
            <Clock size={22} />
          </div>
          <div>
            <span>Pending</span>
            <h3>{pendingCount}</h3>
          </div>
        </div>

        <div className="not-active-stat">
          <div className="not-active-stat-icon rejected">
            <XCircle size={22} />
          </div>
          <div>
            <span>Rejected</span>
            <h3>{rejectedCount}</h3>
          </div>
        </div>

        <div className="not-active-stat">
          <div className="not-active-stat-icon blocked">
            <ShieldBan size={22} />
          </div>
          <div>
            <span>Blocked</span>
            <h3>{blockedCount}</h3>
          </div>
        </div>

      </div>

      <div className="not-active-filters">

        <div className="not-active-search">
          <Search size={18} />
          <input
            placeholder="Search UID, name, phone or sponsor..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
        >
          <option value="all">All Status</option>
          <option value="PENDING">Pending</option>
          <option value="REJECTED">Rejected</option>
          <option value="BLOCKED">Blocked</option>
          <option value="INACTIVE">Inactive</option>
        </select>

        <div className="not-active-date">
          <CalendarDays size={16} />
          <input
            type="date"
            value={fromDate}
            onChange={e => setFromDate(e.target.value)}
          />
        </div>

        <div className="not-active-date">
          <CalendarDays size={16} />
          <input
            type="date"
            min={fromDate || undefined}
            value={toDate}
            onChange={e => setToDate(e.target.value)}
          />
        </div>

        <button
          className="not-active-reset"
          onClick={resetFilters}
        >
          Reset
        </button>

      </div>

      <div className="not-active-table-card">

        <div className="not-active-table-heading">
          <div>
            <h3>Inactive Members List</h3>
            <p>Member and sponsor information.</p>
          </div>

          <button
            className="not-active-export"
            onClick={exportCSV}
            disabled={filteredMembers.length === 0}
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>

        {loading ? (
          <div className="not-active-empty">
            <RefreshCw className="active-team-spin" size={28} />
            <p>Loading inactive members...</p>
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="not-active-empty">
            <Users size={40} />
            <h3>No Inactive Members Found</h3>
            <p>Members with pending, rejected or blocked status will appear here.</p>
          </div>
        ) : (

          <div className="not-active-table-wrapper">
            <table className="not-active-table">

              <thead>
                <tr>
                  <th>Member Details</th>
                  <th>Phone</th>
                  <th>Sponsor Details</th>
                  <th>Direct Team</th>
                  <th>Joining Date</th>
                  <th>Reason</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredMembers.map(member => (
                  <tr key={member.id}>

                    <td>
                      <div className="not-active-member">
                        <strong>
                          {member.full_name || 'Unnamed Member'}
                        </strong>
                        <span>
                          UID: {member.user_id || 'N/A'}
                        </span>
                      </div>
                    </td>

                    <td>{member.phone || 'N/A'}</td>

                    <td>
                      {member.sponsor ? (
                        <div className="not-active-sponsor">
                          <strong>
                            {member.sponsor.full_name || 'Unnamed'}
                          </strong>
                          <span>
                            UID: {member.sponsor.user_id || 'N/A'}
                          </span>
                        </div>
                      ) : (
                        <span className="not-active-no-sponsor">
                          No Sponsor
                        </span>
                      )}
                    </td>

                    <td>
                      <span className="not-active-count">
                        {member.directTeamCount}
                      </span>
                    </td>

                    <td>{formatDate(member.created_at)}</td>

                    <td>
                      <span className="not-active-reason">
                        {member.blocked_reason || member.registration_status}
                      </span>
                    </td>

                    <td>
                      <span className={`not-active-badge ${member.memberStatus.toLowerCase()}`}>
                        {getStatusIcon(member.memberStatus)}
                        {member.memberStatus}
                      </span>
                    </td>

                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        )}

        <div className="not-active-footer">
          Showing {filteredMembers.length} of {members.length} inactive members.
        </div>

      </div>

    </div>
  )
}