import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast, ToastContainer } from 'react-toastify';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Camera,
  CheckCircle,
  Globe,
  Mail,
  MapPin,
  Phone,
  Shield,
  UploadCloud,
  User,
  X,
} from 'react-feather';
import { useAuth } from '../../../auth/AuthContext';
import { studentApi } from '../../../services/apiClient';
import AuthLayout from '../../components/auth/AuthLayout';
import OTPModal from './OTPModal';
import {
  INDIAN_CITIES_BY_STATE,
  INDIAN_STATES,
  INDIAN_UNION_TERRITORIES,
} from '../../../data/indiaLocations';

const createInitialForm = (googleProfile = null) => ({
  regNo: '',
  firstName: googleProfile?.givenName || '',
  middleName: '',
  lastName: googleProfile?.familyName || '',
  dob: '',
  gender: '',
  streetAddress: '',
  city: '',
  state: '',
  country: 'India',
  zipcode: '',
  email: googleProfile?.email || '',
  phone: '',
  image: null,
});

// eslint-disable-next-line react/prop-types
function RegistrationField({ label, htmlFor, required = false, hint, children, className = '' }) {
  return (
    <div className={`registration-field ${className}`.trim()}>
      <label htmlFor={htmlFor}>
        {label}
        {required && <span className="registration-required">*</span>}
      </label>
      {children}
      {hint && <small className="registration-field-hint">{hint}</small>}
    </div>
  );
}

// eslint-disable-next-line react/prop-types
function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="registration-section-heading">
      <span className="registration-section-icon"><Icon size={17} /></span>
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </div>
  );
}

