export default function SiteFooter({ onHome }) {
  return (
    <footer className="site-footer">
      <div className="footer-brand">
        <span className="brand-mark small">
          <i />
          <i />
          <i />
          <i />
        </span>{' '}
        RUBIK AI <span>— CUBE AS A LANGUAGE</span>
      </div>
      <div>MOVE THE CUBE. SHAPE THE INTELLIGENCE. CREATE YOUR WORLD.</div>
      <button onClick={() => onHome()}>BACK TO TOP ↑</button>
    </footer>
  )
}
