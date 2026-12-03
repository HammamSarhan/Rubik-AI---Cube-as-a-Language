import { firebaseReady } from '../../firebase/client'
import { logout } from '../../services/auth'

export default function AuthBadge({ user, onOpen, isArabic }) {
  if (!firebaseReady)
    return (
      <button className="header-signin" onClick={onOpen}>
        Firebase setup <span>↗</span>
      </button>
    )
  return user ? (
    <button className="header-signin signed-in" onClick={() => logout()}>
      <span className="user-dot">{user.email?.[0]?.toUpperCase()}</span>{' '}
      {isArabic ? 'تسجيل الخروج' : 'Sign out'}
    </button>
  ) : (
    <button className="header-signin" onClick={onOpen}>
      {isArabic ? 'تسجيل الدخول' : 'Sign in'} <span>↗</span>
    </button>
  )
}
