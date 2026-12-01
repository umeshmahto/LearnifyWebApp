import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
} from 'react-feather';
import { useSearchParams } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import { masterApi } from '../../services/apiClient';
import 'react-toastify/dist/ReactToastify.css';

const PAGE_SIZE = 10;
const STATUS_OPTIONS = [
  { value: 'UPCOMING', label: 'Upcoming' },
  { value: 'ONGOING', label: 'Ongoing' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const emptyForm = {
  courseId: '',
  batchCode: '',
  batchName: '',
  instructorId: '',
  startDate: '',
  endDate: '',
  schedule: '',
  maxCapacity: '',
  status: 'UPCOMING',
};

function formatDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function getApiMessage(error, fallback) {
  const data = error.response?.data;
  if (data?.errors && typeof data.errors === 'object') {
    const first = Object.values(data.errors)[0];
    if (first) return first;
  }
  return data?.message || fallback;
}

function statusPillClass(status) {
  if (status === 'ONGOING' || status === 'UPCOMING') return 'active';
  if (status === 'COMPLETED') return 'completed';
  return 'dropped';
}

export default function Batches() {
  const [searchParams] = useSearchParams();
  const initialCourseFilter = searchParams.get('courseId') || '';

  const [batches, setBatches] = useState([]);
  const [courses, setCourses] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [courseFilter, setCourseFilter] = useState(initialCourseFilter);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(Boolean(initialCourseFilter));
  const [form, setForm] = useState(() => ({ ...emptyForm, courseId: initialCourseFilter }));
  const [formError, setFormError] = useState('');
  const [editingBatch, setEditingBatch] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(0);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchBatches = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await masterApi.get('/batch/get-list', {
        params: {
          offset: page,
          limit: PAGE_SIZE,
          ...(courseFilter ? { courseId: Number(courseFilter) } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
        },
      });
      const list = response.data?.data;
      setBatches(Array.isArray(list) ? list : []);
      setTotalItems(Number(response.data?.totalItems ?? 0));
      setPageCount(Number(response.data?.totalPages ?? 0));
    } catch (requestError) {
      setBatches([]);
      setTotalItems(0);
      setPageCount(0);
      setError(getApiMessage(requestError, 'Course batches could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [page, courseFilter, statusFilter, debouncedSearch]);

  useEffect(() => {
    fetchBatches();
  }, [fetchBatches]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      masterApi.get('/course/get-list', { params: { offset: 0, limit: 100 } }),
      masterApi.get('/instructor/get-all'),
    ]).then(([courseRes, instructorRes]) => {
      if (!active) return;
      if (courseRes.status === 'fulfilled') {
        const list = courseRes.value.data?.data;
        setCourses(Array.isArray(list) ? list : []);
      }
      if (instructorRes.status === 'fulfilled') {
        const list = instructorRes.value.data?.data;
        setInstructors(Array.isArray(list) ? list : []);
      }
    });
    return () => { active = false; };
  }, []);

  const openBatchesCount = useMemo(
    () => batches.filter((b) => b.status === 'UPCOMING' || b.status === 'ONGOING').length,
    [batches],
  );
  const totalEnrolledOnPage = useMemo(
    () => batches.reduce((sum, b) => sum + Number(b.enrolledCount || 0), 0),
    [batches],
  );

  const buildPayload = (source) => ({
    courseId: Number(source.courseId),
    batchCode: source.batchCode?.trim() || '',
    batchName: source.batchName?.trim() || '',
    instructorId: source.instructorId ? Number(source.instructorId) : null,
    startDate: source.startDate || null,
    endDate: source.endDate || null,
    schedule: source.schedule?.trim() || null,
    maxCapacity: source.maxCapacity ? Number(source.maxCapacity) : null,
    status: source.status || 'UPCOMING',
  });

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!form.courseId) {
      setFormError('Please select a course.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      await masterApi.post('/batch/add', buildPayload(form));
      setForm({ ...emptyForm, courseId: courseFilter || '' });
      setShowCreateForm(false);
      toast.success('Course batch created successfully.');
      fetchBatches();
    } catch (requestError) {
      setFormError(getApiMessage(requestError, 'Unable to create batch.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (event) => {
    event.preventDefault();
    if (!editingBatch) return;

    setSubmitting(true);
    try {
      await masterApi.put(`/batch/update/${editingBatch.id}`, buildPayload(editingBatch));
      setEditingBatch(null);
      toast.success('Course batch updated.');
      fetchBatches();
    } catch (requestError) {
      toast.error(getApiMessage(requestError, 'Unable to update batch.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="dashboard-page">
      <ToastContainer position="top-right" autoClose={2800} />

      <div className="page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> ACADEMIC MANAGEMENT</div>
          <h1>Course batches</h1>
          <p>Divide courses into scheduled batches and assign dedicated instructors per batch.</p>
        </div>
        <button
          className="button-primary"
          type="button"
          onClick={() => {
            setShowCreateForm((value) => !value);
            setFormError('');
          }}
        >
          <Plus size={17} /> Add batch
        </button>
      </div>

      <div className="student-summary-grid">
        <div className="student-summary-card">
          <span className="student-summary-icon blue"><Layers size={18} /></span>
          <div><small>Matching batches</small><strong>{loading ? '—' : totalItems}</strong></div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon green"><BookOpen size={18} /></span>
          <div><small>Open batches (page)</small><strong>{loading ? '—' : openBatchesCount}</strong></div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon amber"><Users size={18} /></span>
          <div><small>Learners in batches (page)</small><strong>{loading ? '—' : totalEnrolledOnPage}</strong></div>
        </div>
      </div>

      {showCreateForm && (
        <section className="surface-card course-form-card">
          <div className="section-card-heading">
            <div>
              <span className="card-kicker">BATCH SCHEDULING</span>
              <h2>Create a course batch</h2>
              <p>Each batch can have its own instructor, timing schedule, dates and seat limit.</p>
            </div>
            <button className="icon-button" type="button" onClick={() => setShowCreateForm(false)} aria-label="Close form">
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleCreate} className="course-form-grid">
            <label className="form-field">
              <span>Course</span>
              <select required value={form.courseId} onChange={(e) => setForm((c) => ({ ...c, courseId: e.target.value }))}>
                <option value="">Select course</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>{course.courseName} ({course.courseId})</option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span>Batch name</span>
              <input required maxLength={100} value={form.batchName} onChange={(e) => setForm((c) => ({ ...c, batchName: e.target.value }))} placeholder="e.g. Morning Batch A" />
            </label>
            <label className="form-field">
              <span>Batch code <small>Optional — auto-generated if blank</small></span>
              <input maxLength={30} pattern="^$|^[A-Za-z0-9][A-Za-z0-9/-]{2,29}$" value={form.batchCode} onChange={(e) => setForm((c) => ({ ...c, batchCode: e.target.value }))} placeholder="e.g. BAT-JAVA-M1" />
            </label>
            <label className="form-field">
              <span>Batch instructor <small>Optional</small></span>
              <select value={form.instructorId} onChange={(e) => setForm((c) => ({ ...c, instructorId: e.target.value }))}>
                <option value="">Use course default / unassigned</option>
                {instructors.map((inst) => (
                  <option key={inst.id} value={inst.id}>{inst.fullName} ({inst.specialization})</option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span>Schedule <small>Optional</small></span>
              <input maxLength={120} value={form.schedule} onChange={(e) => setForm((c) => ({ ...c, schedule: e.target.value }))} placeholder="e.g. Mon–Fri · 09:00 AM – 11:00 AM" />
            </label>
            <label className="form-field">
              <span>Seat capacity <small>Optional</small></span>
              <input type="number" min="1" max="2000" value={form.maxCapacity} onChange={(e) => setForm((c) => ({ ...c, maxCapacity: e.target.value }))} placeholder="e.g. 30" />
            </label>
            <label className="form-field">
              <span>Start date <small>Optional</small></span>
              <input type="date" value={form.startDate} onChange={(e) => setForm((c) => ({ ...c, startDate: e.target.value }))} />
            </label>
            <label className="form-field">
              <span>End date <small>Optional</small></span>
              <input type="date" value={form.endDate} onChange={(e) => setForm((c) => ({ ...c, endDate: e.target.value }))} />
            </label>
            <label className="form-field">
              <span>Status</span>
              <select value={form.status} onChange={(e) => setForm((c) => ({ ...c, status: e.target.value }))}>
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </label>
            {formError && <div className="form-error full-width">{formError}</div>}
            <div className="form-actions full-width">
              <button className="button-secondary" type="button" onClick={() => setShowCreateForm(false)}>Cancel</button>
              <button className="button-primary" type="submit" disabled={submitting}>
                {submitting ? <RefreshCw className="spin" size={16} /> : <Check size={16} />} {submitting ? 'Saving…' : 'Save batch'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="surface-card data-table-card">
        <div className="table-toolbar">
          <div>
            <h2>Batch directory</h2>
            <p>Manage course cohorts, batch instructors and seat availability.</p>
          </div>
          <div className="table-toolbar-controls">
            <select
              className="table-filter-select"
              aria-label="Filter by course"
              value={courseFilter}
              onChange={(e) => {
                setCourseFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All courses</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>{course.courseName}</option>
              ))}
            </select>
            <select
              className="table-filter-select"
              aria-label="Filter by batch status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All statuses</option>
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <label className="table-search">
              <Search size={16} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search batch, course or instructor…" />
            </label>
          </div>
        </div>

        {error && (
          <div className="inline-error">
            <AlertCircle size={16} />
            <span>{error}</span>
            <button type="button" onClick={fetchBatches}>Retry</button>
          </div>
        )}

        <div className="table-scroll-wrap">
          <table className="enterprise-table">
            <thead>
              <tr>
                <th>BATCH</th>
                <th>CODE</th>
                <th>COURSE</th>
                <th>INSTRUCTOR</th>
                <th>DATES</th>
                <th>SEATS</th>
                <th>STATUS</th>
                <th className="actions-column">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="8"><div className="table-state"><span className="loading-spinner" /> Loading batches…</div></td></tr>
              ) : batches.length === 0 ? (
                <tr>
                  <td colSpan="8">
                    <div className="table-state">
                      <Calendar size={22} />
                      <strong>No batches found</strong>
                      <span>{debouncedSearch || courseFilter || statusFilter ? 'Try adjusting your filters.' : 'Create a batch for any course to assign instructors and schedules.'}</span>
                    </div>
                  </td>
                </tr>
              ) : batches.map((batch) => (
                <tr key={batch.id || batch.batchCode}>
                  <td>
                    <div className="table-primary-cell">
                      <span>
                        <strong>{batch.batchName}</strong>
                        <small>{batch.schedule || 'Schedule not specified'}</small>
                      </span>
                    </div>
                  </td>
                  <td><span className="id-chip">{batch.batchCode}</span></td>
                  <td>
                    <div className="table-primary-cell">
                      <span>
                        <strong>{batch.courseName}</strong>
                        <small>{batch.courseCode}</small>
                      </span>
                    </div>
                  </td>
                  <td>{batch.instructorName || 'Unassigned'}</td>
                  <td>
                    {batch.startDate ? `${formatDate(batch.startDate)}${batch.endDate ? ` – ${formatDate(batch.endDate)}` : ''}` : '—'}
                  </td>
                  <td>
                    {batch.maxCapacity ? `${batch.enrolledCount ?? 0} / ${batch.maxCapacity}` : `${batch.enrolledCount ?? 0} enrolled`}
                  </td>
                  <td>
                    <span className={`status-pill ${statusPillClass(batch.status)}`}>
                      <i />{batch.status}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        title="Edit batch"
                        onClick={() => setEditingBatch({
                          id: batch.id,
                          courseId: String(batch.courseDbId || ''),
                          batchCode: batch.batchCode || '',
                          batchName: batch.batchName || '',
                          instructorId: batch.instructorId ? String(batch.instructorId) : '',
                          startDate: batch.startDate || '',
                          endDate: batch.endDate || '',
                          schedule: batch.schedule || '',
                          maxCapacity: batch.maxCapacity ?? '',
                          status: batch.status || 'UPCOMING',
                        })}
                      >
                        <Edit2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="table-footer">
          <span>Showing {batches.length} of {totalItems} batch record{totalItems === 1 ? '' : 's'}</span>
          <div className="pagination-controls">
            <button type="button" disabled={page <= 0 || loading} onClick={() => setPage((c) => Math.max(0, c - 1))}><ChevronLeft size={16} /> Previous</button>
            <span>Page {page + 1}{pageCount ? ` of ${pageCount}` : ''}</span>
            <button type="button" disabled={loading || pageCount === 0 || page + 1 >= pageCount} onClick={() => setPage((c) => c + 1)}>Next <ChevronRight size={16} /></button>
          </div>
        </div>
      </section>

      {editingBatch && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setEditingBatch(null); }}>
          <form className="enterprise-modal" onSubmit={handleUpdate}>
            <div className="modal-heading">
              <div><span className="card-kicker">BATCH SCHEDULING</span><h2>Edit batch</h2></div>
              <button className="icon-button" type="button" onClick={() => setEditingBatch(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="modal-form-grid">
              <label className="form-field">
                <span>Course</span>
                <select required value={editingBatch.courseId} onChange={(e) => setEditingBatch((c) => ({ ...c, courseId: e.target.value }))}>
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>{course.courseName}</option>
                  ))}
                </select>
              </label>
              <label className="form-field">
                <span>Batch name</span>
                <input required maxLength={100} value={editingBatch.batchName} onChange={(e) => setEditingBatch((c) => ({ ...c, batchName: e.target.value }))} />
              </label>
              <label className="form-field">
                <span>Batch code</span>
                <input required maxLength={30} pattern="[A-Za-z0-9][A-Za-z0-9/-]{2,29}" value={editingBatch.batchCode} onChange={(e) => setEditingBatch((c) => ({ ...c, batchCode: e.target.value }))} />
              </label>
              <label className="form-field">
                <span>Batch instructor</span>
                <select value={editingBatch.instructorId} onChange={(e) => setEditingBatch((c) => ({ ...c, instructorId: e.target.value }))}>
                  <option value="">Unassigned</option>
                  {instructors.map((inst) => (
                    <option key={inst.id} value={inst.id}>{inst.fullName} ({inst.specialization})</option>
                  ))}
                </select>
              </label>
              <label className="form-field">
                <span>Schedule</span>
                <input maxLength={120} value={editingBatch.schedule} onChange={(e) => setEditingBatch((c) => ({ ...c, schedule: e.target.value }))} />
              </label>
              <label className="form-field">
                <span>Seat capacity</span>
                <input type="number" min="1" max="2000" value={editingBatch.maxCapacity} onChange={(e) => setEditingBatch((c) => ({ ...c, maxCapacity: e.target.value }))} />
              </label>
              <label className="form-field">
                <span>Start date</span>
                <input type="date" value={editingBatch.startDate} onChange={(e) => setEditingBatch((c) => ({ ...c, startDate: e.target.value }))} />
              </label>
              <label className="form-field">
                <span>End date</span>
                <input type="date" value={editingBatch.endDate} onChange={(e) => setEditingBatch((c) => ({ ...c, endDate: e.target.value }))} />
              </label>
              <label className="form-field full-width">
                <span>Status</span>
                <select value={editingBatch.status} onChange={(e) => setEditingBatch((c) => ({ ...c, status: e.target.value }))}>
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="form-actions">
              <button className="button-secondary" type="button" onClick={() => setEditingBatch(null)}>Cancel</button>
              <button className="button-primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Save changes'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
