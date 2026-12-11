import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogIn, UserPlus, Sun, Moon, Shield, ArrowLeft, GraduationCap, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useCollection } from '../services/dataStore';
import { getRoleSummary, isFryeburgSchoolEmail } from '../data/constants';
import { Button, Card, Input } from '../components/UI';
import InstallAppButton from '../components/InstallAppButton';

function DemoQuickLogin({ switchDemoUser }) {
  const { data: users } = useCollection('users');
  if (users.length === 0) return null;
  return (
    <Card className="bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900">
      <div className="flex items-center gap-2 mb-3">
        <Shield className="w-4 h-4 text-amber-700 dark:text-amber-400" />
        <h2 className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300">
          Local Preview — Quick Sign In
        </h2>
      </div>
      <p className="text-xs text-slate-600 dark:text-slate-400 mb-3">
        Firebase keys aren’t connected yet, so you can click any role below to preview the portal immediately:
      </p>
      <div className="grid grid-cols-1 gap-2">
        {users.slice(0, 5).map((u) => (
          <button
            key={u.id}
            type="button"
            onClick={() => switchDemoUser(u.uid || u.id)}
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-ffa-blue dark:hover:border-ffa-gold text-left transition-colors cursor-pointer"
          >
            <div>
              <div className="text-xs font-semibold text-slate-900 dark:text-white">{u.name}</div>
              <div className="text-[11px] text-slate-500">{u.email}</div>
            </div>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950 text-ffa-blue dark:text-blue-300">
              {getRoleSummary(u)}
            </span>
          </button>
        ))}
      </div>
    </Card>
  );
}

