import { useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowRight, ArrowUpRight, Award, BookOpen, Calendar,
  CheckCircle, Clock, CreditCard, Layers, Shield, User, Users,
} from 'react-feather';
import { Link } from 'react-router-dom';
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts';
import { useAuth } from '../../auth/AuthContext';
import { masterApi, studentApi } from '../../services/apiClient';

const CHART_COLORS = ['#635BDA', '#3699D6', '#F0A044', '#EC7180', '#36AE9C', '#9478D6'];

function unwrapList(response) {
  const body = response?.data ?? response;
  const candidates = [body?.data, body?.content, body?.items, body];
  return candidates.find(Array.isArray) || [];
}

function getTotal(response, list) {
  const body = response?.data ?? response;
  return Number(body?.totalItems ?? body?.totalElements ?? body?.totalRecords ?? list.length);
}

function formatFee(value) {
  const number = Number(value);
  return Number.isFinite(number) ? `₹${number.toLocaleString('en-IN', { maximumFractionDigits: 0 })}` : '—';
}

function courseName(course) {
  return course.courseName || course.name || 'Untitled course';
}

function studentName(student) {
  return student.fullname || student.fullName || [student.firstName, student.middleName, student.lastName].filter(Boolean).join(' ') || student.name || 'Student';
}

