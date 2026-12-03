export default function GalleryPage({
  isArabic,
  copy,
  authUser,
  artworks,
  onStudio,
  onSignIn,
  onOpenArtwork,
  onDelete,
}) {
  return (
    <main className="page-wrap gallery-page">
      <div className="section-heading">
        <div>
          <span className="eyebrow">{isArabic ? 'مجموعتك الخاصة' : 'YOUR PRIVATE COLLECTION'}</span>
          <h1>{copy.galleryTitle}</h1>
          <p>{copy.galleryDescription}</p>
        </div>
        <button className="primary-button" onClick={() => onStudio()}>
          {copy.backStudio} <span>↗</span>
        </button>
      </div>
      {!authUser ? (
        <div className="empty-gallery">
          <div className="empty-symbol">▧</div>
          <h2>{isArabic ? 'ابدأ معرضك بتسجيل الدخول.' : 'Your gallery starts with a sign in.'}</h2>
          <p>
            {isArabic
              ? 'استكشف الاستوديو كضيف، ثم سجّل الدخول لحفظ أعمالك.'
              : 'Explore the studio as a guest, then sign in to save and revisit your work.'}
          </p>
          <button className="primary-button" onClick={() => onSignIn()}>
            {copy.signIn} <span>↗</span>
          </button>
        </div>
      ) : artworks.length === 0 ? (
        <div className="empty-gallery">
          <div className="empty-symbol">✳</div>
          <h2>{isArabic ? 'مساحة لدراستك الأولى.' : 'A little room for your first study.'}</h2>
          <p>
            {isArabic
              ? 'اطلب من الذكاء الاصطناعي تفسير المكعب، ثم احفظ العمل هنا.'
              : 'Ask AI for a cube interpretation in the studio to create a render, then save it here.'}
          </p>
          <button className="primary-button" onClick={() => onStudio()}>
            {copy.backStudio} <span>↗</span>
          </button>
        </div>
      ) : (
        <div className="gallery-grid">
          {artworks.map((item) => (
            <article className="art-card" key={item.id}>
              <button
                className="art-image"
                onClick={() =>
                  onOpenArtwork({ ...item, image: item.imageBase64, kind: item.artworkType })
                }
              >
                <img src={item.imageBase64} alt={item.title} />
                <span className="art-open">View ↗</span>
              </button>
              <div className="art-card-info">
                <div>
                  <span className="eyebrow">{item.artworkType || 'CUBE STUDY'}</span>
                  <h3>{item.title}</h3>
                  <p>{item.createdAt?.toDate?.().toLocaleDateString() || 'Saved just now'}</p>
                </div>
                <button
                  className="icon-button delete-button"
                  title="Delete saved study"
                  onClick={() => onDelete(item.id)}
                >
                  ⌫
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}
