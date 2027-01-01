import { useState } from 'react'
import {
  Landmark,
  Search,
  Save,
  RefreshCw,
  Trash2,
  AlertCircle,
  CheckCircle
} from 'lucide-react'
import { supabase } from '../services/supabase'

type Member = {
  id: string
  user_id: string
  full_name: string
  phone: string | null
}

type BankDetail = {
  id: string
  member_id: string
  account_holder: string
  bank_name: string
  account_number: string
  ifsc_code: string
  branch_name: string | null
}

const initialForm = {
  account_holder: '',
  bank_name: '',
  account_number: '',
  ifsc_code: '',
  branch_name: ''
}

function AddBankDetail() {
  const [searchId, setSearchId] = useState('')
  const [member, setMember] = useState<Member | null>(null)
  const [bank, setBank] = useState<BankDetail | null>(null)
  const [form, setForm] = useState(initialForm)

  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const searchMember = async () => {
    if (!searchId.trim()) {
      setError('Please enter Member ID.')
      return
    }

    setLoading(true)
    setError('')
    setMessage('')
    setMember(null)
    setBank(null)
    setForm(initialForm)

    const { data, error: searchError } = await supabase
      .from('profiles')
      .select('id, user_id, full_name, phone')
      .eq('user_id', searchId.trim().toUpperCase())
      .maybeSingle()

    if (searchError || !data) {
      setLoading(false)
      setError(searchError?.message || 'Member not found.')
      return
    }

    setMember(data)

    const { data: bankData, error: bankError } = await supabase
      .from('bank_details')
      .select('*')
      .eq('member_id', data.id)
      .maybeSingle()

    setLoading(false)

    if (bankError) {
      setError(bankError.message)
      return
    }

    if (bankData) {
      setBank(bankData)
      setForm({
        account_holder: bankData.account_holder,
        bank_name: bankData.bank_name,
        account_number: bankData.account_number,
        ifsc_code: bankData.ifsc_code,
        branch_name: bankData.branch_name || ''
      })
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!member) return

    if (
      !form.account_holder.trim() ||
      !form.bank_name.trim() ||
      !form.account_number.trim() ||
      !form.ifsc_code.trim()
    ) {
      setError('Please fill all required fields.')
      return
    }

    setSaving(true)
    setError('')
    setMessage('')

    const bankPayload = {
      ...form,
      member_id: member.id,
      updated_at: new Date().toISOString()
    }

    const result = bank
      ? await supabase
          .from('bank_details')
          .update(bankPayload)
          .eq('id', bank.id)
      : await supabase
          .from('bank_details')
          .insert(bankPayload)

    setSaving(false)

    if (result.error) {
      setError(result.error.message)
      return
    }

    setMessage(
      bank
        ? 'Bank details updated successfully!'
        : 'Bank details saved successfully!'
    )

    await searchMember()
  }

  const deleteBank = async () => {
    if (!bank) return

    const confirmed = window.confirm(
      'Are you sure you want to delete these bank details?'
    )

    if (!confirmed) return

    setError('')
    setMessage('')

    const { error: deleteError } = await supabase
      .from('bank_details')
      .delete()
      .eq('id', bank.id)

    if (deleteError) {
      setError(deleteError.message)
      return
    }

    setBank(null)
    setForm(initialForm)
    setMessage('Bank details deleted successfully!')
  }

  return (
    <div className="dashboard-body update-record-page">

      <div className="page-heading">
        <div>
          <h2>Add Bank Detail</h2>
          <p>Add and manage member bank account information.</p>
        </div>

        <button
          className="refresh-button"
          onClick={searchMember}
          disabled={loading}
        >
          <RefreshCw size={17} />
          Refresh
        </button>
      </div>

      <div className="content-card update-search-card">
        <h3 className="news-form-heading">
          <Search size={20} />
          Search Member
        </h3>

        <div className="update-search-row">
          <input
            type="text"
            placeholder="Enter Member ID (e.g. DFP100004)"
            value={searchId}
            onChange={(e) => setSearchId(e.target.value)}
          />

          <button
            className="update-search-button"
            onClick={searchMember}
            disabled={loading}
          >
            <Search size={17} />
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
      </div>

      {error && (
        <div className="update-message error-message">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {message && (
        <div className="update-message success-message">
          <CheckCircle size={18} />
          {message}
        </div>
      )}

      {member && (
        <>
          <div className="content-card bank-member-card">
            <div className="bank-member-icon">
              <Landmark size={25} />
            </div>

            <div>
              <h3>{member.full_name}</h3>
              <p>Member ID: {member.user_id}</p>
              <p>Phone: {member.phone || 'Not available'}</p>
            </div>
          </div>

          <div className="content-card update-form-card">
            <h3 className="news-form-heading">
              <Landmark size={21} />
              {bank ? 'Update Bank Details' : 'Add Bank Details'}
            </h3>

            <form onSubmit={handleSave}>
              <div className="update-form-grid">

                <div className="update-field">
                  <label>Account Holder Name *</label>
                  <input
                    value={form.account_holder}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        account_holder: e.target.value
                      })
                    }
                    placeholder="Account holder name"
                  />
                </div>

                <div className="update-field">
                  <label>Bank Name *</label>
                  <input
                    value={form.bank_name}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        bank_name: e.target.value
                      })
                    }
                    placeholder="Bank name"
                  />
                </div>

                <div className="update-field">
                  <label>Account Number *</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={form.account_number}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        account_number: e.target.value
                      })
                    }
                    placeholder="Account number"
                  />
                </div>

                <div className="update-field">
                  <label>IFSC Code *</label>
                  <input
                    value={form.ifsc_code}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        ifsc_code: e.target.value.toUpperCase()
                      })
                    }
                    placeholder="e.g. SBIN0001234"
                  />
                </div>

                <div className="update-field">
                  <label>Branch Name</label>
                  <input
                    value={form.branch_name}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        branch_name: e.target.value
                      })
                    }
                    placeholder="Branch name"
                  />
                </div>

              </div>

              <div className="bank-action-buttons">
                <button
                  type="submit"
                  className="update-save-button"
                  disabled={saving}
                >
                  <Save size={17} />
                  {saving ? 'Saving...' : bank ? 'Update Details' : 'Save Details'}
                </button>

                {bank && (
                  <button
                    type="button"
                    className="bank-delete-button"
                    onClick={deleteBank}
                  >
                    <Trash2 size={17} />
                    Delete
                  </button>
                )}
              </div>
            </form>
          </div>
        </>
      )}

    </div>
  )
}

export default AddBankDetail