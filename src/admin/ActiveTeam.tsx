import { useEffect, useMemo, useState } from 'react'
import {
  Users,
  UserCheck,
  Network,
  Search,
  RefreshCw,
  Download,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  GitBranch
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
  sponsor_id: string | null
  created_at: string
}

type TeamMember = Profile & {
  sponsor?: Profile
  directTeamCount: number
  totalTeamCount: number
  children: TeamMember[]
}

export default function ActiveTeam() {
  const [members, setMembers] = useState<TeamMember[]>([])
  const [search, setSearch] = useState('')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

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
        sponsor_id,
        created_at
      `)
      .eq('role', 'member')
      .eq('registration_status', 'approved')
      .or('is_blocked.is.null,is_blocked.eq.false')
      .order('created_at', { ascending: false })

    if (error) {
      alert(error.message)
      setLoading(false)
      return
    }

    const allMembers = (data || []) as Profile[]

    const profileMap = new Map(
      allMembers.map(member => [member.id, member])
    )

    const childrenMap = new Map<string, Profile[]>()

    allMembers.forEach(member => {
      if (!member.sponsor_id) return

      if (!childrenMap.has(member.sponsor_id)) {
        childrenMap.set(member.sponsor_id, [])
      }

      childrenMap.get(member.sponsor_id)!.push(member)
    })

    const buildTree = (
      member: Profile,
      visited: Set<string> = new Set()
    ): TeamMember => {
      if (visited.has(member.id)) {
        return {
          ...member,
          sponsor: member.sponsor_id
            ? profileMap.get(member.sponsor_id)
            : undefined,
          directTeamCount: 0,
          totalTeamCount: 0,
          children: []
        }
      }

      const nextVisited = new Set(visited)
      nextVisited.add(member.id)

      const childProfiles = childrenMap.get(member.id) || []

      const children = childProfiles.map(child =>
        buildTree(child, nextVisited)
      )

      const totalTeamCount = children.reduce(
        (total, child) => total + 1 + child.totalTeamCount,
        0
      )

      return {
        ...member,
        sponsor: member.sponsor_id
          ? profileMap.get(member.sponsor_id)
          : undefined,
        directTeamCount: childProfiles.length,
        totalTeamCount,
        children
      }
    }

    const formattedMembers = allMembers.map(member =>
      buildTree(member)
    )

    setMembers(formattedMembers)
    setExpanded(new Set())
    setLoading(false)
  }

  useEffect(() => {
    fetchTeam()
  }, [])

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

      return (
        matchesSearch &&
        (!fromDate || joiningDate >= fromDate) &&
        (!toDate || joiningDate <= toDate)
      )
    })
  }, [members, search, fromDate, toDate])

  const totalSponsors = members.filter(
    member => member.directTeamCount > 0
  ).length

  const totalConnections = members.filter(
    member => member.sponsor_id
  ).length

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    })
  }

  const toggleExpand = (id: string) => {
    setExpanded(previous => {
      const next = new Set(previous)

      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }

      return next
    })
  }

  const expandAll = () => {
    const ids = new Set<string>()

    const collect = (list: TeamMember[]) => {
      list.forEach(member => {
        if (member.children.length > 0) {
          ids.add(member.id)
          collect(member.children)
        }
      })
    }

    collect(members)
    setExpanded(ids)
  }

  const collapseAll = () => {
    setExpanded(new Set())
  }

  const exportCSV = () => {
    const headers = [
      'Member UID',
      'Member Name',
      'Phone',
      'Sponsor UID',
      'Sponsor Name',
      'Direct Team',
      'Total Team',
      'Joining Date',
      'Status'
    ]

    const rows = filteredMembers.map(member => [
      member.user_id || '',
      member.full_name || '',
      member.phone || '',
      member.sponsor?.user_id || '',
      member.sponsor?.full_name || '',
      member.directTeamCount,
      member.totalTeamCount,
      member.created_at,
      'ACTIVE'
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
    link.download = 'active-team-report.csv'
    link.click()

    URL.revokeObjectURL(url)
  }

  const resetFilters = () => {
    setSearch('')
    setFromDate('')
    setToDate('')
  }

  // Render recursive team hierarchy
  const renderTree = (
    member: TeamMember,
    level = 0,
    ancestors: Set<string> = new Set()
  ): React.ReactNode => {
    if (ancestors.has(member.id)) return null

    const nextAncestors = new Set(ancestors)
    nextAncestors.add(member.id)

    const isExpanded = expanded.has(member.id)
    const hasChildren = member.children.length > 0

    return (
      <div className="team-tree-node" key={member.id}>

        <div
          className="team-tree-member"
          style={{ marginLeft: `${level * 28}px` }}
        >

          <button
            className={`team-tree-toggle ${hasChildren ? '' : 'no-children'}`}
            onClick={() => hasChildren && toggleExpand(member.id)}
            disabled={!hasChildren}
            aria-label={isExpanded ? 'Collapse team' : 'Expand team'}
          >
            {hasChildren ? (
              isExpanded
                ? <ChevronDown size={17} />
                : <ChevronRight size={17} />
            ) : (
              <span className="team-tree-dot" />
            )}
          </button>

          <div className="team-tree-avatar">
            {(member.full_name || 'M').charAt(0).toUpperCase()}
          </div>

          <div className="team-tree-info">
            <strong>{member.full_name || 'Unnamed Member'}</strong>
            <span>
              UID: {member.user_id || 'N/A'}
            </span>
            <small>
              {member.phone || 'No phone'}
            </small>
          </div>

          <div className="team-tree-counts">
            <div>
              <strong>{member.directTeamCount}</strong>
              <span>Direct</span>
            </div>

            <div>
              <strong>{member.totalTeamCount}</strong>
              <span>Total Team</span>
            </div>
          </div>

          <span className="team-tree-status">
            ACTIVE
          </span>

        </div>

        {hasChildren && isExpanded && (
          <div className="team-tree-children">
            {member.children.map(child =>
              renderTree(child, level + 1, nextAncestors)
            )}
          </div>
        )}

      </div>
    )
  }

  // Root members have no sponsor inside the active team.
  const rootMembers = members.filter(member =>
    !member.sponsor_id ||
    !members.some(parent => parent.id === member.sponsor_id)
  )

  return (
    <div className="active-team-page">

      <div className="active-team-header">
        <div className="active-team-header-icon">
          <Network size={27} />
        </div>

        <div className="active-team-heading">
          <h2>Active Team</h2>
          <p>Manage and monitor all active members and their teams.</p>
        </div>

        <button
          className="active-team-refresh"
          onClick={fetchTeam}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="active-team-stats">

        <div className="active-team-stat">
          <div className="active-team-stat-icon members">
            <Users size={23} />
          </div>
          <div>
            <span>Total Active Members</span>
            <h3>{members.length}</h3>
          </div>
        </div>

        <div className="active-team-stat">
          <div className="active-team-stat-icon sponsors">
            <UserCheck size={23} />
          </div>
          <div>
            <span>Total Sponsors</span>
            <h3>{totalSponsors}</h3>
          </div>
        </div>

        <div className="active-team-stat">
          <div className="active-team-stat-icon connections">
            <Network size={23} />
          </div>
          <div>
            <span>Team Connections</span>
            <h3>{totalConnections}</h3>
          </div>
        </div>

      </div>

      {/* TEAM HIERARCHY */}

      <div className="team-hierarchy-card">

        <div className="team-hierarchy-heading">
          <div>
            <h3>
              <GitBranch size={20} />
              Team Hierarchy
            </h3>
            <p>Explore sponsor network and complete team structure.</p>
          </div>

          <div className="team-hierarchy-actions">
            <button onClick={expandAll}>Expand All</button>
            <button onClick={collapseAll}>Collapse All</button>
          </div>
        </div>

        <div className="team-hierarchy-summary">
          <div>
            <span>Members</span>
            <strong>{members.length}</strong>
          </div>

          <div>
            <span>Sponsors</span>
            <strong>{totalSponsors}</strong>
          </div>

          <div>
            <span>Connections</span>
            <strong>{totalConnections}</strong>
          </div>
        </div>

        {loading ? (
          <div className="active-team-empty">
            <RefreshCw className="active-team-spin" size={28} />
            <p>Loading hierarchy...</p>
          </div>
        ) : rootMembers.length === 0 ? (
          <div className="active-team-empty">
            <Network size={35} />
            <p>No team hierarchy available.</p>
          </div>
        ) : (
          <div className="team-hierarchy-tree">
            {rootMembers.map(member => renderTree(member))}
          </div>
        )}

      </div>

      {/* FILTERS */}

      <div className="active-team-filters">

        <div className="active-team-search">
          <Search size={18} />
          <input
            type="text"
            placeholder="Search UID, name, phone or sponsor..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div className="active-team-date">
          <CalendarDays size={16} />
          <input
            type="date"
            value={fromDate}
            onChange={e => setFromDate(e.target.value)}
          />
        </div>

        <div className="active-team-date">
          <CalendarDays size={16} />
          <input
            type="date"
            min={fromDate || undefined}
            value={toDate}
            onChange={e => setToDate(e.target.value)}
          />
        </div>

        <button
          className="active-team-reset"
          onClick={resetFilters}
        >
          Reset
        </button>

      </div>

      {/* MEMBERS TABLE */}

      <div className="active-team-table-card">

        <div className="active-team-table-heading">
          <div>
            <h3>Active Members List</h3>
            <p>Member, sponsor and complete team information.</p>
          </div>

          <button
            className="active-team-export"
            onClick={exportCSV}
            disabled={filteredMembers.length === 0}
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>

        {loading ? (
          <div className="active-team-empty">
            <RefreshCw className="active-team-spin" size={28} />
            <p>Loading active team...</p>
          </div>
        ) : filteredMembers.length === 0 ? (
          <div className="active-team-empty">
            <Users size={40} />
            <h3>No Active Members Found</h3>
            <p>Approved and unblocked members will appear here.</p>
          </div>
        ) : (

          <div className="active-team-table-wrapper">

            <table className="active-team-table">

              <thead>
                <tr>
                  <th>Member Details</th>
                  <th>Phone</th>
                  <th>Sponsor Details</th>
                  <th>Direct Team</th>
                  <th>Total Team</th>
                  <th>Joining Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredMembers.map(member => (

                  <tr key={member.id}>

                    <td>
                      <div className="active-team-member">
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
                        <div className="active-team-sponsor">
                          <strong>
                            {member.sponsor.full_name}
                          </strong>
                          <span>
                            UID: {member.sponsor.user_id || 'N/A'}
                          </span>
                        </div>
                      ) : (
                        <span className="active-team-no-sponsor">
                          No Sponsor
                        </span>
                      )}
                    </td>

                    <td>
                      <span className="active-team-count">
                        {member.directTeamCount}
                      </span>
                    </td>

                    <td>
                      <span className="active-team-count">
                        {member.totalTeamCount}
                      </span>
                    </td>

                    <td>{formatDate(member.created_at)}</td>

                    <td>
                      <span className="active-team-badge">
                        <UserCheck size={13} />
                        ACTIVE
                      </span>
                    </td>

                  </tr>

                ))}
              </tbody>

            </table>

          </div>

        )}

        <div className="active-team-footer">
          Showing {filteredMembers.length} of {members.length} active members.
        </div>

      </div>

    </div>
  )
}