import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle,
  FileText,
  Info,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Shield,
  Upload,
  User,
  X,
} from 'react-feather';
import { api } from '../../../services/apiClient';
import {
  INDIAN_CITIES_BY_STATE,
  INDIAN_STATES_AND_UTS,
} from '../../../data/indiaLocations';

const initialForm = {
  regNo: '',
  firstName: '',
  middleName: '',
  lastName: '',
  dob: '',
  gender: '',
  streetAddress: '',
  city: '',
  state: '',
  country: 'India',
  zipcode: '',
  email: '',
  phone: '',
  image: null,
};

const inputClass = 'w-full min-h-[50px] rounded-xl border border-slate-200 bg-white px-4 py-3 text-[15px] leading-5 text-slate-800 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10';

function Field({ label, htmlFor, required = false, hint, children, className = '' }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[14px] font-semibold leading-5 text-slate-700">
        {label}{required && <span className="ml-1 text-rose-500">*</span>}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-[12px] leading-4 text-slate-500">{hint}</p>}
    </div>
  );
}

function Section({ icon: Icon, title, description, children, number }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_3px_14px_rgba(25,42,65,0.035)]">
      <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/65 px-6 py-5 sm:px-7">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-700">
          <Icon size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {number && <span className="rounded-md bg-indigo-50 px-2 py-1 text-[11px] font-bold tracking-wide text-indigo-800">{number}</span>}
            <h2 className="text-[17px] font-bold tracking-tight text-slate-900 sm:text-[18px]">{title}</h2>
          </div>
          <p className="mt-0.5 text-[13px] leading-5 text-slate-500">{description}</p>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-x-6 gap-y-6 px-6 py-6 sm:grid-cols-2 sm:px-7 sm:py-7 lg:grid-cols-3 lg:gap-x-7 lg:gap-y-7">
        {children}
      </div>
    </section>
  );
}