function StudentRegistration() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [googleProfile, setGoogleProfile] = useState(() => location.state?.googleProfile || null);
  const [formData, setFormData] = useState(() => createInitialForm(location.state?.googleProfile || null));
  const [imagePreview, setImagePreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [otp, setOtp] = useState('');
  const [isOtpModalOpen, setIsOtpModalOpen] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState('');
  const [signedInAfterRegistration, setSignedInAfterRegistration] = useState(false);

  useEffect(() => () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
  }, [imagePreview]);

  const handleChange = (event) => {
    const { name, value, files } = event.target;

    if (name === 'image') {
      const file = files?.[0];
      if (!file) return;
      if (!file.type.startsWith('image/')) {
        toast.error('Please choose an image file.');
        event.target.value = '';
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        toast.error('The profile photo must be smaller than 5 MB.');
        event.target.value = '';
        return;
      }
      setFormData((current) => ({ ...current, image: file }));
      setImagePreview(URL.createObjectURL(file));
      return;
    }

    if (name === 'state') {
      setFormData((current) => ({ ...current, state: value, city: '' }));
      return;
    }

    if (name === 'phone') {
      setFormData((current) => ({ ...current, phone: value.replace(/\D/g, '').slice(0, 10) }));
      return;
    }

    if (name === 'zipcode') {
      setFormData((current) => ({ ...current, zipcode: value.replace(/\D/g, '').slice(0, 6) }));
      return;
    }

    setFormData((current) => ({ ...current, [name]: value }));
  };

  const createRegistrationPayload = (includeOtp = false) => {
    const payload = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      if (key === 'image') {
        if (value) payload.append(key, value);
      } else if (value !== null && value !== undefined) {
        payload.append(key, value);
      }
    });
    if (includeOtp) payload.append('otp', otp.trim());
    return payload;
  };

  const resetForm = (preserveGoogle = true) => {
    const activeGoogle = preserveGoogle ? googleProfile : null;
    if (!preserveGoogle) setGoogleProfile(null);
    setFormData(createInitialForm(activeGoogle));
    setImagePreview(null);
    setOtp('');
    const fileInput = document.getElementById('registration-image');
    if (fileInput) fileInput.value = '';
  };

  const handleReset = () => {
    const hasEnteredData = Object.entries(formData).some(([key, value]) => (
      key === 'image' ? Boolean(value) : key !== 'country' && Boolean(value)
    ));
    if (!hasEnteredData) return;
    if (window.confirm('Clear all information entered in this form?')) {
      resetForm(true);
      setRegistrationSuccess('');
      setSignedInAfterRegistration(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setRegistrationSuccess('');
    setSignedInAfterRegistration(false);

    if (!/^[6-9]\d{9}$/.test(formData.phone)) {
      toast.error('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!/^\d{6}$/.test(formData.zipcode)) {
      toast.error('Enter a valid 6-digit Indian PIN code.');
      return;
    }

    setLoading(true);
    try {
      if (googleProfile?.idToken) {
        const payload = createRegistrationPayload(false);
        payload.append('googleIdToken', googleProfile.idToken);
        const response = await studentApi.post('/student/google-register', payload, {
          skipAuth: true,
        });
        const registrationNo = response.data?.data?.regNo || response.data?.regNo || '';
        if (response.data?.token) {
          login(response.data.token);
          setSignedInAfterRegistration(true);
        }
        setGoogleProfile(null);
        setRegistrationSuccess(registrationNo);
        resetForm(false);
        toast.success('Student account created and signed in with Google.');
        return;
      }

      await studentApi.post('/student/initiate-registration', createRegistrationPayload(), {
        skipAuth: true,
      });
      setOtp('');
      setIsOtpModalOpen(true);
      toast.success('A verification code has been sent to your email.');
    } catch (error) {
      const validationErrors = error.response?.data?.errors;
      if (validationErrors) {
        Object.values(validationErrors).flat().forEach((message) => toast.error(String(message)));
      } else if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else if (error.request) {
        toast.error('Unable to reach the server. Please try again.');
      } else {
        toast.error(error.message || 'Could not start registration. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(otp.trim())) {
      toast.error('Enter the 6-digit verification code sent to your email.');
      return;
    }

    setLoading(true);
    try {
      const response = await studentApi.post('/student/add', createRegistrationPayload(true), {
        skipAuth: true,
      });
      const registrationNo = response.data?.data?.regNo || response.data?.regNo || '';
      setIsOtpModalOpen(false);
      setRegistrationSuccess(registrationNo);
      resetForm();
      toast.success('Your student registration is complete.');
    } catch (error) {
      const message = error.response?.data?.message || 'The code could not be verified. Please check it and try again.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  const today = new Date().toISOString().slice(0, 10);
  const citySuggestions = formData.state ? (INDIAN_CITIES_BY_STATE[formData.state] || []) : [];

  return (
    <AuthLayout className="auth-form-screen student-registration-screen">
      <div className="student-registration-content">
        <div className="registration-topbar">
          <button type="button" className="auth-back-link" onClick={() => navigate('/student-login')}>
            <ArrowLeft size={15} /> Back to student sign in
          </button>
          <span className="registration-secure-label"><Shield size={13} /> Secure student enrolment</span>
        </div>

        <header className="registration-page-heading">
          <span className="auth-kicker">STUDENT PORTAL</span>
          <h2>Create your student account.</h2>
          <p>Enter your details below to begin your registration with the institution.</p>
        </header>

        <div className="registration-process" aria-label="Registration process">
          <div className="registration-process-step is-current">
            <span>01</span>
            <div><strong>Your details</strong><small>Personal information</small></div>
          </div>
          <div className={`registration-process-step ${googleProfile ? 'is-complete' : ''}`}>
            <span>02</span>
            <div>
              <strong>{googleProfile ? 'Google verified' : 'Email verification'}</strong>
              <small>{googleProfile ? 'Email confirmed via Google' : 'Verify your email address'}</small>
            </div>
          </div>
          <div className="registration-process-step">
            <span>03</span>
            <div><strong>Account ready</strong><small>Receive your credentials</small></div>
          </div>
        </div>

        {registrationSuccess && (
          <div className="registration-success-banner" role="status">
            <span className="registration-success-icon"><CheckCircle size={18} /></span>
            <div>
              <strong>Registration completed successfully</strong>
              <p>
                {registrationSuccess
                  ? <>Your registration number is <b>{registrationSuccess}</b>. Keep it for future reference.</>
                  : 'Your details have been submitted successfully. You can now return to the student portal.'}
              </p>
            </div>
            <button type="button" onClick={() => navigate(signedInAfterRegistration ? '/' : '/student-login')}>
              {signedInAfterRegistration ? 'Open student dashboard' : 'Go to sign in'} <ArrowRight size={14} />
            </button>
          </div>
        )}

        <form className="registration-form" onSubmit={handleRegister}>
          <section className="registration-section-card">
            <SectionHeading
              icon={User}
              title="Personal information"
              description="Tell us a little about yourself. Fields marked with * are required."
            />
            <div className="registration-grid registration-grid-three">
              <RegistrationField label="First name" htmlFor="firstName" required>
                <input className="registration-control" id="firstName" name="firstName" type="text" autoComplete="given-name" placeholder="e.g. Rahul" value={formData.firstName} onChange={handleChange} maxLength={60} required />
              </RegistrationField>
              <RegistrationField label="Middle name" htmlFor="middleName" hint="Optional">
                <input className="registration-control" id="middleName" name="middleName" type="text" autoComplete="additional-name" placeholder="Middle name" value={formData.middleName} onChange={handleChange} maxLength={60} />
              </RegistrationField>
              <RegistrationField label="Last name" htmlFor="lastName" required>
                <input className="registration-control" id="lastName" name="lastName" type="text" autoComplete="family-name" placeholder="e.g. Kumar" value={formData.lastName} onChange={handleChange} maxLength={60} required />
              </RegistrationField>
              <RegistrationField label="Date of birth" htmlFor="dob" required>
                <div className="registration-control-with-icon">
                  <Calendar size={16} />
                  <input className="registration-control registration-control-plain" id="dob" name="dob" type="date" autoComplete="bday" max={today} value={formData.dob} onChange={handleChange} required />
                </div>
              </RegistrationField>
              <RegistrationField label="Gender" htmlFor="gender" required>
                <select className="registration-control" id="gender" name="gender" value={formData.gender} onChange={handleChange} required>
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </RegistrationField>
            </div>
          </section>

          <section className="registration-section-card">
            <SectionHeading
              icon={MapPin}
              title="Address details"
              description="Add your current residential address in India."
            />
            <div className="registration-grid registration-grid-two">
              <RegistrationField label="Street address" htmlFor="streetAddress" required className="registration-field-wide">
                <input className="registration-control" id="streetAddress" name="streetAddress" type="text" autoComplete="street-address" placeholder="House / flat, street, area or landmark" value={formData.streetAddress} onChange={handleChange} maxLength={180} required />
              </RegistrationField>
              <RegistrationField label="State / Union Territory" htmlFor="state" required>
                <select className="registration-control" id="state" name="state" autoComplete="address-level1" value={formData.state} onChange={handleChange} required>
                  <option value="">Choose your state or UT</option>
                  <optgroup label="States">
                    {INDIAN_STATES.map((state) => <option key={state} value={state}>{state}</option>)}
                  </optgroup>
                  <optgroup label="Union Territories">
                    {INDIAN_UNION_TERRITORIES.map((state) => <option key={state} value={state}>{state}</option>)}
                  </optgroup>
                </select>
              </RegistrationField>
              <RegistrationField label="City / Town" htmlFor="city" required hint="Choose a suggestion or type your city name.">
                <input
                  className="registration-control"
                  id="city"
                  name="city"
                  type="text"
                  autoComplete="address-level2"
                  list="registration-city-suggestions"
                  placeholder={formData.state ? 'Select or enter your city' : 'Select a state first'}
                  value={formData.city}
                  onChange={handleChange}
                  disabled={!formData.state}
                  maxLength={80}
                  required
                />
                <datalist id="registration-city-suggestions">
                  {citySuggestions.map((city) => <option key={city} value={city} />)}
                </datalist>
              </RegistrationField>
              <RegistrationField label="PIN code" htmlFor="zipcode" required hint="6-digit Indian postal PIN code">
                <input className="registration-control" id="zipcode" name="zipcode" type="text" inputMode="numeric" autoComplete="postal-code" placeholder="e.g. 834001" pattern="[0-9]{6}" title="Enter a 6-digit Indian PIN code" value={formData.zipcode} onChange={handleChange} required />
              </RegistrationField>
              <RegistrationField label="Country" htmlFor="country">
                <div className="registration-country-field">
                  <span aria-hidden="true">🇮🇳</span>
                  <input className="registration-control" id="country" name="country" value="India" readOnly />
                  <span className="registration-fixed-tag">Fixed</span>
                </div>
              </RegistrationField>
            </div>
            <p className="registration-location-note"><Globe size={13} /> State and city suggestions are stored in the frontend. You can enter any Indian town manually.</p>
          </section>

          <section className="registration-section-card">
            <SectionHeading
              icon={Phone}
              title="Contact information"
              description="We will use these details for registration updates and verification."
            />
            <div className="registration-grid registration-grid-two">
              <RegistrationField label="Mobile number" htmlFor="phone" required hint="10-digit Indian mobile number">
                <div className="registration-phone-field">
                  <span>+91</span>
                  <input className="registration-control" id="phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" pattern="[6-9][0-9]{9}" title="Enter a valid 10-digit Indian mobile number" value={formData.phone} onChange={handleChange} required />
                </div>
              </RegistrationField>
              <RegistrationField
                label="Email address"
                htmlFor="email"
                required
                hint={googleProfile ? 'Verified with Google Sign-In' : undefined}
              >
                <div className="registration-control-with-icon">
                  <Mail size={16} />
                  <input
                    className="registration-control registration-control-plain"
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    readOnly={Boolean(googleProfile)}
                    maxLength={120}
                    required
                  />
                </div>
              </RegistrationField>
            </div>
          </section>

          <section className="registration-section-card registration-document-section">
            <SectionHeading
              icon={Camera}
              title="Profile photo"
              description="Add a recent photo so your institution can identify your student record."
            />
            <div className="registration-upload-row">
              <div className="registration-photo-preview">
                {imagePreview ? <img src={imagePreview} alt="Student profile preview" /> : <User size={25} />}
              </div>
              <div className="registration-upload-copy">
                <strong>{formData.image ? formData.image.name : 'Upload a profile photo'}</strong>
                <span>JPG, PNG or WebP · Maximum file size 5 MB · Optional</span>
                <div className="registration-upload-actions">
                  <label className="registration-upload-button" htmlFor="registration-image"><UploadCloud size={14} /> Choose photo</label>
                  {imagePreview && (
                    <button className="registration-remove-photo" type="button" onClick={() => { setFormData((current) => ({ ...current, image: null })); setImagePreview(null); const input = document.getElementById('registration-image'); if (input) input.value = ''; }}>
                      <X size={13} /> Remove
                    </button>
                  )}
                </div>
              </div>
              <input className="registration-file-input" id="registration-image" name="image" type="file" accept="image/png,image/jpeg,image/webp" onChange={handleChange} />
            </div>
          </section>

          <div className="registration-form-footer">
            <p><Shield size={14} /> Your information is submitted securely to your institution.</p>
            <div className="registration-form-actions">
              <button type="button" className="registration-reset-button" onClick={handleReset}>Clear form</button>
              <button type="submit" className="registration-submit-button" disabled={loading}>
                {loading
                  ? <><span className="auth-button-spinner" /> {googleProfile ? 'Creating account…' : 'Sending…'}</>
                  : <>{googleProfile ? 'Complete registration' : 'Continue to verification'} <ArrowRight size={15} /></>}
              </button>
            </div>
          </div>
        </form>
      </div>

      <OTPModal
        isOpen={isOtpModalOpen}
        onClose={() => { if (!loading) { setIsOtpModalOpen(false); setOtp(''); } }}
        otp={otp}
        setOtp={setOtp}
        handleVerifyOtp={handleVerifyOtp}
        loading={loading}
        email={formData.email}
      />
      <ToastContainer position="top-right" autoClose={3500} newestOnTop theme="light" />
    </AuthLayout>
  );
}

export default StudentRegistration;