export default function AuthPage() {
  const { login, register, resetPassword, isDemoMode, switchDemoUser } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [accountType, setAccountType] = useState('student'); // 'student' | 'parent'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [gradYear, setGradYear] = useState('2028');
  const [phone, setPhone] = useState('');
  const [studentNames, setStudentNames] = useState('');
  const [error, setError] = useState('');
  const [resetNotice, setResetNotice] = useState('');
  const [sendingReset, setSendingReset] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleForgotPassword = async () => {
    setError('');
    setResetNotice('');
    if (!email.trim()) {
      setError('Enter your email address above first, then click "Forgot password?"');
      return;
    }
    setSendingReset(true);
    try {
      await resetPassword(email);
      setResetNotice(
        `Password reset email sent to ${email.trim().toLowerCase()}! Check your inbox (and spam/junk folder) for the reset link.`
      );
    } catch (err) {
      setError(err.message || 'Could not send password reset email.');
    } finally {
      setSendingReset(false);
    }
  };

  const isSchoolEmail = isFryeburgSchoolEmail(email);
  const effectiveAccountType = isSchoolEmail ? 'student' : accountType;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'register') {
        if (!name.trim()) throw new Error('Please enter your full name.');
        if (password.length < 6) throw new Error('Password must be at least 6 characters.');
        await register({
          name,
          email,
          password,
          gradYear: effectiveAccountType === 'student' ? gradYear : '',
          phone: effectiveAccountType === 'parent' || !isSchoolEmail ? phone : '',
          studentNames: effectiveAccountType === 'parent' ? studentNames : '',
        });
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col">
      {/* Top Bar */}
      <div className="px-6 py-4 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 hover:opacity-85 transition-opacity">
          <div className="w-9 h-9 rounded-lg bg-ffa-blue text-ffa-gold font-black flex items-center justify-center">
            FFA
          </div>
          <span className="font-bold text-slate-900 dark:text-white">Fryeburg Academy FFA Portal</span>
        </Link>
        <div className="flex items-center gap-2">
          <InstallAppButton />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Public Site
          </Link>
          <button
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {isDark ? <Sun className="w-4 h-4 text-ffa-gold" /> : <Moon className="w-4 h-4 text-ffa-blue" />}
            {isDark ? 'Light' : 'Dark'}
          </button>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full space-y-6">
          {/* Header Banner */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-xs font-semibold text-ffa-blue dark:text-blue-300">
              Official Chapter Hub
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {mode === 'login'
                ? 'Sign in to access CDEs, LDEs, SAEs, POA, and Parent Hub.'
                : 'Students with @fryeburgacademy.org or @myfryeburg.org emails are approved automatically. Parents & guardians using personal emails will be approved by the Advisor.'}
            </p>
          </div>

          <Card>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      I am a...
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setAccountType('student')}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                          effectiveAccountType === 'student'
                            ? 'border-ffa-blue bg-blue-50 dark:bg-blue-950/60 text-ffa-blue dark:text-blue-200 dark:border-blue-600'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <GraduationCap className="w-4 h-4" />
                        Student / Member
                      </button>
                      <button
                        type="button"
                        onClick={() => setAccountType('parent')}
                        disabled={isSchoolEmail}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                          isSchoolEmail
                            ? 'opacity-50 cursor-not-allowed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-400'
                            : effectiveAccountType === 'parent'
                            ? 'cursor-pointer border-ffa-blue bg-blue-50 dark:bg-blue-950/60 text-ffa-blue dark:text-blue-200 dark:border-blue-600'
                            : 'cursor-pointer border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Users className="w-4 h-4" />
                        Parent / Guardian
                      </button>
                    </div>
                    {isSchoolEmail && accountType === 'parent' && (
                      <p className="mt-1.5 text-[11px] text-blue-700 dark:text-blue-300">
                        Fryeburg school emails are automatically created as school member accounts. Your Advisor can update teacher or parent roles after sign-up.
                      </p>
                    )}
                  </div>

                  {effectiveAccountType === 'student' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <Input
                          label="Full Name"
                          placeholder="Alex Johnson"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          required
                        />
                      </div>
                      <Input
                        label="Grad Year"
                        placeholder="2028"
                        value={gradYear}
                        onChange={(e) => setGradYear(e.target.value)}
                      />
                    </div>
                  ) : (
                    <Input
                      label="Full Name"
                      placeholder="Jamie Johnson"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  )}
                </>
              )}

              <Input
                label="Email Address"
                type="email"
                placeholder={
                  mode === 'register' && effectiveAccountType === 'student'
                    ? 'you@fryeburgacademy.org'
                    : 'you@example.com'
                }
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              {mode === 'register' && effectiveAccountType === 'parent' && (
                <Input
                  label="Student Name(s) (Optional)"
                  placeholder="e.g., Alex Johnson"
                  value={studentNames}
                  onChange={(e) => setStudentNames(e.target.value)}
                />
              )}

              {mode === 'register' &&
                (effectiveAccountType === 'parent' ||
                  (email.includes('@') && !isSchoolEmail)) && (
                  <Input
                    label="Parent / Guardian Phone Number (Optional)"
                    type="tel"
                    placeholder="(207) 555-1234"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                )}

              <Input
                label="Password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              {mode === 'login' && (
                <div className="flex justify-end -mt-2">
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    disabled={sendingReset}
                    className="text-xs font-semibold text-ffa-blue dark:text-ffa-gold hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {sendingReset ? 'Sending reset email...' : 'Forgot password?'}
                  </button>
                </div>
              )}

              {resetNotice && (
                <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300">
                  {resetNotice}
                </div>
              )}

              {error && (
                <div className="p-3 rounded-lg bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                className="w-full"
                size="lg"
                icon={mode === 'login' ? LogIn : UserPlus}
                disabled={submitting}
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign In'
                  : effectiveAccountType === 'parent'
                  ? 'Request Parent Account'
                  : 'Create Member Account'}
              </Button>
            </form>
          </Card>

          {/* Local Demo Quick-Login (only mounts listener in Demo Mode) */}
          {isDemoMode && <DemoQuickLogin switchDemoUser={switchDemoUser} />}
        </div>
      </div>
    </div>
  );
}