function AddStudent() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [recordType, setRecordType] = useState('new');
  const [createLoginAccount, setCreateLoginAccount] = useState(true);
  const [imagePreview, setImagePreview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdStudent, setCreatedStudent] = useState(null);

  const suggestedCities = useMemo(
    () => INDIAN_CITIES_BY_STATE[form.state] || [],
    [form.state],
  );

  useEffect(() => () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  const updateValue = (name, value) => {
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'state' ? { city: '' } : {}),
    }));
  };

  const updateField = (event) => {
    const { name, value, files } = event.target;
    if (name === 'image') {
      const file = files?.[0];
      if (!file) return;
      if (!['image/jpeg', 'image/png'].includes(file.type)) {
        toast.error('Please upload a JPG or PNG image.');
        event.target.value = '';
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Profile image must not exceed 5 MB.');
        event.target.value = '';
        return;
      }
      setImagePreview((current) => {
        if (current) URL.revokeObjectURL(current);
        return URL.createObjectURL(file);
      });
      setForm((current) => ({ ...current, image: file }));
      return;
    }
    updateValue(name, value);
  };

  const changeRecordType = (nextType) => {
    setRecordType(nextType);
    setForm((current) => ({ ...current, regNo: '' }));
    setCreateLoginAccount(nextType === 'new');
  };

  const clearImagePreview = () => {
    setImagePreview((current) => {
      if (current) URL.revokeObjectURL(current);
      return '';
    });
  };

  const resetForm = () => {
    if (!window.confirm('Clear all student details entered in this form?')) return;
    setForm(initialForm);
    setRecordType('new');
    setCreateLoginAccount(true);
    clearImagePreview();
    setCreatedStudent(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (recordType === 'legacy' && !/^[A-Za-z0-9][A-Za-z0-9/-]{2,29}$/.test(form.regNo.trim())) {
      toast.error('Enter a valid legacy registration number (3–30 letters, numbers, / or -).');
      return;
    }
    if (!/^[6-9]\d{9}$/.test(form.phone)) {
      toast.error('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!/^\d{6}$/.test(form.zipcode)) {
      toast.error('Enter a valid 6-digit Indian PIN code.');
      return;
    }

    const payload = new FormData();
    Object.entries(form).forEach(([key, value]) => {
      if (key === 'image') {
        if (value) payload.append(key, value);
      } else if (key !== 'regNo' || recordType === 'legacy') {
        if (value !== null && value !== undefined) payload.append(key, value);
      }
    });
    payload.append('legacyRecord', String(recordType === 'legacy'));
    payload.append('createLoginAccount', String(createLoginAccount));

    setSubmitting(true);
    try {
      const response = await api.post('/api/admin/student/add', payload);
      const student = response.data?.data || {};
      const result = {
        regNo: student.regNo || student.registrationNo || form.regNo || 'Generated by the system',
        name: student.fullname || [form.firstName, form.middleName, form.lastName].filter(Boolean).join(' '),
        email: student.email || form.email,
        accountCreated: response.data?.accountCreated ?? createLoginAccount,
        legacy: recordType === 'legacy',
      };
      setCreatedStudent(result);
      toast.success(response.data?.message || 'Student added successfully.');
      setForm(initialForm);
      clearImagePreview();
      setRecordType('new');
      setCreateLoginAccount(true);
    } catch (error) {
      const data = error.response?.data;
      if (data?.errors) {
        Object.values(data.errors).forEach((message) => toast.error(message));
      } else {
        toast.error(data?.message || 'Unable to add student. Please check the details and try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const selectedModeLabel = recordType === 'new' ? 'New admission' : 'Legacy student record';

  return (
    <div className="dashboard-page add-student-page space-y-6 pb-32">
      <ToastContainer position="top-right" autoClose={3500} />

      <header className="flex flex-col gap-4 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <button
            type="button"
            onClick={() => navigate('/students')}
            className="mb-3 inline-flex items-center gap-2 rounded-lg py-1 text-[14px] font-semibold text-slate-500 transition hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <ArrowLeft size={16} /> Back to students
          </button>
          <div className="mb-1.5 flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] text-indigo-700">
            <span className="h-2 w-2 rounded-full bg-indigo-500" /> LEARNER ADMINISTRATION
          </div>
          <h1 className="text-[clamp(1.8rem,2.2vw,2.35rem)] font-bold leading-tight tracking-tight text-slate-950">Add a student</h1>
          <p className="mt-1.5 max-w-3xl text-[15px] leading-6 text-slate-600">
            Create a new admission or bring an existing student record into Learnify.
          </p>
        </div>
        <div className="inline-flex w-fit shrink-0 items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-[13px] font-semibold text-indigo-800">
          <Shield size={15} /> Admin workspace
        </div>
      </header>

      {createdStudent && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm sm:p-6">
          <div className="flex items-start gap-3">
            <CheckCircle className="mt-0.5 shrink-0 text-emerald-700" size={22} />
            <div className="min-w-0 flex-1">
              <h2 className="text-[17px] font-bold text-emerald-950">Student record created</h2>
              <p className="mt-1 text-[14px] text-emerald-800">{createdStudent.name} has been added to the student directory.</p>
              <div className="mt-3 grid gap-2 text-[14px] sm:grid-cols-2">
                <p><span className="text-emerald-700">Registration number: </span><strong className="break-all text-emerald-950">{createdStudent.regNo}</strong></p>
                <p><span className="text-emerald-700">Email: </span><strong className="break-all text-emerald-950">{createdStudent.email}</strong></p>
              </div>
              <p className="mt-3 text-[13px] leading-5 text-emerald-800">
                {createdStudent.accountCreated
                  ? 'Portal login account was created. Login credentials have been sent to the student email address.'
                  : 'No portal login was created. You can provision access later from the student account administration workflow.'}
              </p>
              <button type="button" onClick={() => navigate('/students')} className="mt-3 text-[14px] font-bold text-emerald-900 underline underline-offset-4">Open student directory</button>
            </div>
            <button type="button" onClick={() => setCreatedStudent(null)} aria-label="Dismiss success message" className="rounded-lg p-1.5 text-emerald-700 transition hover:bg-emerald-100"><X size={18} /></button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_3px_16px_rgba(25,42,65,0.045)]">
          <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-5 sm:px-7">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700"><FileText size={19} /></span>
            <div className="min-w-0 flex-1">
              <h2 className="text-[17px] font-bold text-slate-900 sm:text-[18px]">Choose student record type</h2>
              <p className="mt-0.5 text-[13px] leading-5 text-slate-500">This determines how the registration number and portal access are handled.</p>
            </div>
            <span className="hidden rounded-full bg-slate-100 px-3 py-1.5 text-[12px] font-semibold text-slate-600 sm:inline-flex">Step 1 of 2</span>
          </div>

          <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
            <button
              type="button"
              onClick={() => changeRecordType('new')}
              aria-pressed={recordType === 'new'}
              className={`group flex min-h-[124px] items-center gap-4 rounded-2xl border p-5 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/15 sm:p-6 ${recordType === 'new' ? 'border-indigo-600 bg-indigo-50/70 shadow-[inset_0_0_0_1px_rgba(99,102,241,.12)]' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'}`}
            >
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${recordType === 'new' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'}`}><User size={21} /></span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-bold text-slate-900">New admission</span>
                  {recordType === 'new' && <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-800">Selected</span>}
                </span>
                <span className="mt-1 block text-[13px] leading-5 text-slate-600">For a student joining now. Learnify assigns a new registration number automatically.</span>
              </span>
              <span className={`ml-auto h-5 w-5 shrink-0 rounded-full border-2 ${recordType === 'new' ? 'border-indigo-700 bg-indigo-700 shadow-[inset_0_0_0_3px_white]' : 'border-slate-300 bg-white'}`} />
            </button>

            <button
              type="button"
              onClick={() => changeRecordType('legacy')}
              aria-pressed={recordType === 'legacy'}
              className={`group flex min-h-[112px] items-center gap-4 rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-600/10 sm:p-5 ${recordType === 'legacy' ? 'border-indigo-500 bg-indigo-50/70 shadow-[inset_0_0_0_1px_rgba(99,102,241,.10)]' : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'}`}
            >
              <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${recordType === 'legacy' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-600'}`}><BookOpen size={21} /></span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-bold text-slate-900">Legacy student record</span>
                  {recordType === 'legacy' && <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-indigo-800">Selected</span>}
                </span>
                <span className="mt-1 block text-[13px] leading-5 text-slate-600">For older registers or another system. Preserve the student's existing registration number.</span>
              </span>
              <span className={`ml-auto h-5 w-5 shrink-0 rounded-full border-2 ${recordType === 'legacy' ? 'border-indigo-600 bg-indigo-600 shadow-[inset_0_0_0_3px_white]' : 'border-slate-300 bg-white'}`} />
            </button>
          </div>

          <div className="grid gap-4 border-t border-slate-100 bg-slate-50/55 p-5 sm:grid-cols-2 sm:p-6">
            {recordType === 'legacy' ? (
              <Field label="Existing registration number" htmlFor="regNo" required hint="This value is retained. It must be unique in Learnify.">
                <input id="regNo" name="regNo" value={form.regNo} onChange={updateField} required maxLength={30} pattern="[A-Za-z0-9][A-Za-z0-9/-]{2,29}" className={inputClass} placeholder="e.g. 2021/BCA/014" />
              </Field>
            ) : (
              <div className="flex min-h-[82px] items-center gap-3 rounded-xl border border-indigo-100 bg-indigo-50/80 px-4 py-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-indigo-800"><CheckCircle size={19} /></span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-indigo-800">Registration number</p>
                  <p className="mt-0.5 text-[15px] font-bold text-slate-900">Generated automatically</p>
                  <p className="mt-0.5 text-[12px] leading-4 text-slate-600">A unique LRN number is assigned when saved.</p>
                </div>
              </div>
            )}

            <div className="flex min-h-[82px] items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3.5">
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-slate-800">Create student portal login</p>
                <p className="mt-1 text-[12px] leading-4 text-slate-500">Generate a temporary password and email the login details.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-label="Create student portal login"
                aria-checked={createLoginAccount}
                onClick={() => setCreateLoginAccount((value) => !value)}
                className={`relative h-7 w-12 shrink-0 rounded-full transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-600/15 ${createLoginAccount ? 'bg-indigo-700' : 'bg-slate-300'}`}
              >
                <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-sm transition ${createLoginAccount ? 'left-6' : 'left-1'}`} />
              </button>
            </div>
          </div>
          <div className="mx-5 mb-5 flex items-start gap-2.5 rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 text-[13px] leading-5 text-slate-600 sm:mx-6 sm:mb-6">
            <Info size={16} className="mt-0.5 shrink-0 text-slate-500" />
            {createLoginAccount
              ? 'The backend generates a unique temporary password. It is emailed once and is never displayed on this screen.'
              : 'The student record will be saved without portal access. You can create the login account later.'}
          </div>
        </section>

        <Section icon={User} number="01" title="Personal information" description="Enter the student's identity details.">
          <Field label="First name" htmlFor="firstName" required>
            <input className={inputClass} id="firstName" name="firstName" value={form.firstName} onChange={updateField} required maxLength={60} autoComplete="given-name" placeholder="Enter first name" />
          </Field>
          <Field label="Middle name" htmlFor="middleName" hint="Optional">
            <input className={inputClass} id="middleName" name="middleName" value={form.middleName} onChange={updateField} maxLength={60} autoComplete="additional-name" placeholder="Enter middle name" />
          </Field>
          <Field label="Last name" htmlFor="lastName" required>
            <input className={inputClass} id="lastName" name="lastName" value={form.lastName} onChange={updateField} required maxLength={60} autoComplete="family-name" placeholder="Enter last name" />
          </Field>
          <Field label="Date of birth" htmlFor="dob" required>
            <div className="relative"><Calendar size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input className={`${inputClass} pl-11`} id="dob" name="dob" type="date" value={form.dob} onChange={updateField} max={new Date().toISOString().slice(0, 10)} required /></div>
          </Field>
          <Field label="Gender" htmlFor="gender" required>
            <select className={inputClass} id="gender" name="gender" value={form.gender} onChange={updateField} required>
              <option value="">Select gender</option><option value="male">Male</option><option value="female">Female</option><option value="other">Other</option>
            </select>
          </Field>
        </Section>

        <Section icon={MapPin} number="02" title="Address details" description="Use Indian state and city data. Town names can also be entered manually.">
          <Field label="Street address" htmlFor="streetAddress" required className="sm:col-span-2 lg:col-span-3">
            <input className={inputClass} id="streetAddress" name="streetAddress" value={form.streetAddress} onChange={updateField} required maxLength={180} autoComplete="street-address" placeholder="House / flat, street, area or landmark" />
          </Field>
          <Field label="State / Union Territory" htmlFor="state" required>
            <select className={inputClass} id="state" name="state" value={form.state} onChange={updateField} required>
              <option value="">Choose state or UT</option>
              {INDIAN_STATES_AND_UTS.map((state) => <option value={state} key={state}>{state}</option>)}
            </select>
          </Field>
          <Field label="City / town" htmlFor="city" required hint="Choose a suggestion or enter a town name.">
            <input className={inputClass} id="city" name="city" list="admin-student-city-suggestions" value={form.city} onChange={updateField} required maxLength={80} autoComplete="address-level2" placeholder={form.state ? 'Enter or select city' : 'Select a state first'} />
            <datalist id="admin-student-city-suggestions">{suggestedCities.map((city) => <option key={city} value={city} />)}</datalist>
          </Field>
          <Field label="PIN code" htmlFor="zipcode" required hint="6-digit Indian postal PIN code.">
            <input className={inputClass} id="zipcode" name="zipcode" value={form.zipcode} onChange={(event) => updateValue('zipcode', event.target.value.replace(/\D/g, '').slice(0, 6))} required inputMode="numeric" pattern="\d{6}" maxLength={6} placeholder="e.g. 834001" />
          </Field>
          <div className="flex min-h-[48px] items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 sm:col-span-2 lg:col-span-3">
            <span className="text-lg" aria-hidden="true">🇮🇳</span><div className="flex flex-wrap items-center gap-x-2 gap-y-0.5"><p className="text-[14px] font-semibold text-slate-800">India</p><p className="text-[12px] text-slate-500">Country is fixed for this registration form.</p></div>
          </div>
        </Section>

        <Section icon={Phone} number="03" title="Contact information" description="Use an active email and mobile number for student communication.">
          <Field label="Mobile number" htmlFor="phone" required hint="10-digit Indian mobile number.">
            <div className="flex min-h-[48px] overflow-hidden rounded-xl border border-slate-200 bg-white transition focus-within:border-indigo-600 focus-within:ring-4 focus-within:ring-indigo-600/10"><span className="flex items-center border-r border-slate-200 bg-slate-50 px-4 text-[14px] font-semibold text-slate-600">+91</span><input className="min-w-0 flex-1 px-4 py-3 text-[15px] text-slate-800 outline-none placeholder:text-slate-400" id="phone" name="phone" type="tel" value={form.phone} onChange={(event) => updateValue('phone', event.target.value.replace(/\D/g, '').slice(0, 10))} required inputMode="numeric" pattern="[6-9]\d{9}" maxLength={10} autoComplete="tel-national" placeholder="98765 43210" /></div>
          </Field>
          <Field label="Email address" htmlFor="email" required hint="Login credentials will be sent here if portal access is enabled.">
            <div className="relative"><Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" /><input className={`${inputClass} pl-11`} id="email" name="email" type="email" value={form.email} onChange={updateField} required maxLength={254} autoComplete="email" placeholder="student@example.com" /></div>
          </Field>
        </Section>

        <Section icon={Upload} number="04" title="Profile photo" description="Add a clear student photograph for identification. This is optional.">
          <div className="sm:col-span-2 lg:col-span-3">
            <div className="flex flex-col items-start gap-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/80 p-4 sm:flex-row sm:items-center sm:p-5">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-400 shadow-sm">
                {imagePreview ? <img src={imagePreview} alt="Student preview" className="h-full w-full object-cover" /> : <User size={29} />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold text-slate-800">{form.image?.name || 'Upload student photograph'}</p>
                <p className="mt-1 text-[13px] text-slate-500">JPG or PNG · Maximum 5 MB · Optional</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <label htmlFor="image" className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-[13px] font-semibold text-slate-700 transition hover:border-indigo-500 hover:text-indigo-800"><Upload size={15} /> Choose image</label>
                  {form.image && <button type="button" onClick={() => { setForm((current) => ({ ...current, image: null })); clearImagePreview(); }} className="inline-flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-semibold text-rose-600 transition hover:bg-rose-50"><X size={15} /> Remove</button>}
                </div>
                <input className="sr-only" id="image" name="image" type="file" accept="image/jpeg,image/png" onChange={updateField} />
              </div>
            </div>
          </div>
        </Section>

        <div className="sticky bottom-3 z-10 flex flex-col gap-4 rounded-2xl border border-indigo-100 bg-white/95 p-5 shadow-[0_14px_40px_rgba(48,46,112,0.13)] backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:px-7 sm:py-5">
          <div className="min-w-0">
            <p className="text-[14px] font-semibold text-slate-800">Ready to add this student?</p>
            <p className="mt-0.5 text-[12px] leading-5 text-slate-500">Adding as: {selectedModeLabel}. Fields marked <span className="font-bold text-rose-500">*</span> are required.</p>
          </div>
          <div className="flex w-full shrink-0 flex-col-reverse gap-2 sm:w-auto sm:flex-row">
            <button type="button" onClick={resetForm} disabled={submitting} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-[14px] font-semibold text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-700 disabled:opacity-50"><RefreshCw size={16} /> Reset form</button>
            <button type="submit" disabled={submitting} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6558df] to-[#4f46c6] px-7 text-[14px] font-bold text-white shadow-[0_7px_18px_rgba(89,78,208,0.22)] transition hover:-translate-y-0.5 hover:from-[#574bd0] hover:to-[#4239b6] hover:shadow-[0_10px_22px_rgba(89,78,208,0.28)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 sm:w-auto">
              {submitting ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> Saving student…</> : <><CheckCircle size={17} /> Add student</>}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export default AddStudent;
