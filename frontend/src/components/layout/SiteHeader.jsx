import AuthBadge from './AuthBadge'

export default function SiteHeader({
  isArabic,
  menuOpen,
  onToggleMenu,
  navigate,
  page,
  copy,
  onSimulator,
  artworkCount,
  authUser,
  onSignIn,
  language,
  onToggleLanguage,
}) {
  return (
    <header className={`topbar ${menuOpen ? 'menu-open' : ''}`}>
      <button className="brand-lockup" onClick={() => navigate('home')}>
        <span className="brand-mark">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="brand-name">
          RUBIK<span>AI</span>
        </span>
      </button>
      <button
        className="menu-toggle"
        aria-label={isArabic ? 'قائمة التنقل' : 'Navigation menu'}
        aria-expanded={menuOpen}
        aria-controls="main-navigation"
        onClick={() => onToggleMenu()}
      >
        <span />
        <span />
        <span />
      </button>
      <nav id="main-navigation" aria-label="Main navigation" className="main-nav flex items-center">
        <button className={page === 'studio' ? 'active' : ''} onClick={() => navigate('studio')}>
          {copy.studio}
        </button>
        <button onClick={() => onSimulator()}>{isArabic ? 'المحاكاة' : 'Simulator'}</button>
        <button
          className={page === 'arcade' ? 'active arcade-nav' : 'arcade-nav'}
          onClick={() => navigate('arcade')}
        >
          {isArabic ? 'مساحة اللعب' : 'Arcade'}
        </button>
        <button className={page === 'chat' ? 'active' : ''} onClick={() => navigate('chat')}>
          {copy.chat}
        </button>
        <button className={page === 'stories' ? 'active' : ''} onClick={() => navigate('stories')}>
          {copy.stories}
        </button>
        <button className={page === 'gallery' ? 'active' : ''} onClick={() => navigate('gallery')}>
          {copy.gallery} <span className="nav-count">{artworkCount || ''}</span>
        </button>
        <button className={page === 'camera' ? 'active' : ''} onClick={() => navigate('camera')}>
          {copy.scan} <span className="experimental-pill">LAB</span>
        </button>
      </nav>
      <div className="top-actions flex items-center">
        <button className="language-toggle" onClick={() => onToggleLanguage()}>
          {language === 'EN' ? 'عربي' : 'EN'}
        </button>
        <AuthBadge isArabic={isArabic} user={authUser} onOpen={onSignIn} />
        <div className="avatar">{authUser ? authUser.email?.[0]?.toUpperCase() : '✳'}</div>
      </div>
    </header>
  )
}