function AdminOverview({ firstName, today }) {
  const [courses, setCourses] = useState([]);
  const [students, setStudents] = useState([]);
  const [studentTotal, setStudentTotal] = useState(null);
  const [courseTotal, setCourseTotal] = useState(null);
  const [instructorTotal, setInstructorTotal] = useState(null);
  const [activeInstructorCount, setActiveInstructorCount] = useState(0);
  const [certificateTotal, setCertificateTotal] = useState(null);
  const [issuedCertificateCount, setIssuedCertificateCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [courseError, setCourseError] = useState('');
  const [studentError, setStudentError] = useState('');
  const [instructorError, setInstructorError] = useState('');
  const [certificateError, setCertificateError] = useState('');

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      const [courseResult, studentResult, instructorResult, certificateResult] = await Promise.allSettled([
        masterApi.get('/course/get-list', { params: { offset: 0, limit: 100 } }),
        studentApi.get('/student/get-list', { params: { offset: 0, limit: 100 } }),
        masterApi.get('/instructor/get-list', { params: { offset: 0, limit: 1 } }),
        studentApi.get('/certificate/get-list', { params: { offset: 0, limit: 1 } }),
      ]);
      if (!active) return;

      if (courseResult.status === 'fulfilled') {
        const list = unwrapList(courseResult.value);
        setCourses(list);
        setCourseTotal(getTotal(courseResult.value, list));
        setCourseError('');
      } else {
        setCourseError(courseResult.reason?.response?.data?.message || 'Course data could not be loaded.');
      }

      if (studentResult.status === 'fulfilled') {
        const list = unwrapList(studentResult.value);
        setStudents(list);
        setStudentTotal(getTotal(studentResult.value, list));
        setStudentError('');
      } else {
        setStudentError(studentResult.reason?.response?.data?.message || 'Student data could not be loaded.');
      }

      if (instructorResult.status === 'fulfilled') {
        const list = unwrapList(instructorResult.value);
        setInstructorTotal(getTotal(instructorResult.value, list));
        setActiveInstructorCount(Number(instructorResult.value?.data?.activeCount ?? list.length));
        setInstructorError('');
      } else {
        setInstructorError(instructorResult.reason?.response?.data?.message || 'Instructor data could not be loaded.');
      }

      if (certificateResult.status === 'fulfilled') {
        const list = unwrapList(certificateResult.value);
        setCertificateTotal(getTotal(certificateResult.value, list));
        setIssuedCertificateCount(Number(certificateResult.value?.data?.issuedCount ?? list.length));
        setCertificateError('');
      } else {
        setCertificateError(certificateResult.reason?.response?.data?.message || 'Certificate data could not be loaded.');
      }
      setLoading(false);
    };
    loadDashboard();
    return () => { active = false; };
  }, []);

  const feeChartData = useMemo(() => courses
    .map((course) => ({
      name: courseName(course).length > 18 ? `${courseName(course).slice(0, 16)}…` : courseName(course),
      fee: Number(course.courseFee ?? course.fee),
    }))
    .filter((course) => Number.isFinite(course.fee) && course.fee >= 0)
    .sort((a, b) => b.fee - a.fee)
    .slice(0, 6), [courses]);

  const durationData = useMemo(() => {
    const groups = new Map();
    courses.forEach((course) => {
      const duration = String(course.courseDuration || course.duration || 'Not specified').trim();
      groups.set(duration, (groups.get(duration) || 0) + 1);
    });
    return [...groups.entries()].map(([name, value]) => ({ name, value })).slice(0, 6);
  }, [courses]);

  const activeCourses = courses.filter((course) => course.status !== false && course.active !== false).length;
  const recentStudents = students.slice(0, 5);

  return (
    <>
      <section className="admin-welcome-hero">
        <div className="admin-welcome-copy">
          <div className="admin-welcome-kicker"><span /> YOUR INSTITUTION WORKSPACE</div>
          <h1>Good to see you, {firstName}.</h1>
          <p>Bring courses, learners and daily academic operations together in one clear view.</p>
          <div className="admin-welcome-actions">
            <Link to="/students" className="admin-hero-primary">Manage learners <ArrowRight size={16} /></Link>
            <Link to="/courses" className="admin-hero-secondary">Explore courses <ArrowUpRight size={15} /></Link>
          </div>
          <div className="admin-welcome-meta">
            <span><Calendar size={14} /> {today}</span>
            <span><Shield size={14} /> Workspace protected</span>
          </div>
        </div>
        <div className="admin-welcome-art" aria-hidden="true">
          <div className="admin-art-halo admin-art-halo-one" />
          <div className="admin-art-halo admin-art-halo-two" />
          <div className="admin-art-orbit"><BookOpen size={54} strokeWidth={1.35} /></div>
          <div className="admin-art-spark spark-one" />
          <div className="admin-art-spark spark-two" />
          <div className="admin-art-feature-card">
            <span className="admin-art-feature-icon"><Layers size={18} /></span>
            <span><small>ACADEMIC CONTROL CENTRE</small><strong>One connected workspace</strong><em>Courses · Students · Faculty</em></span>
            <ArrowUpRight size={16} />
          </div>
          <div className="admin-art-float"><Users size={16} /><span>LEARNER HUB</span></div>
        </div>
      </section>

      <section className="admin-metric-grid" aria-label="Institution metrics">
        <article className="admin-metric-card">
          <span className="admin-metric-icon teal"><Users size={20} /></span>
          <span className="admin-metric-label">Total students</span>
          <strong>{loading ? '—' : studentTotal ?? '—'}</strong>
          <small>{studentError ? 'Student service unavailable' : 'Registered learner records'}</small>
        </article>
        <article className="admin-metric-card">
          <span className="admin-metric-icon blue"><BookOpen size={20} /></span>
          <span className="admin-metric-label">Course catalogue</span>
          <strong>{loading ? '—' : courseTotal ?? '—'}</strong>
          <small>{courseError ? 'Course service unavailable' : `${activeCourses} active in loaded records`}</small>
        </article>
        <article className="admin-metric-card">
          <span className="admin-metric-icon amber"><Users size={20} /></span>
          <span className="admin-metric-label">Instructors</span>
          <strong>{loading ? '—' : instructorTotal ?? '—'}</strong>
          <small>{instructorError ? 'Instructor service unavailable' : `${activeInstructorCount} active faculty`}</small>
        </article>
        <article className="admin-metric-card">
          <span className="admin-metric-icon slate"><Award size={20} /></span>
          <span className="admin-metric-label">Certificates</span>
          <strong>{loading ? '—' : certificateTotal ?? '—'}</strong>
          <small>{certificateError ? 'Certificate service unavailable' : `${issuedCertificateCount} active issued`}</small>
        </article>
      </section>

      {(courseError || studentError || instructorError || certificateError) && (
        <div className="dashboard-inline-alert" role="status">
          <Activity size={17} />
          <span>{[courseError, studentError, instructorError, certificateError].filter(Boolean).join(' ')}</span>
          <Link to="/settings">Check API settings <ArrowUpRight size={14} /></Link>
        </div>
      )}

      <section className="admin-analytics-grid">
        <article className="surface-card analytics-card analytics-card-wide">
          <div className="analytics-heading">
            <div><span className="card-kicker">COURSE ECONOMICS</span><h2>Course fee comparison</h2><p>Top courses by listed fee · live catalogue data</p></div>
            <span className="analytics-heading-icon"><Activity size={18} /></span>
          </div>
          {loading ? <div className="chart-empty"><span className="loading-spinner" /> Loading course data…</div> : feeChartData.length ? (
            <div className="chart-area">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={feeChartData} margin={{ top: 10, right: 10, left: 4, bottom: 4 }}>
                  <CartesianGrid stroke="#e9edf6" strokeDasharray="4 5" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#7f89a1', fontSize: 12 }} axisLine={false} tickLine={false} interval={0} />
                  <YAxis tick={{ fill: '#8b94a8', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(value) => `₹${Number(value).toLocaleString('en-IN')}`} width={72} />
                  <Tooltip formatter={(value) => [formatFee(value), 'Course fee']} contentStyle={{ border: '1px solid #e6e9f2', borderRadius: 12, boxShadow: '0 12px 30px rgba(31,40,85,.12)', fontSize: 13 }} />
                  <Bar dataKey="fee" radius={[7, 7, 0, 0]} maxBarSize={54}>
                    {feeChartData.map((entry, index) => <Cell key={`${entry.name}-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <div className="chart-empty"><BookOpen size={23} /><strong>No fee data available</strong><span>Add course fee details to see a comparison.</span></div>}
        </article>

        <article className="surface-card analytics-card">
          <div className="analytics-heading">
            <div><span className="card-kicker">ACADEMIC STRUCTURE</span><h2>Course duration mix</h2><p>Distribution of catalogue programmes</p></div>
            <span className="analytics-heading-icon"><Layers size={18} /></span>
          </div>
          {loading ? <div className="chart-empty"><span className="loading-spinner" /> Loading…</div> : durationData.length ? (
            <>
              <div className="duration-chart-wrap">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={durationData} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="82%" paddingAngle={3} stroke="none">
                      {durationData.map((entry, index) => <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ border: '1px solid #ebdfd7', borderRadius: 10 }} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="duration-chart-center"><strong>{courseTotal ?? courses.length}</strong><span>courses</span></div>
              </div>
              <div className="chart-legend">
                {durationData.map((entry, index) => <div key={entry.name}><span style={{ background: CHART_COLORS[index % CHART_COLORS.length] }} /><span>{entry.name}</span><strong>{entry.value}</strong></div>)}
              </div>
            </>
          ) : <div className="chart-empty"><Layers size={23} /><strong>No course data available</strong><span>Your catalogue breakdown will appear here.</span></div>}
        </article>
      </section>

      <section className="admin-lower-grid">
        <article className="surface-card recent-students-card">
          <div className="analytics-heading">
            <div><span className="card-kicker">LEARNER ADMINISTRATION</span><h2>Recent student records</h2><p>Latest records returned by the student directory.</p></div>
            <Link to="/students" className="text-action">View all <ArrowRight size={15} /></Link>
          </div>
          {loading ? <div className="list-empty"><span className="loading-spinner" /> Loading student records…</div> : recentStudents.length ? (
            <div className="recent-student-list">
              {recentStudents.map((student, index) => {
                const name = studentName(student);
                const regNo = student.regNo || student.registrationNo || student.registration_no || '—';
                return <div className="recent-student-row" key={student.id || regNo || index}>
                  <span className="recent-student-avatar">{name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
                  <span className="recent-student-name"><strong>{name}</strong><small>{student.email || 'No email recorded'}</small></span>
                  <span className="id-chip">{regNo}</span>
                </div>;
              })}
            </div>
          ) : <div className="list-empty"><Users size={22} /><strong>No student records to display</strong><span>{studentError || 'New registrations will appear here.'}</span></div>}
        </article>

        <aside className="surface-card admin-next-steps-card">
          <div className="analytics-heading"><div><span className="card-kicker">WORKSPACE MANAGEMENT</span><h2>Keep things moving</h2><p>Common administration tasks.</p></div></div>
          <Link to="/courses" className="admin-task-link"><span className="admin-task-icon teal"><BookOpen size={17} /></span><span><strong>Manage courses</strong><small>Review fees, duration and availability</small></span><ArrowUpRight size={16} /></Link>
          <Link to="/batches" className="admin-task-link"><span className="admin-task-icon blue"><Layers size={17} /></span><span><strong>Manage batches</strong><small>Divide courses into cohorts and assign faculty</small></span><ArrowUpRight size={16} /></Link>
          <Link to="/students" className="admin-task-link"><span className="admin-task-icon blue"><Users size={17} /></span><span><strong>Manage students</strong><small>Review registrations and learner records</small></span><ArrowUpRight size={16} /></Link>
          <Link to="/enrollments" className="admin-task-link"><span className="admin-task-icon teal"><Layers size={17} /></span><span><strong>Manage enrolments</strong><small>Enrol learners and track course progress</small></span><ArrowUpRight size={16} /></Link>
          <Link to="/attendance" className="admin-task-link"><span className="admin-task-icon blue"><Calendar size={17} /></span><span><strong>Mark attendance</strong><small>Record daily sessions and review register</small></span><ArrowUpRight size={16} /></Link>
          <Link to="/instructors" className="admin-task-link"><span className="admin-task-icon slate"><Users size={17} /></span><span><strong>Manage instructors</strong><small>Maintain faculty profiles and course assignments</small></span><ArrowUpRight size={16} /></Link>
          <Link to="/certification" className="admin-task-link"><span className="admin-task-icon teal"><Award size={17} /></span><span><strong>Issue certificates</strong><small>Generate and verify completion credentials</small></span><ArrowUpRight size={16} /></Link>
          <Link to="/fees" className="admin-task-link"><span className="admin-task-icon blue"><CreditCard size={17} /></span><span><strong>Fees &amp; payments</strong><small>Record receipts and monitor pending fees</small></span><ArrowUpRight size={16} /></Link>
          <Link to="/settings" className="admin-task-link"><span className="admin-task-icon slate"><Shield size={17} /></span><span><strong>Review system settings</strong><small>Check backend and service connectivity</small></span><ArrowUpRight size={16} /></Link>
          <div className="admin-data-note"><CheckCircle size={16} /><span>Charts and counts use API responses. Unavailable modules are labelled instead of showing sample figures.</span></div>
        </aside>
      </section>
    </>
  );
}

function StudentOverview({ firstName, registrationNo, email }) {
  const [courses, setCourses] = useState([]);
  const [courseTotal, setCourseTotal] = useState(0);
  const [enrollments, setEnrollments] = useState([]);
  const [attendanceSummary, setAttendanceSummary] = useState(null);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [catalogueError, setCatalogueError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      masterApi.get('/course/get-list', { params: { offset: 0, limit: 6 } }),
      studentApi.get('/enrollment/my-courses'),
      studentApi.get('/attendance/my-attendance'),
      studentApi.get('/certificate/my-certificates'),
    ]).then(([courseResult, enrollmentResult, attendanceResult, certificateResult]) => {
      if (!active) return;
      if (courseResult.status === 'fulfilled') {
        const list = unwrapList(courseResult.value).filter((course) => course.status !== false);
        setCourses(list.slice(0, 3));
        setCourseTotal(getTotal(courseResult.value, list));
        setCatalogueError('');
      } else {
        const error = courseResult.reason;
        setCatalogueError(error?.response?.status === 403
          ? 'Your institution has not enabled the learner course catalogue for student accounts yet.'
          : 'The course catalogue could not be reached. Please try again later.');
      }

      if (enrollmentResult.status === 'fulfilled') {
        const list = unwrapList(enrollmentResult.value).filter((item) => item.status !== 'DROPPED');
        setEnrollments(list);
      }

      if (attendanceResult.status === 'fulfilled') {
        setAttendanceSummary(attendanceResult.value?.data?.data || null);
      }

      if (certificateResult.status === 'fulfilled') {
        const list = unwrapList(certificateResult.value).filter((item) => item.status === 'ISSUED');
        setCertificates(list);
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const completedCount = enrollments.filter((item) => item.status === 'COMPLETED').length;
  const activeCount = enrollments.filter((item) => item.status === 'ACTIVE').length;
  const totalSessions = attendanceSummary?.totalSessions ?? 0;
  const attendedSessions = (attendanceSummary?.presentCount ?? 0) + (attendanceSummary?.lateCount ?? 0);

  return (
    <div className="student-dashboard-content">
      <section className="student-welcome-panel">
        <div className="student-welcome-copy">
          <span className="student-welcome-kicker">YOUR LEARNING WORKSPACE</span>
          <h1>Welcome back, {firstName}.</h1>
          <p>Discover courses, keep track of your learning and find your academic information in one place.</p>
          <div className="student-identity-line">
            {registrationNo && <span><User size={15} /> {registrationNo}</span>}
            {email && <span>{email}</span>}
          </div>
          <Link to="/courses" className="student-welcome-button">Explore courses <ArrowRight size={16} /></Link>
        </div>
        <div className="student-welcome-art" aria-hidden="true"><div className="student-art-ring ring-one" /><div className="student-art-ring ring-two" /><div className="student-art-book"><BookOpen size={58} strokeWidth={1.25} /></div><span className="student-art-dot dot-one" /><span className="student-art-dot dot-two" /></div>
      </section>

      <section className="student-learning-stats">
        <article className="student-learning-stat"><span className="student-stat-icon teal"><BookOpen size={19} /></span><div><small>Courses to explore</small><strong>{loading ? '—' : courseTotal}</strong><span>Available in your catalogue</span></div><Link to="/courses" aria-label="Explore courses"><ArrowUpRight size={17} /></Link></article>
        <article className="student-learning-stat"><span className="student-stat-icon blue"><Activity size={19} /></span><div><small>My learning</small><strong>{loading ? '—' : enrollments.length}</strong><span>{enrollments.length ? `${activeCount} active · ${completedCount} completed` : 'No enrolments yet'}</span></div><Link to="/my-learning" aria-label="View my learning"><ArrowUpRight size={17} /></Link></article>
        <article className="student-learning-stat"><span className="student-stat-icon amber"><Calendar size={19} /></span><div><small>Attendance</small><strong>{loading ? '—' : totalSessions ? `${attendanceSummary.attendancePercentage}%` : 'No sessions'}</strong><span>{totalSessions ? `${attendedSessions} of ${totalSessions} sessions attended` : 'No sessions marked yet'}</span></div><Link to="/attendance" aria-label="View attendance"><ArrowUpRight size={17} /></Link></article>
        <article className="student-learning-stat"><span className="student-stat-icon violet"><Award size={19} /></span><div><small>Certificates</small><strong>{loading ? '—' : certificates.length}</strong><span>{certificates.length ? 'Issued credentials ready' : 'No certificates issued yet'}</span></div><Link to="/certification" aria-label="View certificates"><ArrowUpRight size={17} /></Link></article>
      </section>

      <section className="student-dashboard-section">
        <div className="student-section-heading"><div><span className="card-kicker">START LEARNING</span><h2>Courses you can explore</h2><p>Browse programmes currently listed by your institution.</p></div><Link to="/courses" className="text-action">View catalogue <ArrowRight size={15} /></Link></div>
        {loading ? <div className="student-course-grid">{[1, 2, 3].map((item) => <div className="student-course-skeleton" key={item} />)}</div> : catalogueError ? (
          <div className="student-empty-state"><span className="student-empty-icon"><BookOpen size={22} /></span><strong>Course catalogue unavailable</strong><p>{catalogueError}</p><Link to="/courses" className="student-outline-button">Open course catalogue <ArrowRight size={15} /></Link></div>
        ) : courses.length ? (
          <div className="student-course-grid">
            {courses.map((course, index) => <article className="student-course-card" key={course.id || course.courseId || index}>
              <div className={`student-course-art course-art-${index % 3}`}><span>LEARNIFY PROGRAMME</span><BookOpen size={33} strokeWidth={1.4} /></div>
              <div className="student-course-card-body"><div className="student-course-meta"><span>{course.courseDuration || course.duration || 'Programme'}</span><span>{formatFee(course.courseFee ?? course.fee)}</span></div><h3>{courseName(course)}</h3><p>{course.courseDescription || course.description || 'Explore the programme details and learning outcomes.'}</p><Link to="/courses" className="student-course-link">View course <ArrowRight size={15} /></Link></div>
            </article>)}
          </div>
        ) : <div className="student-empty-state"><span className="student-empty-icon"><BookOpen size={22} /></span><strong>Your institution has not published courses yet</strong><p>When courses are available, they will appear here for you to explore.</p></div>}
      </section>

      <section className="student-dashboard-bottom">
        <article className="surface-card student-progress-card">
          <div className="student-section-heading"><div><span className="card-kicker">YOUR PROGRESS</span><h2>Learning activity</h2><p>Your enrolled courses and completion progress.</p></div><Link to="/my-learning" className="text-action">Open My learning <ArrowRight size={15} /></Link></div>
          {enrollments.length ? (
            <div className="overview-activity-list">
              {enrollments.slice(0, 4).map((item) => (
                <div className="overview-activity-row" key={item.id || item.enrollmentCode}>
                  <div className="overview-activity-row-top">
                    <strong>{item.courseName}</strong>
                    <small>{item.progressPercent ?? 0}% · {item.status === 'COMPLETED' ? 'Completed' : 'In progress'}</small>
                  </div>
                  <div className="progress-track">
                    <div className={`progress-fill ${item.status === 'COMPLETED' ? 'completed' : ''}`} style={{ width: `${item.progressPercent ?? 0}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="student-no-activity"><span><Clock size={22} /></span><div><strong>No learning activity to show yet</strong><p>After you enrol in a course, your lessons, completion progress and recent activity will appear in this space.</p><Link to="/courses">Find your first course <ArrowRight size={14} /></Link></div></div>
          )}
        </article>
        <aside className="surface-card student-quick-links">
          <span className="card-kicker">STUDENT SERVICES</span><h2>Quick access</h2>
          <Link to="/my-learning"><BookOpen size={17} /><span><strong>My learning</strong><small>Enrolled courses and progress</small></span><ArrowUpRight size={15} /></Link>
          <Link to="/attendance"><Calendar size={17} /><span><strong>Attendance</strong><small>Class attendance records</small></span><ArrowUpRight size={15} /></Link>
          <Link to="/fees"><CreditCard size={17} /><span><strong>Fees &amp; payments</strong><small>Balances and fee receipts</small></span><ArrowUpRight size={15} /></Link>
          <Link to="/certification"><Award size={17} /><span><strong>Certificates</strong><small>Completed course credentials</small></span><ArrowUpRight size={15} /></Link>
          <Link to="/settings"><Shield size={17} /><span><strong>My account</strong><small>Profile and account information</small></span><ArrowUpRight size={15} /></Link>
        </aside>
      </section>
    </div>
  );
}

export default function Overview() {
  const { name, role, email, registrationNo } = useAuth();
  const firstName = (name || 'there').split(' ')[0];
  const isAdmin = role === 'ROLE_ADMIN';
  const today = new Intl.DateTimeFormat('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());

  return (
    <div className={`dashboard-page overview-page ${isAdmin ? 'admin-overview-page' : 'student-overview-page'}`}>
      {isAdmin
        ? <AdminOverview firstName={firstName} today={today} />
        : <StudentOverview firstName={firstName} registrationNo={registrationNo} email={email} />}
    </div>
  );
}
