import { Link } from 'react-router-dom';
import { Clock, Globe, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Card, Button, Badge } from '../components/UI';

export default function PendingApprovalPage() {
  const { profile, logout } = useAuth();
  const isDeclined = profile?.role === 'declined';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center p-4">
      <Card className="max-w-lg w-full space-y-5 text-center p-6 sm:p-8">
        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto ${
            isDeclined
              ? 'bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400'
              : 'bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
          }`}
        >
          <Clock className="w-7 h-7" />
        </div>

        <div className="space-y-2">
          <Badge tone={isDeclined ? 'red' : 'amber'}>
            {isDeclined ? 'Account Request Not Approved' : 'Pending Advisor Approval'}
          </Badge>
          <h1 className="text-xl font-extrabold">
            {isDeclined ? 'Access Not Approved' : `Welcome, ${profile?.name || 'Friend'}!`}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {isDeclined ? (
              <>
                This account (<strong>{profile?.email}</strong>) was not approved for member or
                parent portal access. You are still welcome to browse our public Fryeburg Academy
                FFA website anytime!
              </>
            ) : (
              <>
                Your Fryeburg Academy FFA account (<strong>{profile?.email}</strong>) has been
                created and sent to our FFA Advisor for approval.
              </>
            )}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 space-y-1.5 text-left">
          <p className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-ffa-blue dark:text-ffa-gold" />
            What happens next?
          </p>
          <p>
            • If you are a <strong>Parent or Guardian</strong>, your Advisor will approve you for
            the <strong>Parent Hub</strong> (and link you to your student!).
          </p>
          <p>
            • If you are a <strong>Fryeburg Academy student</strong>, you can also sign up with your{' '}
            <code>@fryeburgacademy.org</code> or <code>@myfryeburg.org</code> email for instant
            access, or wait for your Advisor to approve this account.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link to="/public">
            <Button variant="primary" icon={Globe}>
              Browse Public Chapter Website
            </Button>
          </Link>
          <Button variant="secondary" icon={LogOut} onClick={logout}>
            Sign Out
          </Button>
        </div>
      </Card>
    </div>
  );
}
