import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Layers,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'react-feather';
import { toast, ToastContainer } from 'react-toastify';
import { masterApi, studentApi } from '../../services/apiClient';
import 'react-toastify/dist/ReactToastify.css';

const PAGE_SIZE = 10;

const emptyForm = {
  studentId: '',
  courseId: '',
  batchId: '',
  batchName: '',
  notes: '',
};

function getApiMessage(error, fallback) {
  const data = error.response?.data;
  if (data?.errors && typeof data.errors === 'object') {
    const first = Object.values(data.errors)[0];
    if (first) return first;
  }
  return data?.message || fallback;
}

function getStudentLabel(student) {
  const name = student.fullname || [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ') || 'Student';
  return `${name} (${student.regNo || student.email})`;
}

function statusBadgeClass(status) {
  if (status === 'COMPLETED') return 'completed';
  if (status === 'DROPPED') return 'dropped';
  return 'active';
}

function statusLabel(status) {
  if (status === 'COMPLETED') return 'Completed';
  if (status === 'DROPPED') return 'Dropped';
  return 'Active';
}

export default function Enrollments() {
  const [enrollments, setEnrollments] = useState([]);
  const [students, setStudents] = useState([]);
  const [courses, setCourses] = useState([]);
  const [totalItems, setTotalItems] = useState(0);
  const [activeCount, setActiveCount] = useState(0);
  const [completedCount, setCompletedCount] = useState(0);
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [editingEnrollment, setEditingEnrollment] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(0);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchEnrollments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await studentApi.get('/enrollment/get-list', {
        params: {
          offset: page,
          limit: PAGE_SIZE,
          ...(debouncedSearch ? { search: debouncedSearch } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
        },
      });
      const payload = response.data?.data;
      setEnrollments(Array.isArray(payload) ? payload : []);
      setTotalItems(Number(response.data?.totalItems ?? 0));
      setPageCount(Number(response.data?.totalPages ?? 0));
      setActiveCount(Number(response.data?.activeCount ?? 0));
      setCompletedCount(Number(response.data?.completedCount ?? 0));
    } catch (requestError) {
      setEnrollments([]);
      setTotalItems(0);
      setPageCount(0);
      setError(getApiMessage(requestError, 'Enrolment records could not be loaded. Check your administrator session and backend connection.'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchEnrollments();
  }, [fetchEnrollments]);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      studentApi.get('/student/get-list', { params: { offset: 0, limit: 100 } }),
      masterApi.get('/course/get-list', { params: { offset: 0, limit: 100 } }),
    ]).then(([studentRes, courseRes]) => {
      if (!active) return;
      if (studentRes.status === 'fulfilled') {
        const list = studentRes.value.data?.data;
        setStudents(Array.isArray(list) ? list : []);
      }
      if (courseRes.status === 'fulfilled') {
        const list = courseRes.value.data?.data;
        setCourses(Array.isArray(list) ? list.filter((c) => c.status !== false) : []);
      }
    });
    return () => { active = false; };
  }, []);

  const handleCreate = async (event) => {
    event.preventDefault();
    if (!form.studentId || !form.courseId) {
      setFormError('Please select both a student and a course.');
      return;
    }

    setSubmitting(true);
    setFormError('');
    try {
      await studentApi.post('/enrollment/add', {
        studentId: Number(form.studentId),
        courseId: Number(form.courseId),
        ...(form.batchId ? { batchId: Number(form.batchId) } : {}),
        batchName: form.batchName.trim() || null,
        notes: form.notes.trim() || null,
      });
      setForm(emptyForm);
      setShowCreateForm(false);
      toast.success('Student enrolled successfully.');
      fetchEnrollments();
    } catch (requestError) {
      setFormError(getApiMessage(requestError, 'Unable to enrol student in the selected course.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (event) => {
    event.preventDefault();
    if (!editingEnrollment) return;

    setSubmitting(true);
    try {
      await studentApi.put(`/enrollment/update/${editingEnrollment.id}`, {
        progressPercent: Number(editingEnrollment.progressPercent),
        status: editingEnrollment.status,
        ...(editingEnrollment.batchId ? { batchId: Number(editingEnrollment.batchId) } : {}),
        batchName: editingEnrollment.batchName,
        notes: editingEnrollment.notes,
      });
      setEditingEnrollment(null);
      toast.success('Enrolment updated.');
      fetchEnrollments();
    } catch (requestError) {
      toast.error(getApiMessage(requestError, 'Unable to update this enrolment.'));
    } finally {
      setSubmitting(false);
    }
  };

  const selectedCreateCourse = courses.find((c) => String(c.id) === String(form.courseId));
  const createCourseBatches = Array.isArray(selectedCreateCourse?.batches) ? selectedCreateCourse.batches : [];
  const editingCourse = editingEnrollment
    ? courses.find((c) => Number(c.id) === Number(editingEnrollment.courseDbId))
    : null;
  const editCourseBatches = Array.isArray(editingCourse?.batches) ? editingCourse.batches : [];

  return (
    <div className="dashboard-page">
      <ToastContainer position="top-right" autoClose={2800} />

      <div className="page-heading">
        <div>
          <div className="eyebrow"><span className="eyebrow-dot" /> ACADEMIC MANAGEMENT</div>
          <h1>Enrollments</h1>
          <p>Enrol students into courses, assign batches and track completion progress.</p>
        </div>
        <button
          className="button-primary"
          type="button"
          onClick={() => {
            setShowCreateForm((value) => !value);
            setFormError('');
          }}
        >
          <Plus size={17} /> Enrol student
        </button>
      </div>

      <div className="student-summary-grid">
        <div className="student-summary-card">
          <span className="student-summary-icon blue"><Layers size={18} /></span>
          <div><small>Matching enrolments</small><strong>{loading ? '—' : totalItems}</strong></div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon green"><BookOpen size={18} /></span>
          <div><small>Active learners</small><strong>{loading ? '—' : activeCount}</strong></div>
        </div>
        <div className="student-summary-card">
          <span className="student-summary-icon amber"><CheckCircle size={18} /></span>
          <div><small>Completed courses</small><strong>{loading ? '—' : completedCount}</strong></div>
        </div>
      </div>

      {showCreateForm && (
        <section className="surface-card course-form-card">
          <div className="section-card-heading">
            <div>
              <span className="card-kicker">COURSE ENROLMENT</span>
              <h2>Enrol a student</h2>
              <p>Assign a registered student to an active course programme.</p>
            </div>
            <button className="icon-button" type="button" onClick={() => setShowCreateForm(false)} aria-label="Close form">
              <X size={18} />
            </button>
          </div>
          <form onSubmit={handleCreate} className="course-form-grid">
            <label className="form-field">
              <span>Student</span>
              <select required value={form.studentId} onChange={(e) => setForm((c) => ({ ...c, studentId: e.target.value }))}>
                <option value="">Select a student</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>{getStudentLabel(student)}</option>
                ))}
              </select>
            </label>
            <label className="form-field">
              <span>Course</span>
              <select
                required
                value={form.courseId}
                onChange={(e) => setForm((c) => ({ ...c, courseId: e.target.value, batchId: '', batchName: '' }))}
              >
                <option value="">Select an active course</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.courseName} ({course.courseId})
                  </option>
                ))}
              </select>
            </label>
            {createCourseBatches.length > 0 ? (
              <label className="form-field">
                <span>Batch <small>With batch instructor</small></span>
                <select value={form.batchId} onChange={(e) => setForm((c) => ({ ...c, batchId: e.target.value }))}>
                  <option value="">Select a batch (optional)</option>
                  {createCourseBatches.map((batch) => (
                    <option key={batch.id} value={batch.id} disabled={!batch.joinable}>
                      {batch.batchName} · {batch.instructorName || 'No instructor'} ({batch.status}{!batch.joinable ? ' - Closed/Full' : ''})
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="form-field">
                <span>Batch / cohort <small>Optional</small></span>
                <input maxLength={80} value={form.batchName} onChange={(e) => setForm((c) => ({ ...c, batchName: e.target.value }))} placeholder="e.g. 2026-Q4 Morning" />
              </label>
            )}
            <label className="form-field full-width">
              <span>Notes <small>Optional</small></span>
              <textarea rows="2" maxLength={500} value={form.notes} onChange={(e) => setForm((c) => ({ ...c, notes: e.target.value }))} placeholder="Admission remarks or schedule notes" />
            </label>
            {formError && <div className="form-error full-width">{formError}</div>}
            <div className="form-actions full-width">
              <button className="button-secondary" type="button" onClick={() => { setForm(emptyForm); setShowCreateForm(false); }}>Cancel</button>
              <button className="button-primary" type="submit" disabled={submitting}>
                {submitting ? <RefreshCw className="spin" size={16} /> : <Check size={16} />} {submitting ? 'Enrolling…' : 'Confirm enrolment'}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="surface-card data-table-card">
        <div className="table-toolbar">
          <div>
            <h2>Enrolment register</h2>
            <p>Live student-to-course enrolments and completion status.</p>
          </div>
          <div className="table-toolbar-controls">
            <select
              className="table-filter-select"
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="COMPLETED">Completed</option>
              <option value="DROPPED">Dropped</option>
            </select>
            <label className="table-search">
              <Search size={16} />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student, course or batch…" />
            </label>
          </div>
        </div>

        {error && <div className="inline-error"><AlertCircle size={16} /><span>{error}</span><button type="button" onClick={fetchEnrollments}>Retry</button></div>}

        <div className="table-scroll-wrap">
          <table className="enterprise-table">
            <thead>
              <tr>
                <th>ENROLMENT ID</th>
                <th>STUDENT</th>
                <th>COURSE</th>
                <th>BATCH</th>
                <th>PROGRESS</th>
                <th>STATUS</th>
                <th className="actions-column">ACTION</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7"><div className="table-state"><span className="loading-spinner" /> Loading enrolments…</div></td></tr>
              ) : enrollments.length === 0 ? (
                <tr>
                  <td colSpan="7">
                    <div className="table-state">
                      <Layers size={22} />
                      <strong>{error ? 'Enrolment register unavailable' : 'No enrolments found'}</strong>
                      <span>{error ? 'Retry after checking your connection.' : debouncedSearch || statusFilter ? 'Try adjusting your filters.' : 'Enrol a student in a course to get started.'}</span>
                    </div>
                  </td>
                </tr>
              ) : enrollments.map((item) => (
                <tr key={item.id || item.enrollmentCode}>
                  <td><span className="id-chip">{item.enrollmentCode}</span></td>
                  <td>
                    <div className="table-primary-cell">
                      <span>
                        <strong>{item.studentName || 'Student'}</strong>
                        <small>{item.studentRegNo || item.studentEmail}</small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <div className="table-primary-cell">
                      <span>
                        <strong>{item.courseName}</strong>
                        <small>{item.courseCode}{item.instructorName ? ` · ${item.instructorName}` : ''}</small>
                      </span>
                    </div>
                  </td>
                  <td>
                    <div className="table-primary-cell">
                      <span>
                        <strong>{item.batchName || '—'}</strong>
                        {item.batchSchedule && <small>{item.batchSchedule}</small>}
                      </span>
                    </div>
                  </td>
                  <td>
                    <div className="progress-inline">
                      <div className="progress-track">
                        <div className={`progress-fill ${item.status === 'COMPLETED' ? 'completed' : ''}`} style={{ width: `${item.progressPercent ?? 0}%` }} />
                      </div>
                      <span className="progress-label">{item.progressPercent ?? 0}%</span>
                    </div>
                  </td>
                  <td>
                    <span className={`status-pill ${statusBadgeClass(item.status)}`}>
                      <i />{statusLabel(item.status)}
                    </span>
                  </td>
                  <td>
                    <div className="table-actions">
                      <button
                        type="button"
                        title="Update progress or status"
                        onClick={() => setEditingEnrollment({
                          id: item.id,
                          enrollmentCode: item.enrollmentCode,
                          studentName: item.studentName,
                          courseDbId: item.courseDbId,
                          courseName: item.courseName,
                          progressPercent: item.progressPercent ?? 0,
                          status: item.status || 'ACTIVE',
                          batchId: item.batchId ? String(item.batchId) : '',
                          batchName: item.batchName || '',
                          notes: item.notes || '',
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
          <span>Showing {enrollments.length} of {totalItems} enrolment record{totalItems === 1 ? '' : 's'}</span>
          <div className="pagination-controls">
            <button type="button" disabled={page <= 0 || loading} onClick={() => setPage((c) => Math.max(0, c - 1))}><ChevronLeft size={16} /> Previous</button>
            <span>Page {page + 1}{pageCount ? ` of ${pageCount}` : ''}</span>
            <button type="button" disabled={loading || pageCount === 0 || page + 1 >= pageCount} onClick={() => setPage((c) => c + 1)}>Next <ChevronRight size={16} /></button>
          </div>
        </div>
      </section>

      {editingEnrollment && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setEditingEnrollment(null); }}>
          <form className="enterprise-modal" onSubmit={handleUpdate}>
            <div className="modal-heading">
              <div>
                <span className="card-kicker">UPDATE ENROLMENT · {editingEnrollment.enrollmentCode}</span>
                <h2>{editingEnrollment.studentName}</h2>
              </div>
              <button className="icon-button" type="button" onClick={() => setEditingEnrollment(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="modal-form-grid">
              <label className="form-field full-width">
                <span>Course</span>
                <input disabled value={editingEnrollment.courseName} />
              </label>
              <label className="form-field">
                <span>Status</span>
                <select
                  value={editingEnrollment.status}
                  onChange={(e) => {
                    const nextStatus = e.target.value;
                    setEditingEnrollment((c) => ({
                      ...c,
                      status: nextStatus,
                      progressPercent: nextStatus === 'COMPLETED' ? 100 : c.progressPercent,
                    }));
                  }}
                >
                  <option value="ACTIVE">Active</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="DROPPED">Dropped</option>
                </select>
              </label>
              <label className="form-field">
                <span>Progress (%)</span>
                <input
                  type="number"
                  min="0"
                  max="100"
                  required
                  value={editingEnrollment.progressPercent}
                  onChange={(e) => setEditingEnrollment((c) => ({ ...c, progressPercent: e.target.value }))}
                />
              </label>
              {editCourseBatches.length > 0 ? (
                <label className="form-field full-width">
                  <span>Batch</span>
                  <select value={editingEnrollment.batchId} onChange={(e) => setEditingEnrollment((c) => ({ ...c, batchId: e.target.value }))}>
                    <option value="">Keep current / unassigned</option>
                    {editCourseBatches.map((batch) => (
                      <option key={batch.id} value={batch.id}>
                        {batch.batchName} · {batch.instructorName || 'No instructor'} ({batch.status})
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <label className="form-field full-width">
                  <span>Batch / cohort</span>
                  <input maxLength={80} value={editingEnrollment.batchName} onChange={(e) => setEditingEnrollment((c) => ({ ...c, batchName: e.target.value }))} placeholder="Optional batch label" />
                </label>
              )}
              <label className="form-field full-width">
                <span>Notes</span>
                <textarea rows="3" maxLength={500} value={editingEnrollment.notes} onChange={(e) => setEditingEnrollment((c) => ({ ...c, notes: e.target.value }))} />
              </label>
            </div>
            <div className="form-actions">
              <button className="button-secondary" type="button" onClick={() => setEditingEnrollment(null)}>Cancel</button>
              <button className="button-primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Save changes'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
