import { useCallback, useEffect, useMemo, useState } from 'react';
import { Route, Routes, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, Key, Plus, Search, Upload, Users, X } from 'react-feather';
import { toast, ToastContainer } from 'react-toastify';
import AddStudent from './AddStudent';
import ImportStudents from './ImportStudents';
import { api, studentApi } from '../../../services/apiClient';
import 'react-toastify/dist/ReactToastify.css';

const PAGE_SIZE = 10;

function getStudentName(student) {
  return student.fullname || student.fullName || [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ') || student.name || 'Student';
}

function getRegistrationNumber(student) {
  return student.regNo || student.registrationNo || student.registration_no || '—';
}

function getStudentList(response) {
  const body = response?.data || {};
  const data = body.data ?? body.content ?? body.items ?? [];
  return Array.isArray(data) ? data : [];
}

function StudentList() {
  const navigate = useNavigate();
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [provisioningId, setProvisioningId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await studentApi.get('/student/get-list', { params: { offset: page, limit: PAGE_SIZE } });
      setStudents(getStudentList(response));
      setTotalItems(Number(response.data?.totalItems ?? response.data?.totalElements ?? 0));
      setPageCount(Number(response.data?.totalPages ?? 0));
    } catch (requestError) {
      setStudents([]);
      setTotalItems(0);
      setPageCount(0);
      setError(requestError.response?.data?.message || 'Student records could not be loaded. Check your administrator session and backend connection.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return students;
    return students.filter((student) => [getStudentName(student), getRegistrationNumber(student), student.email, student.phoneNumber || student.phone, student.city, student.state]
      .some((value) => String(value || '').toLowerCase().includes(query)));
  }, [students, search]);

  const initials = (name) => name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

  const handleProvisionAccount = async (student) => {
    if (!student?.id) return;
    setProvisioningId(student.id);
    try {
      const response = await api.post(`/api/admin/students/${student.id}/provision-account`);
      toast.success(response.data?.message || 'Student portal login updated.');
      setSelectedStudent((current) => (current?.id === student.id ? { ...current, hasLoginAccount: true } : current));
      fetchStudents();
    } catch (requestError) {
      toast.error(requestError.response?.data?.message || 'Unable to create student portal login.');
    } finally {
      setProvisioningId(null);
    }
  };

  return (
    <div className="dashboard-page">
      <ToastContainer position="top-right" autoClose={3000} />
      <div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-dot" /> LEARNER ADMINISTRATION</div><h1>Students</h1><p>Manage registered learners and review their institution records.</p></div><div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}><button className="button-secondary" type="button" onClick={() => navigate('import')}><Upload size={16} /> Import old records</button><button className="button-primary" type="button" onClick={() => navigate('addstudent')}><Plus size={17} /> Add student</button></div></div>
      <div className="student-summary-grid"><div className="student-summary-card"><span className="student-summary-icon blue"><Users size={18} /></span><div><small>Total registered students</small><strong>{loading ? '—' : totalItems}</strong></div></div><div className="student-summary-card"><span className="student-summary-icon green"><Users size={18} /></span><div><small>Records on this page</small><strong>{loading ? '—' : students.length}</strong></div></div><div className="student-summary-card"><span className="student-summary-icon amber"><Search size={18} /></span><div><small>Matching records</small><strong>{loading ? '—' : filteredStudents.length}</strong></div></div></div>
      <section className="surface-card data-table-card">
        <div className="table-toolbar"><div><h2>Student directory</h2><p>Live records retrieved from the student service.</p></div><label className="table-search"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search this page by name, ID or email…" /></label></div>
        {error && <div className="inline-error"><AlertCircle size={16} /><span>{error}</span><button type="button" onClick={fetchStudents}>Retry</button></div>}
        <div className="table-scroll-wrap"><table className="enterprise-table"><thead><tr><th>STUDENT</th><th>REGISTRATION ID</th><th>LOCATION</th><th>PHONE</th><th>PORTAL ACCESS</th><th className="actions-column">ACTION</th></tr></thead><tbody>
          {loading ? <tr><td colSpan="6"><div className="table-state"><span className="loading-spinner" /> Loading student records…</div></td></tr> : filteredStudents.length === 0 ? <tr><td colSpan="6"><div className="table-state"><Users size={22} /><strong>{error ? 'Student directory unavailable' : 'No student records found'}</strong><span>{error ? 'Retry after checking your connection.' : search ? 'Try another search term.' : 'Registered students will appear here.'}</span></div></td></tr> : filteredStudents.map((student, index) => {
            const name = getStudentName(student);
            return <tr key={student.id || getRegistrationNumber(student) || index}><td><div className="table-primary-cell"><span className="student-avatar">{initials(name)}</span><span><strong>{name}</strong><small>{student.email || 'No email recorded'}</small></span></div></td><td><span className="id-chip">{getRegistrationNumber(student)}</span></td><td>{[student.city, student.state].filter(Boolean).join(', ') || '—'}</td><td>{student.phoneNumber || student.phone || '—'}</td><td><span className={`status-pill ${student.hasLoginAccount ? 'active' : 'inactive'}`}><i />{student.hasLoginAccount ? 'Active' : 'Not provisioned'}</span></td><td><div className="table-actions"><button type="button" title="View student" onClick={() => setSelectedStudent(student)}><Eye size={16} /></button></div></td></tr>;
          })}
        </tbody></table></div>
        <div className="table-footer"><span>Showing {filteredStudents.length} of {totalItems} registered records</span><div className="pagination-controls"><button type="button" disabled={page <= 0 || loading} onClick={() => setPage((current) => Math.max(0, current - 1))}>Previous</button><span>Page {page + 1}{pageCount ? ` of ${pageCount}` : ''}</span><button type="button" disabled={loading || pageCount === 0 || page + 1 >= pageCount} onClick={() => setPage((current) => current + 1)}>Next</button></div></div>
      </section>
      {selectedStudent && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedStudent(null); }}><div className="enterprise-modal"><div className="modal-heading"><div><span className="card-kicker">STUDENT PROFILE</span><h2>{getStudentName(selectedStudent)}</h2></div><button className="icon-button" type="button" onClick={() => setSelectedStudent(null)} aria-label="Close"><X size={18} /></button></div><div className="detail-grid"><div><span>Registration ID</span><strong>{getRegistrationNumber(selectedStudent)}</strong></div><div><span>Date of birth</span><strong>{selectedStudent.dob || '—'}</strong></div><div className="detail-wide"><span>Email</span><strong>{selectedStudent.email || '—'}</strong></div><div><span>Phone</span><strong>{selectedStudent.phoneNumber || selectedStudent.phone || '—'}</strong></div><div><span>Portal access</span><strong>{selectedStudent.hasLoginAccount ? 'Provisioned' : 'Not provisioned'}</strong></div><div className="detail-wide"><span>Location</span><strong>{[selectedStudent.city, selectedStudent.state, selectedStudent.country].filter(Boolean).join(', ') || '—'}</strong></div></div><div className="form-actions">{selectedStudent.id && !selectedStudent.hasLoginAccount && <button className="button-secondary" type="button" disabled={provisioningId === selectedStudent.id} onClick={() => handleProvisionAccount(selectedStudent)}><Key size={15} /> {provisioningId === selectedStudent.id ? 'Provisioning…' : 'Create portal login'}</button>}<button className="button-primary" type="button" onClick={() => setSelectedStudent(null)}>Done</button></div></div></div>}
    </div>
  );
}

export default function Students() {
  return <Routes><Route index element={<StudentList />} /><Route path="addstudent" element={<AddStudent />} /><Route path="import" element={<ImportStudents />} /></Routes>;
}
