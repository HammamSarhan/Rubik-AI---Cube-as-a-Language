import CubeView from '../components/CubeView'

export default function HomePage({ copy, cube, onTurn, onNavigate, isArabic }) {
  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="home-copy">
          <span className="eyebrow">
            <i /> {copy.homeEyebrow}
          </span>
          <h1>{copy.heroTitle}</h1>
          <p>{copy.heroDescription}</p>
          <div className="home-buttons flex items-center">
            <button className="primary-button" onClick={() => onNavigate('studio')}>
              {copy.start} <span>↗</span>
            </button>
            <button className="text-button" onClick={() => onNavigate('gallery')}>
              {copy.explore} <span>→</span>
            </button>
          </div>
          <div className="hero-footnote">
            <span className="green-dot" />{' '}
            {isArabic
              ? 'حركاتك. عالمك. مساحة للإبداع.'
              : 'YOUR MOVES. YOUR WORLD. YOURS TO EXPLORE.'}
          </div>
        </div>
        <div className="hero-object">
          <div className="hero-glow" />
          <div className="hero-cube-shell">
            <CubeView isArabic={isArabic} cube={cube} onTurn={onTurn} />
          </div>
          <div className="hero-side-note">
            STUDY 001
            <br />
            <span>FORM IN MOTION</span>
          </div>
        </div>
      </section>
      <section className="home-bottom">
        <div>
          <span>01 / {isArabic ? 'تفاعل' : 'INTERACT'}</span>
          <h3>{isArabic ? 'حرّك المكعب.' : 'Give it a turn.'}</h3>
          <p>
            {isArabic
              ? 'تحوّل أداة مألوفة إلى مساحة مفتوحة للابتكار.'
              : 'A familiar object becomes an open-ended instrument.'}
          </p>
        </div>
        <div>
          <span>02 / {isArabic ? 'ترجم' : 'TRANSLATE'}</span>
          <h3>{isArabic ? 'راقب النمط وهو يتشكل.' : 'See a pattern emerge.'}</h3>
          <p>
            {isArabic
              ? 'الخصائص المقاسة تعيد تشكيل عالم ثلاثي الأبعاد.'
              : 'Measured properties reshape a responsive 3D world.'}
          </p>
        </div>
        <div>
          <span>03 / {isArabic ? 'ابتكر' : 'CREATE'}</span>
          <h3>{isArabic ? 'احتفظ بما يلهمك.' : 'Keep what moves you.'}</h3>
          <p>
            {isArabic
              ? 'احفظ دراسات المكعب في معرضك الخاص.'
              : 'Save cube studies to your own private gallery.'}
          </p>
        </div>
      </section>
    </main>
  )
}
