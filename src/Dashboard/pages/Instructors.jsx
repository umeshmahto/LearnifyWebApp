import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Eye,
  Plus,
  Power,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  X,
} from 'react-feather';
import { toast, ToastContainer } from 'react-toastify';
import { masterApi } from '../../services/apiClient';
import 'react-toastify/dist/ReactToastify.css';

const PAGE_SIZE = 10;

const emptyForm = {
  employeeCode: '',
  fullName: '',
  email: '',
  phone: '',
  specialization: '',
  qualification: '',
  experienceYears: '',
  bio: '',
};

function getApiMessage(error, fallback) {
  const data = error.response?.data;
  if (data?.errors && typeof data.errors === 'object') {
    const first = Object.values(data.errors)[0];
    if (first) return first;
  }
  return data?.message || fallback;
}

function getInitials(name = 'Instructor') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'IN';
}

export default function Instructors() {
  const [instructors, setInstructors] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [viewingInstructor, setViewingInstructor] = useState(null);
  const [editingInstructor, setEditingInstructor] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(0);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchInstructors = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await masterApi.get('/instructor/get-list', {
        params: {
          offset: page,
          limit: PAGE_SIZE,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        },
      });
      const payload = response.data?.data;
      setInstructors(Array.isArray(payload) ? payload : []);
      setTotalItems(Number(response.data?.totalItems ?? 0));
      setPageCount(Number(response.data?.totalPages ?? 0));
      setActiveCount(Number(response.data?.activeCount ?? 0));
    } catch (requestError) {
      setInstructors([]);
      setTotalItems(0);
      setPageCount(0);
      setError(getApiMessage(requestError, 'Instructor records could not be loaded. Check your administrator session and backend connection.'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch]);

  useEffect(() => {
    fetchInstructors();
  }, [fetchInstructors]);

  const updateForm = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const buildPayload = (source) => ({
    employeeCode: source.employeeCode?.trim() || '',
    fullName: source.fullName?.trim() || '',
    email: source.email?.trim() || '',
    phone: String(source.phone || '').replace(/\D/g, '').slice(0, 10),
    specialization: source.specialization?.trim() || '',
    qualification: source.qualification?.trim() || '',
    experienceYears: source.experienceYears === '' || source.experienceYears === null || source.experienceYears === undefined
      ? null
      : Number(source.experienceYears),
    bio: source.bio?.trim() || '',
  });

  const handleCreate = async (event) => {
    event.preventDefault();
    const payload = buildPayload(form);
    if (!/^[6-9]\d{9}$/.test(payload.phone)) {
      setFormError('Enter a valid 10-digit Indian mobile number.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      await masterApi.post('/instructor/add', payload);
      setForm(emptyForm);
      setShowCreateForm(false);
      toast.success('Instructor added successfully.');
      fetchInstructors();
    } catch (requestError) {
      setFormError(getApiMessage(requestError, 'Instructor could not be saved. Please check the entered details.'));
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = async (instructor) => {
    try {
      const response = await masterApi.get(`/instructor/get/${instructor.id}`);
      const data = response.data?.data || instructor;
      setEditingInstructor({
        id: data.id,
        employeeCode: data.employeeCode || '',
        fullName: data.fullName || '',
        email: data.email || '',
        phone: data.phone ? String(data.phone) : '',
        specialization: data.specialization || '',
        qualification: data.qualification || '',
        experienceYears: data.experienceYears ?? '',
        bio: data.bio || '',
      });
    } catch (requestError) {
      toast.error(getApiMessage(requestError, 'Could not load instructor details.'));
    }
  };

  const handleUpdate = async (event) => {
    event.preventDefault();
    if (!editingInstructor) return;
    const payload = buildPayload(editingInstructor);
    if (!/^[6-9]\d{9}$/.test(payload.phone)) {
      toast.error('Enter a valid 10-digit Indian mobile number.');
      return;
    }

    setSubmitting(true);
    try {
      await masterApi.put(`/instructor/update/${editingInstructor.id}`, payload);
      setEditingInstructor(null);
      toast.success('Instructor profile updated.');
      fetchInstructors();
    } catch (requestError) {
      toast.error(getApiMessage(requestError, 'Unable to update this instructor.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (instructor) => {
    const actionLabel = instructor.status === false ? 'activate' : 'deactivate';
    if (!window.confirm(`Do you want to ${actionLabel} ${instructor.fullName}?`)) return;
    try {
      const response = await masterApi.delete(`/instructor/delete/${instructor.id}`);
      toast.success(response.data?.message || 'Instructor status updated.');
      fetchInstructors();
    } catch (requestError) {
      toast.error(getApiMessage(requestError, 'Unable to update instructor status.'));
    }
  };

  return (
    <div className="dashboard-page">
      <ToastContainer position="top-right" autoClose={2800} />

      <div className="page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> PEOPLE MANAGEMENT</div>
          <h1>Instructors</h1>
          <p>Manage faculty profiles, specializations and course teaching assignments.</p>
        </div>
        <button
          className="button-primary"
          type="button"
          onClick={() => {
            setShowCreateForm((value) => !value);
            setFormError('');
          }}
        >
          <Plus size={17} /> Add instructor
        </button>
      </div>

      <div className="student-summary-grid">
        <div className="student-summary-card">
          <span className="student-summary-icon blue"><Users size={18} /></span>
          <div><small>Matching instructors</small><strong>{loading ? '—' : totalItems}</strong></div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon green"><UserCheck size={18} /></span>
          <div><small>Active faculty</small><strong>{loading ? '—' : activeCount}</strong></div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon amber"><BookOpen size={18} /></span>
          <div><small>Records on this page</small><strong>{loading ? '—' : instructors.length}</strong></div>
        </div>
      </div>

      {showCreateForm && (
        <section className="surface-card course-form-card">
          <div className="section-card-heading">
            <div>
              <span className="card-kicker">FACULTY DIRECTORY</span>
              <h2>Add an instructor</h2>
              <p>Create a faculty profile to assign to courses in your institution.</p>
            </div>
            <button className="icon-button" type="button" onClick={() => setShowCreateForm(false)} aria-label="Close form">
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleCreate} className="course-form-grid">
            <label className="form-field">
              <span>Full name</span>
              <input required maxLength={120} value={form.fullName} onChange={(e) => updateForm('fullName', e.target.value)} placeholder="e.g. Dr. Ananya Verma" />
            </label>
            <label className="form-field">
              <span>Employee code <small>Optional — auto-generated if blank</small></span>
              <input maxLength={30} pattern="^$|^[A-Za-z0-9][A-Za-z0-9/-]{2,29}$" value={form.employeeCode} onChange={(e) => updateForm('employeeCode', e.target.value)} placeholder="e.g. INS-2026-01" />
            </label>
            <label className="form-field">
              <span>Email address</span>
              <input required type="email" maxLength={254} value={form.email} onChange={(e) => updateForm('email', e.target.value)} placeholder="faculty@institution.edu" />
            </label>
            <label className="form-field">
              <span>Mobile number <small>10 digits</small></span>
              <input required type="tel" inputMode="numeric" maxLength={10} value={form.phone} onChange={(e) => updateForm('phone', e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="9876543210" />
            </label>
            <label className="form-field">
              <span>Specialization</span>
              <input required maxLength={120} value={form.specialization} onChange={(e) => updateForm('specialization', e.target.value)} placeholder="e.g. Cloud Computing & DevOps" />
            </label>
            <label className="form-field">
              <span>Qualification <small>Optional</small></span>
              <input maxLength={120} value={form.qualification} onChange={(e) => updateForm('qualification', e.target.value)} placeholder="e.g. M.Tech, AWS Certified" />
            </label>
            <label className="form-field">
              <span>Experience (years) <small>Optional</small></span>
              <input type="number" min="0" max="60" value={form.experienceYears} onChange={(e) => updateForm('experienceYears', e.target.value)} placeholder="e.g. 6" />
            </label>
            <label className="form-field full-width">
              <span>Short bio <small>Optional</small></span>
              <textarea rows="3" maxLength={1000} value={form.bio} onChange={(e) => updateForm('bio', e.target.value)} placeholder="Teaching focus, industry experience or academic highlights" />
            </label>
            {formError && <div className="form-error full-width">{formError}</div>}
            <div className="form-actions full-width">
              <button className="button-secondary" type="button" onClick={() => { setForm(emptyForm); setShowCreateForm(false); }}>Cancel</button>
              <button className="button-primary" type="submit" disabled={submitting}>
                {submitting ? <RefreshCw className="spin" size={16} /> : <Check size={16} />} {submitting ? 'Saving…' : 'Save instructor'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="surface-card data-table-card">
        <div className="table-toolbar">
          <div>
            <h2>Faculty directory</h2>
            <p>Live instructor records stored in your institution database.</p>
          </div>
          <label className="table-search">
            <Search size={16} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name, code or specialization…" />
          </label>
        </div>

        {error && <div className="inline-error"><AlertCircle size={16} /><span>{error}</span><button type="button" onClick={fetchInstructors}>Retry</button></div>}

        <div className="table-scroll-wrap">
          <table className="enterprise-table">
            <thead>
              <tr>
                <th>INSTRUCTOR</th>
                <th>EMPLOYEE ID</th>
                <th>SPECIALIZATION</th>
                <th>PHONE</th>
                <th>COURSES / BATCHES</th>
                <th>STATUS</th>
                <th className="actions-column">ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7"><div className="table-state"><span className="loading-spinner" /> Loading instructors…</div></td></tr>
              ) : instructors.length === 0 ? (
                <tr>
                  <td colSpan="7">
                    <div className="table-state">
                      <Users size={22} />
                      <strong>{error ? 'Instructor directory unavailable' : 'No instructors found'}</strong>
                      <span>{error ? 'Retry after checking your connection.' : debouncedSearch ? 'Try another search term.' : 'Add your first instructor to begin assigning courses.'}</span>
                    </div>
                  </td>
                </tr>
              ) : instructors.map((instructor) => (
                <tr key={instructor.id || instructor.employeeCode}>
                  <td>
                    <div className="table-primary-cell">
                      <span className="student-avatar">{getInitials(instructor.fullName)}</span>
                      <span>
                        <strong>{instructor.fullName}</strong>
                        <small>{instructor.email}</small>
                      </span>
                    </div>
                  </td>
                  <td><span className="id-chip">{instructor.employeeCode}</span></td>
                  <td>
                    <div className="table-primary-cell">
                      <span>
                        <strong>{instructor.specialization}</strong>
                        <small>{instructor.qualification || 'Faculty member'}</small>
                      </span>
                    </div>
                  </td>
                  <td>{instructor.phone || '—'}</td>
                  <td>{instructor.assignedCourseCount ?? 0} courses · {instructor.assignedBatchCount ?? 0} batches</td>
                  <td>
                    <span className={`status-pill ${instructor.status === false ? 'inactive' : 'active'}`}>
                      <i />{instructor.status === false ? 'Inactive' : 'Active'}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button type="button" title="View instructor" onClick={() => setViewingInstructor(instructor)}><Eye size={16} /></button>
                      <button type="button" title="Edit instructor" onClick={() => openEdit(instructor)}><Edit2 size={16} /></button>
                      <button type="button" title={instructor.status === false ? 'Activate instructor' : 'Deactivate instructor'} onClick={() => handleToggleStatus(instructor)}><Power size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>Showing {instructors.length} of {totalItems} instructor record{totalItems === 1 ? '' : 's'}</span>
          <div className="pagination-controls">
            <button type="button" disabled={page <= 0 || loading} onClick={() => setPage((c) => Math.max(0, c - 1))}><ChevronLeft size={16} /> Previous</button>
            <span>Page {page + 1}{pageCount ? ` of ${pageCount}` : ''}</span>
            <button type="button" disabled={loading || pageCount === 0 || page + 1 >= pageCount} onClick={() => setPage((c) => c + 1)}>Next <ChevronRight size={16} /></button>
          </div>
        </div>
      </section>

      {editingInstructor && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setEditingInstructor(null); }}>
          <form className="enterprise-modal" onSubmit={handleUpdate}>
            <div className="modal-heading">
              <div><span className="card-kicker">FACULTY DIRECTORY</span><h2>Edit instructor</h2></div>
              <button className="icon-button" type="button" onClick={() => setEditingInstructor(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="modal-form-grid">
              <label className="form-field">
                <span>Full name</span>
                <input required maxLength={120} value={editingInstructor.fullName} onChange={(e) => setEditingInstructor((c) => ({ ...c, fullName: e.target.value }))} />
              </label>
              <label className="form-field">
                <span>Employee code</span>
                <input required maxLength={30} pattern="[A-Za-z0-9][A-Za-z0-9/-]{2,29}" value={editingInstructor.employeeCode} onChange={(e) => setEditingInstructor((c) => ({ ...c, employeeCode: e.target.value }))} />
              </label>
              <label className="form-field">
                <span>Email</span>
                <input required type="email" maxLength={254} value={editingInstructor.email} onChange={(e) => setEditingInstructor((c) => ({ ...c, email: e.target.value }))} />
              </label>
              <label className="form-field">
                <span>Mobile number</span>
                <input required type="tel" inputMode="numeric" maxLength={10} value={editingInstructor.phone} onChange={(e) => setEditingInstructor((c) => ({ ...c, phone: e.target.value.replace(/\D/g, '').slice(0, 10) }))} />
              </label>
              <label className="form-field">
                <span>Specialization</span>
                <input required maxLength={120} value={editingInstructor.specialization} onChange={(e) => setEditingInstructor((c) => ({ ...c, specialization: e.target.value }))} />
              </label>
              <label className="form-field">
                <span>Qualification</span>
                <input maxLength={120} value={editingInstructor.qualification} onChange={(e) => setEditingInstructor((c) => ({ ...c, qualification: e.target.value }))} />
              </label>
              <label className="form-field">
                <span>Experience (years)</span>
                <input type="number" min="0" max="60" value={editingInstructor.experienceYears} onChange={(e) => setEditingInstructor((c) => ({ ...c, experienceYears: e.target.value }))} />
              </label>
              <label className="form-field full-width">
                <span>Bio</span>
                <textarea rows="3" maxLength={1000} value={editingInstructor.bio} onChange={(e) => setEditingInstructor((c) => ({ ...c, bio: e.target.value }))} />
              </label>
            </div>
            <div className="form-actions">
              <button className="button-secondary" type="button" onClick={() => setEditingInstructor(null)}>Cancel</button>
              <button className="button-primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Save changes'}</button>
            </div>
          </form>
        </div>
      )}

      {viewingInstructor && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setViewingInstructor(null); }}>
          <div className="enterprise-modal">
            <div className="modal-heading">
              <div><span className="card-kicker">INSTRUCTOR PROFILE</span><h2>{viewingInstructor.fullName}</h2></div>
              <button className="icon-button" type="button" onClick={() => setViewingInstructor(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="detail-grid">
              <div><span>Employee ID</span><strong>{viewingInstructor.employeeCode || '—'}</strong></div>
              <div><span>Status</span><strong>{viewingInstructor.status === false ? 'Inactive' : 'Active'}</strong></div>
              <div className="detail-wide"><span>Email</span><strong>{viewingInstructor.email || '—'}</strong></div>
              <div><span>Phone</span><strong>{viewingInstructor.phone || '—'}</strong></div>
              <div><span>Teaching load</span><strong>{viewingInstructor.assignedCourseCount ?? 0} courses · {viewingInstructor.assignedBatchCount ?? 0} batches</strong></div>
              <div><span>Specialization</span><strong>{viewingInstructor.specialization || '—'}</strong></div>
              <div><span>Qualification</span><strong>{viewingInstructor.qualification || '—'}</strong></div>
              <div><span>Experience</span><strong>{viewingInstructor.experienceYears != null ? `${viewingInstructor.experienceYears} years` : '—'}</strong></div>
              <div className="detail-wide"><span>Bio</span><p>{viewingInstructor.bio || 'No faculty bio provided.'}</p></div>
            </div>
            <div className="form-actions">
              <button className="button-primary" type="button" onClick={() => setViewingInstructor(null)}>Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
