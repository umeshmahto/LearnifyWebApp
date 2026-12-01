import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, ChevronLeft, ChevronRight, Edit2, Eye, Image, Layers, Plus, RefreshCw, Search, Trash2, X } from 'react-feather';
import { Link } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import { masterApi } from '../../../services/apiClient';
import 'react-toastify/dist/ReactToastify.css';

const emptyForm = {
  courseId: '', courseName: '', courseDuration: '', courseFee: '', courseDescription: '', instructorId: '', courseImage: null,
};

function getApiMessage(error, fallback) {
  return error.response?.data?.message || error.response?.data?.errors?.[0]?.message || fallback;
}

export default function Courses() {
  const [form, setForm] = useState(emptyForm);
  const [courseList, setCourseList] = useState([]);
  const [instructors, setInstructors] = useState([]);
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [viewingCourse, setViewingCourse] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [formError, setFormError] = useState('');
  const perPage = 10;

  const fetchCourseList = useCallback(async () => {
    setLoading(true);
    try {
      const response = await masterApi.get('/course/get-list', { params: { offset: page, limit: perPage } });
      const payload = response.data?.data;
      setCourseList(Array.isArray(payload) ? payload : []);
      setPageCount(Number(response.data?.totalPages) || 0);
    } catch (error) {
      setCourseList([]);
      setFormError(getApiMessage(error, 'Unable to load courses. Check the backend connection in System settings.'));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchCourseList(); }, [fetchCourseList]);

  useEffect(() => {
    let active = true;
    masterApi.get('/instructor/get-all')
      .then((response) => {
        if (active && Array.isArray(response.data?.data)) {
          setInstructors(response.data.data);
        }
      })
      .catch(() => {
        // Keep course management working even if instructor list is unavailable.
      });
    return () => { active = false; };
  }, []);

  const filteredCourses = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return courseList;
    return courseList.filter((course) => [course.courseId, course.courseName, course.courseDuration, course.duration]
      .some((value) => String(value ?? '').toLowerCase().includes(query)));
  }, [courseList, search]);

  const updateForm = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submitCourse = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setFormError('');
    const formData = new FormData();
    formData.append('courseId', form.courseId);
    formData.append('courseName', form.courseName);
    formData.append('courseDuration', form.courseDuration);
    formData.append('courseFee', form.courseFee);
    formData.append('courseDescription', form.courseDescription);
    if (form.instructorId) formData.append('instructorId', form.instructorId);
    if (form.courseImage) formData.append('courseImage', form.courseImage);

    try {
      await masterApi.post('/course/add', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setForm(emptyForm);
      setShowCreateForm(false);
      toast.success('Course added successfully.');
      fetchCourseList();
    } catch (error) {
      setFormError(getApiMessage(error, 'Course could not be saved. Please check the entered details.'));
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = async (course) => {
    try {
      const response = await masterApi.get(`/course/get/${course.id}`);
      const data = response.data?.data || course;
      setEditingCourse({
        ...data,
        courseId: data.courseId || '',
        courseName: data.courseName || '',
        courseDuration: data.courseDuration || data.duration || '',
        courseFee: data.courseFee ?? data.fee ?? '',
        courseDescription: data.courseDescription || '',
        instructorId: data.instructorId ? String(data.instructorId) : '',
      });
    } catch (error) {
      toast.error(getApiMessage(error, 'Could not load course details.'));
    }
  };

  const saveEdit = async (event) => {
    event.preventDefault();
    if (!editingCourse) return;
    setSubmitting(true);
    try {
      await masterApi.put(`/course/update/${editingCourse.id}`, {
        courseId: editingCourse.courseId,
        courseName: editingCourse.courseName,
        courseDuration: editingCourse.courseDuration,
        courseFee: editingCourse.courseFee,
        courseDescription: editingCourse.courseDescription,
        instructorId: editingCourse.instructorId ? Number(editingCourse.instructorId) : null,
      });
      setEditingCourse(null);
      toast.success('Course details updated.');
      fetchCourseList();
    } catch (error) {
      toast.error(getApiMessage(error, 'Unable to update this course.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (course) => {
    const label = course.courseName || 'this course';
    if (!window.confirm(`Update the status of ${label}?`)) return;
    try {
      await masterApi.delete(`/course/delete/${course.id}`);
      toast.success('Course status updated.');
      fetchCourseList();
    } catch (error) {
      toast.error(getApiMessage(error, 'Unable to update course status.'));
    }
  };

  return (
    <div className="dashboard-page">
      <ToastContainer position="top-right" autoClose={2800} />
      <div className="page-heading">
        <div><div className="eyebrow"><span className="eyebrow-dot" /> ACADEMIC MANAGEMENT</div><h1>Courses</h1><p>Create, organise and maintain the programmes offered by your institution.</p></div>
        <button className="button-primary" type="button" onClick={() => { setShowCreateForm((value) => !value); setFormError(''); }}><Plus size={17} /> Add course</button>
      </div>

      {showCreateForm && (
        <section className="surface-card course-form-card">
          <div className="section-card-heading"><div><span className="card-kicker">COURSE CATALOGUE</span><h2>Create a course</h2><p>Enter programme details and optional course artwork.</p></div><button className="icon-button" type="button" onClick={() => setShowCreateForm(false)} aria-label="Close form"><X size={18} /></button></div>
          <form onSubmit={submitCourse} className="course-form-grid">
            <label className="form-field"><span>Course ID</span><input required value={form.courseId} onChange={(event) => updateForm('courseId', event.target.value)} placeholder="e.g. CS-101" /></label>
            <label className="form-field"><span>Course name</span><input required value={form.courseName} onChange={(event) => updateForm('courseName', event.target.value)} placeholder="Enter course name" /></label>
            <label className="form-field"><span>Duration</span><input required value={form.courseDuration} onChange={(event) => updateForm('courseDuration', event.target.value)} placeholder="e.g. 6 months" /></label>
            <label className="form-field"><span>Course fee (₹)</span><input required min="0" type="number" value={form.courseFee} onChange={(event) => updateForm('courseFee', event.target.value)} placeholder="Enter fee" /></label>
            <label className="form-field full-width">
              <span>Assigned instructor <small>Optional</small></span>
              <select value={form.instructorId} onChange={(event) => updateForm('instructorId', event.target.value)}>
                <option value="">Unassigned</option>
                {instructors.map((inst) => (
                  <option key={inst.id} value={inst.id}>{inst.fullName} ({inst.specialization})</option>
                ))}
              </select>
            </label>
            <label className="form-field full-width"><span>Description</span><textarea rows="3" value={form.courseDescription} onChange={(event) => updateForm('courseDescription', event.target.value)} placeholder="Add a short course description" /></label>
            <label className="form-field full-width"><span>Course image <small>Optional</small></span><div className="file-input-wrap"><Image size={17} /><input type="file" accept="image/*" onChange={(event) => updateForm('courseImage', event.target.files?.[0] || null)} /></div></label>
            {formError && <div className="form-error full-width">{formError}</div>}
            <div className="form-actions full-width"><button className="button-secondary" type="button" onClick={() => { setForm(emptyForm); setShowCreateForm(false); }}>Cancel</button><button className="button-primary" type="submit" disabled={submitting}>{submitting ? <RefreshCw className="spin" size={16} /> : <Check size={16} />} {submitting ? 'Saving…' : 'Save course'}</button></div>
          </form>
        </section>
      )}

      <section className="surface-card data-table-card">
        <div className="table-toolbar">
          <div><h2>Course catalogue</h2><p>View and maintain courses available in your institution.</p></div>
          <label className="table-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search courses…" /></label>
        </div>
        {formError && !showCreateForm && <div className="inline-error"><span>{formError}</span><button type="button" onClick={fetchCourseList}>Retry</button></div>}
        <div className="table-scroll-wrap">
          <table className="enterprise-table">
            <thead><tr><th>COURSE</th><th>COURSE ID</th><th>INSTRUCTOR / BATCHES</th><th>DURATION</th><th>FEE</th><th>STATUS</th><th className="actions-column">ACTIONS</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan="7"><div className="table-state"><span className="loading-spinner" /> Loading courses…</div></td></tr> : filteredCourses.length === 0 ? <tr><td colSpan="7"><div className="table-state"><BookOpen size={22} /><strong>No courses found</strong><span>{search ? 'Try a different search term.' : 'Add your first course to get started.'}</span></div></td></tr> : filteredCourses.map((course) => {
                const batchInstructors = [...new Set((course.batches || []).map((b) => b.instructorName).filter(Boolean))];
                const instructorText = batchInstructors.length
                  ? batchInstructors.join(', ')
                  : (course.instructorName || 'Unassigned');
                return (
                <tr key={course.id || course.courseId}>
                  <td><div className="table-primary-cell"><span className="table-avatar course-avatar"><BookOpen size={17} /></span><span><strong>{course.courseName || 'Untitled course'}</strong><small>{course.courseDescription || 'Academic programme'}</small></span></div></td>
                  <td><span className="id-chip">{course.courseId || '—'}</span></td>
                  <td>
                    <div className="table-primary-cell">
                      <span>
                        <strong>{instructorText}</strong>
                        <small>{course.batchCount ? `${course.batchCount} batch${course.batchCount === 1 ? '' : 'es'} (${course.openBatchCount ?? 0} open)` : 'No batches configured'}</small>
                      </span>
                    </div>
                  </td>
                  <td>{course.courseDuration || course.duration || '—'}</td>
                  <td>{course.courseFee ?? course.fee ? `₹${Number(course.courseFee ?? course.fee).toLocaleString('en-IN')}` : '—'}</td>
                  <td><span className={`status-pill ${(course.status === false || course.active === false) ? 'inactive' : 'active'}`}><i />{(course.status === false || course.active === false) ? 'Inactive' : 'Active'}</span></td>
                  <td><div className="table-actions"><Link to={`/batches?courseId=${course.id}`} title="Manage batches" style={{ width: '28px', height: '28px', display: 'grid', placeItems: 'center', color: '#8d99ab' }}><Layers size={16} /></Link><button type="button" title="View course" onClick={async () => { try { const response = await masterApi.get(`/course/get/${course.id}`); setViewingCourse(response.data?.data || course); } catch { setViewingCourse(course); } }}><Eye size={16} /></button><button type="button" title="Edit course" onClick={() => openEdit(course)}><Edit2 size={16} /></button><button type="button" title="Update course status" onClick={() => handleDelete(course)}><Trash2 size={16} /></button></div></td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="table-footer"><span>Showing {filteredCourses.length} course{filteredCourses.length === 1 ? '' : 's'} on this page</span><div className="pagination-controls"><button type="button" disabled={page <= 0 || loading} onClick={() => setPage((current) => Math.max(0, current - 1))}><ChevronLeft size={16} /> Previous</button><span>Page {page + 1}{pageCount ? ` of ${pageCount}` : ''}</span><button type="button" disabled={loading || (pageCount > 0 && page + 1 >= pageCount)} onClick={() => setPage((current) => current + 1)}>Next <ChevronRight size={16} /></button></div></div>
      </section>

      {editingCourse && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setEditingCourse(null); }}><form className="enterprise-modal" onSubmit={saveEdit}><div className="modal-heading"><div><span className="card-kicker">COURSE CATALOGUE</span><h2>Edit course</h2></div><button className="icon-button" type="button" onClick={() => setEditingCourse(null)} aria-label="Close"><X size={18} /></button></div><div className="modal-form-grid"><label className="form-field"><span>Course ID</span><input required value={editingCourse.courseId} onChange={(event) => setEditingCourse((current) => ({ ...current, courseId: event.target.value }))} /></label><label className="form-field"><span>Course name</span><input required value={editingCourse.courseName} onChange={(event) => setEditingCourse((current) => ({ ...current, courseName: event.target.value }))} /></label><label className="form-field"><span>Duration</span><input required value={editingCourse.courseDuration} onChange={(event) => setEditingCourse((current) => ({ ...current, courseDuration: event.target.value }))} /></label><label className="form-field"><span>Fee (₹)</span><input required type="number" min="0" value={editingCourse.courseFee} onChange={(event) => setEditingCourse((current) => ({ ...current, courseFee: event.target.value }))} /></label><label className="form-field full-width"><span>Assigned instructor</span><select value={editingCourse.instructorId} onChange={(event) => setEditingCourse((current) => ({ ...current, instructorId: event.target.value }))}><option value="">Unassigned</option>{instructors.map((inst) => <option key={inst.id} value={inst.id}>{inst.fullName} ({inst.specialization})</option>)}</select></label><label className="form-field full-width"><span>Description</span><textarea rows="3" maxLength={1500} value={editingCourse.courseDescription} onChange={(event) => setEditingCourse((current) => ({ ...current, courseDescription: event.target.value }))} /></label></div><div className="form-actions"><button className="button-secondary" type="button" onClick={() => setEditingCourse(null)}>Cancel</button><button className="button-primary" type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Save changes'}</button></div></form></div>}

      {viewingCourse && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setViewingCourse(null); }}><div className="enterprise-modal"><div className="modal-heading"><div><span className="card-kicker">COURSE DETAILS</span><h2>{viewingCourse.courseName || 'Course information'}</h2></div><button className="icon-button" type="button" onClick={() => setViewingCourse(null)} aria-label="Close"><X size={18} /></button></div><div className="detail-grid"><div><span>Course ID</span><strong>{viewingCourse.courseId || '—'}</strong></div><div><span>Duration</span><strong>{viewingCourse.courseDuration || viewingCourse.duration || '—'}</strong></div><div><span>Course fee</span><strong>{viewingCourse.courseFee ?? viewingCourse.fee ? `₹${Number(viewingCourse.courseFee ?? viewingCourse.fee).toLocaleString('en-IN')}` : '—'}</strong></div><div><span>Status</span><strong>{viewingCourse.status === false ? 'Inactive' : 'Active'}</strong></div><div className="detail-wide"><span>Default instructor</span><strong>{viewingCourse.instructorName ? `${viewingCourse.instructorName}${viewingCourse.instructorSpecialization ? ` · ${viewingCourse.instructorSpecialization}` : ''}` : 'Unassigned'}</strong></div><div className="detail-wide"><span>Configured batches ({(viewingCourse.batches || []).length})</span>{(viewingCourse.batches || []).length ? <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '4px' }}>{viewingCourse.batches.map((b) => <small key={b.id} style={{ color: '#475569' }}><strong>{b.batchName}</strong> ({b.batchCode}) · {b.instructorName || 'No instructor'} · {b.schedule || 'Flexible schedule'} · {b.status}</small>)}</div> : <p>No batches created yet.</p>}</div><div className="detail-wide"><span>Description</span><p>{viewingCourse.courseDescription || 'No description provided.'}</p></div></div><div className="form-actions"><Link className="button-secondary" to={`/batches?courseId=${viewingCourse.id}`}>Manage batches</Link><button className="button-primary" type="button" onClick={() => setViewingCourse(null)}>Done</button></div></div></div>}
    </div>
  );
}
