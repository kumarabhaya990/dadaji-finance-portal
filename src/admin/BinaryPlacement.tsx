import { useEffect, useState } from 'react'
import {
  GitBranch,
  Search,
  RefreshCw,
  Users,
  User,
  ArrowRight,
  X,
  CheckCircle,
  Clock,
  History,
  UserPlus,
  AlertCircle,
  ShieldCheck,
  Network,
  CalendarDays
} from 'lucide-react'

import { supabase } from '../services/supabase'
import './BinaryPlacement.css'

type Member = {
  id: string
  user_id: string
  full_name: string
  sponsor_id: string | null
  placement_parent_id: string | null
  placement_position: string | null
  placement_status: string | null
}

type DisplayMember = Member & {
  sponsor_user_id?: string
  placement_parent_user_id?: string
}

type HistoryRecord = {
  id: string
  member_id: string
  old_parent_id: string | null
  new_parent_id: string
  old_position: string | null
  new_position: string
  changed_by: string | null
  created_at: string
  member_user_id?: string
  parent_user_id?: string
}

export default function BinaryPlacement() {
  const [members, setMembers] = useState<DisplayMember[]>([])
  const [history, setHistory] = useState<HistoryRecord[]>([])

  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [historyLoading, setHistoryLoading] = useState(true)

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [showModal, setShowModal] = useState(false)
  const [selectedMember, setSelectedMember] =
    useState<DisplayMember | null>(null)

  const [parentId, setParentId] = useState('')
  const [position, setPosition] = useState<'left' | 'right'>('left')

  const [occupiedSlots, setOccupiedSlots] = useState<string[]>([])
  const [slotLoading, setSlotLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [parentSearch, setParentSearch] = useState('')

  // LOAD MEMBERS

  const loadMembers = async () => {
    setLoading(true)
    setError('')

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          id,
          user_id,
          full_name,
          sponsor_id,
          placement_parent_id,
          placement_position,
          placement_status
        `)
        .eq('role', 'member')
        .order('created_at', { ascending: false })

      if (error) throw error

      const rows = data || []

      const profileIds = [
        ...new Set(
          rows.flatMap(member =>
            [member.sponsor_id, member.placement_parent_id]
              .filter((id): id is string => Boolean(id))
          )
        )
      ]

      let relatedProfiles: any[] = []

      if (profileIds.length > 0) {
        const { data: related, error: relatedError } = await supabase
          .from('profiles')
          .select('id, user_id')
          .in('id', profileIds)

        if (relatedError) throw relatedError

        relatedProfiles = related || []
      }

      const updatedMembers: DisplayMember[] = rows.map(member => ({
        ...member,
        sponsor_user_id:
          relatedProfiles.find(p => p.id === member.sponsor_id)?.user_id || '-',
        placement_parent_user_id:
          relatedProfiles.find(p => p.id === member.placement_parent_id)?.user_id || '-'
      }))

      setMembers(updatedMembers)

    } catch (err: any) {
      setError(err.message || 'Unable to load members.')
    } finally {
      setLoading(false)
    }
  }

  // LOAD PLACEMENT HISTORY

  const loadHistory = async () => {
    setHistoryLoading(true)

    try {
      const { data, error } = await supabase
        .from('binary_placement_history')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50)

      if (error) throw error

      const rows = data || []

      const ids = [
        ...new Set(
          rows.flatMap(item =>
            [item.member_id, item.new_parent_id]
              .filter((id): id is string => Boolean(id))
          )
        )
      ]

      let profiles: any[] = []

      if (ids.length > 0) {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('id, user_id')
          .in('id', ids)

        if (profileError) throw profileError

        profiles = profileData || []
      }

      setHistory(
        rows.map(item => ({
          ...item,
          member_user_id:
            profiles.find(p => p.id === item.member_id)?.user_id || '-',
          parent_user_id:
            profiles.find(p => p.id === item.new_parent_id)?.user_id || '-'
        }))
      )

    } catch (err: any) {
      console.error('History loading error:', err.message)
    } finally {
      setHistoryLoading(false)
    }
  }

  const refreshAll = async () => {
    await Promise.all([loadMembers(), loadHistory()])
  }

  useEffect(() => {
    refreshAll()
  }, [])

  // OPEN PLACEMENT MODAL

  const openPlacement = (member: DisplayMember) => {
    setSelectedMember(member)
    setParentId('')
    setPosition('left')
    setOccupiedSlots([])
    setParentSearch('')
    setError('')
    setSuccess('')
    setShowModal(true)
  }

  // LOAD OCCUPIED SLOTS

  const loadOccupiedSlots = async (selectedParentId: string) => {
    if (!selectedParentId) {
      setOccupiedSlots([])
      return
    }

    setSlotLoading(true)

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('placement_position')
        .eq('placement_parent_id', selectedParentId)

      if (error) throw error

      setOccupiedSlots(
        (data || [])
          .map(item => item.placement_position)
          .filter((value): value is string => Boolean(value))
      )

    } catch (err: any) {
      setError(err.message || 'Unable to check parent slots.')
    } finally {
      setSlotLoading(false)
    }
  }

  const handleParentChange = async (id: string) => {
    setParentId(id)
    setPosition('left')
    setError('')
    await loadOccupiedSlots(id)
  }

  // MANUAL PLACEMENT

  const handlePlacement = async () => {
    if (!selectedMember || !parentId || !position) {
      setError('Please select Parent Member and Position.')
      return
    }

    if (occupiedSlots.includes(position)) {
      setError('Selected position is already occupied.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      const { data, error } = await supabase.rpc(
        'admin_manual_binary_placement',
        {
          p_member_id: selectedMember.id,
          p_parent_id: parentId,
          p_position: position
        }
      )

      if (error) throw error

      if (!data?.success) {
        throw new Error(data?.message || 'Placement failed.')
      }

      setSuccess('Member placed successfully!')

      setShowModal(false)
      setSelectedMember(null)

      await refreshAll()

    } catch (err: any) {
      setError(err.message || 'Manual placement failed.')
    } finally {
      setSaving(false)
    }
  }

  // SEARCH

  const filteredMembers = members.filter(member => {
    const query = search.toLowerCase()

    return (
      (member.user_id || '').toLowerCase().includes(query) ||
      (member.full_name || '').toLowerCase().includes(query) ||
      (member.sponsor_user_id || '').toLowerCase().includes(query)
    )
  })

  const filteredParents = members.filter(member => {
    const query = parentSearch.toLowerCase()

    return (
      member.id !== selectedMember?.id &&
      (
        (member.user_id || '').toLowerCase().includes(query) ||
        (member.full_name || '').toLowerCase().includes(query)
      )
    )
  })

  const placedCount = members.filter(
    member => member.placement_status === 'placed'
  ).length

  const unplacedCount = members.filter(
    member => !member.placement_parent_id
  ).length

  return (
    <div className="dashboard-body binary-page">

      {/* HEADER */}

      <div className="binary-page-header">
        <div className="binary-heading-left">
          <div className="binary-heading-icon">
            <Network size={25} />
          </div>

          <div>
            <span className="binary-eyebrow">NETWORK MANAGEMENT</span>
            <h2>Binary Placement</h2>
            <p>Manage your members and Left / Right team placement.</p>
          </div>
        </div>

        <button
          className="binary-refresh"
          onClick={refreshAll}
          disabled={loading || historyLoading}
        >
          <RefreshCw
            size={16}
            className={loading || historyLoading ? 'binary-spin' : ''}
          />
          Refresh Data
        </button>
      </div>

      {/* SUCCESS */}

      {success && (
        <div className="binary-success">
          <CheckCircle size={19} />
          <span>{success}</span>

          <button onClick={() => setSuccess('')}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <div className="binary-stats">

        <div className="binary-stat-card">
          <div className="binary-stat-icon navy">
            <Users size={24} />
          </div>

          <div className="binary-stat-info">
            <p>Total Members</p>
            <h3>{members.length}</h3>
            <span>Registered members</span>
          </div>
        </div>

        <div className="binary-stat-card">
          <div className="binary-stat-icon green">
            <GitBranch size={24} />
          </div>

          <div className="binary-stat-info">
            <p>Placed Members</p>
            <h3>{placedCount}</h3>
            <span>Successfully placed</span>
          </div>
        </div>

        <div className="binary-stat-card">
          <div className="binary-stat-icon orange">
            <UserPlus size={24} />
          </div>

          <div className="binary-stat-info">
            <p>Unplaced Members</p>
            <h3>{unplacedCount}</h3>
            <span>Awaiting placement</span>
          </div>
        </div>

      </div>

      {/* MEMBER RECORDS */}

      <div className="content-card binary-content">

        <div className="binary-section-header">
          <div>
            <div className="binary-section-title">
              <Users size={20} />
              <h3>Member Placement Records</h3>
            </div>
            <p>View and manage your members' binary positions.</p>
          </div>

          <div className="binary-record-count">
            {filteredMembers.length} Members
          </div>
        </div>

        <div className="binary-toolbar">
          <div className="binary-search">
            <Search size={18} />

            <input
              placeholder="Search Member ID, Name or Sponsor..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />

            {search && (
              <button onClick={() => setSearch('')}>
                <X size={15} />
              </button>
            )}
          </div>
        </div>

        {error && !showModal && (
          <div className="binary-error">
            <AlertCircle size={19} />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="binary-loading">
            <RefreshCw className="binary-spin" size={25} />
            <p>Loading member records...</p>
          </div>
        ) : (
          <div className="binary-table-wrapper">

            <table className="binary-table">

              <thead>
                <tr>
                  <th>MEMBER</th>
                  <th>SPONSOR ID</th>
                  <th>PLACEMENT PARENT</th>
                  <th>POSITION</th>
                  <th>STATUS</th>
                  <th>ACTION</th>
                </tr>
              </thead>

              <tbody>

                {filteredMembers.length > 0 ? (
                  filteredMembers.map(member => (

                    <tr key={member.id}>

                      <td>
                        <div className="binary-member-cell">
                          <div className="binary-avatar">
                            {(member.full_name || 'M').charAt(0).toUpperCase()}
                          </div>

                          <div>
                            <strong>{member.full_name || 'Unnamed Member'}</strong>
                            <small>{member.user_id || '-'}</small>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="binary-id">
                          {member.sponsor_user_id || '-'}
                        </span>
                      </td>

                      <td>
                        <span className="binary-id">
                          {member.placement_parent_user_id || '-'}
                        </span>
                      </td>

                      <td>
                        {member.placement_position ? (
                          <span className={`binary-position ${member.placement_position}`}>
                            {member.placement_position.toUpperCase()}
                          </span>
                        ) : (
                          <span className="binary-muted">Not Assigned</span>
                        )}
                      </td>

                      <td>
                        <span className={`binary-status ${member.placement_status || 'pending'}`}>
                          <span className="binary-status-dot" />
                          {member.placement_status || 'pending'}
                        </span>
                      </td>

                      <td>
                        {!member.placement_parent_id ? (
                          <button
                            className="binary-place-button"
                            onClick={() => openPlacement(member)}
                          >
                            <UserPlus size={15} />
                            Place Member
                          </button>
                        ) : (
                          <span className="binary-no-action">
                            <CheckCircle size={15} />
                            Placed
                          </span>
                        )}
                      </td>

                    </tr>

                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="binary-empty">
                      <Users size={30} />
                      <strong>No members found</strong>
                      <span>Try another search keyword.</span>
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>
        )}

      </div>

      {/* PLACEMENT HISTORY */}

      <div className="content-card binary-content binary-history">

        <div className="binary-section-header">
          <div>
            <div className="binary-section-title">
              <History size={20} />
              <h3>Placement History</h3>
            </div>
            <p>Latest manual binary placement activities.</p>
          </div>

          <div className="binary-history-badge">
            <Clock size={14} />
            Latest 50 Records
          </div>
        </div>

        {historyLoading ? (
          <div className="binary-loading">
            <RefreshCw className="binary-spin" size={25} />
            <p>Loading placement history...</p>
          </div>
        ) : (
          <div className="binary-table-wrapper">

            <table className="binary-table">

              <thead>
                <tr>
                  <th>MEMBER ID</th>
                  <th>NEW PARENT</th>
                  <th>PREVIOUS POSITION</th>
                  <th>NEW POSITION</th>
                  <th>DATE & TIME</th>
                </tr>
              </thead>

              <tbody>

                {history.length > 0 ? (
                  history.map(item => (

                    <tr key={item.id}>

                      <td>
                        <strong>{item.member_user_id || '-'}</strong>
                      </td>

                      <td>{item.parent_user_id || '-'}</td>

                      <td>
                        {item.old_position ? (
                          <span className={`binary-position ${item.old_position}`}>
                            {item.old_position.toUpperCase()}
                          </span>
                        ) : (
                          <span className="binary-muted">New Placement</span>
                        )}
                      </td>

                      <td>
                        <span className={`binary-position ${item.new_position}`}>
                          {item.new_position.toUpperCase()}
                        </span>
                      </td>

                      <td>
                        <span className="binary-date">
                          <CalendarDays size={14} />
                          {new Date(item.created_at).toLocaleString('en-IN')}
                        </span>
                      </td>

                    </tr>

                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="binary-empty">
                      <History size={30} />
                      <strong>No placement history available</strong>
                      <span>Manual placement records will appear here.</span>
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>
        )}

      </div>

      {/* MANUAL PLACEMENT MODAL */}

      {showModal && selectedMember && (

        <div
          className="binary-modal-overlay"
          onClick={() => !saving && setShowModal(false)}
        >

          <div
            className="binary-modal"
            onClick={e => e.stopPropagation()}
          >

            <div className="binary-modal-header">

              <div className="binary-modal-title-icon">
                <GitBranch size={23} />
              </div>

              <div className="binary-modal-title">
                <h3>Manual Binary Placement</h3>
                <p>Assign member to a parent position.</p>
              </div>

              <button
                className="binary-close"
                onClick={() => setShowModal(false)}
                disabled={saving}
              >
                <X size={20} />
              </button>

            </div>

            {/* SELECTED MEMBER */}

            <div className="binary-selected-member">

              <div className="binary-selected-icon">
                <User size={22} />
              </div>

              <div>
                <span>SELECTED MEMBER</span>
                <strong>{selectedMember.full_name}</strong>
                <small>{selectedMember.user_id}</small>
              </div>

              <ShieldCheck size={22} className="binary-selected-check" />

            </div>

            {/* PARENT SEARCH */}

            <label className="binary-label">
              Search Parent Member
            </label>

            <div className="binary-parent-search">
              <Search size={17} />

              <input
                placeholder="Search parent ID or name..."
                value={parentSearch}
                onChange={e => setParentSearch(e.target.value)}
              />
            </div>

            {/* PARENT SELECT */}

            <label className="binary-label">
              Select Parent Member
            </label>

            <select
              className="binary-select"
              value={parentId}
              onChange={e => handleParentChange(e.target.value)}
            >
              <option value="">-- Select Parent Member --</option>

              {filteredParents.map(parent => (
                <option key={parent.id} value={parent.id}>
                  {parent.user_id} - {parent.full_name}
                </option>
              ))}

            </select>

            {/* SLOT SELECTION */}

            <label className="binary-label">
              Select Placement Position
            </label>

            {slotLoading ? (

              <div className="binary-slot-loading">
                <RefreshCw size={17} className="binary-spin" />
                Checking available positions...
              </div>

            ) : (

              <div className="binary-slot-options">

                <button
                  type="button"
                  className={`binary-slot left ${position === 'left' ? 'selected' : ''} ${occupiedSlots.includes('left') ? 'occupied' : ''}`}
                  disabled={!parentId || occupiedSlots.includes('left')}
                  onClick={() => setPosition('left')}
                >
                  <GitBranch size={24} />

                  <strong>LEFT POSITION</strong>

                  <span>
                    {occupiedSlots.includes('left')
                      ? 'Occupied'
                      : 'Available'}
                  </span>
                </button>

                <button
                  type="button"
                  className={`binary-slot right ${position === 'right' ? 'selected' : ''} ${occupiedSlots.includes('right') ? 'occupied' : ''}`}
                  disabled={!parentId || occupiedSlots.includes('right')}
                  onClick={() => setPosition('right')}
                >
                  <GitBranch size={24} />

                  <strong>RIGHT POSITION</strong>

                  <span>
                    {occupiedSlots.includes('right')
                      ? 'Occupied'
                      : 'Available'}
                  </span>
                </button>

              </div>

            )}

            {!parentId && (
              <div className="binary-slot-hint">
                <AlertCircle size={16} />
                Select a parent to check Left and Right availability.
              </div>
            )}

            {error && showModal && (
              <div className="binary-error">
                <AlertCircle size={18} />
                <span>{error}</span>
              </div>
            )}

            {/* ACTIONS */}

            <div className="binary-modal-actions">

              <button
                className="binary-cancel"
                onClick={() => setShowModal(false)}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                className="binary-confirm"
                onClick={handlePlacement}
                disabled={
                  saving ||
                  !parentId ||
                  slotLoading ||
                  occupiedSlots.includes(position)
                }
              >
                {saving ? (
                  <>
                    <RefreshCw size={16} className="binary-spin" />
                    Placing...
                  </>
                ) : (
                  <>
                    <ArrowRight size={16} />
                    Confirm Placement
                  </>
                )}
              </button>

            </div>

          </div>

        </div>

      )}

      <div className="page-footer">
        © 2026 Dadaji Finance Portal. Admin Panel.
      </div>

    </div>
  )
}