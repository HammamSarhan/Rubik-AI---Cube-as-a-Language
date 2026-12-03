import { useState } from 'react'
import { cubeStories } from './stories'

export default function StoriesPage({ onPlay, isArabic }) {
  const [selectedId, setSelectedId] = useState(null)
  const selected = cubeStories.find((story) => story.id === selectedId)
  const name = (story) => (isArabic ? story.arabicTitle : story.title)
  const description = (story) => (isArabic ? story.arabicDescription : story.description)
  return (
    <main className="stories-page page-wrap">
      <div className="stories-hero">
        <div>
          <span className="eyebrow">RUBIK AI / THE STORY ARCHIVE</span>
          <h1>
            {isArabic ? (
              <>
                حكايات <em>المكعب.</em>
              </>
            ) : (
              <>
                Cube <em>stories.</em>
              </>
            )}
          </h1>
          <p>
            {isArabic
              ? 'كل تسلسل يغيّر الحالة ويعيد تشكيل عالمك. اختر فصلاً والعبه على المكعب.'
              : 'Every sequence changes the state and reshapes your world. Choose a chapter and play it on the cube.'}
          </p>
        </div>
        <div className="story-motif">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
      {selected ? (
        <section className="story-reader">
          <button className="back-link" onClick={() => setSelectedId(null)}>
            ← {isArabic ? 'كل القصص' : 'All stories'}
          </button>
          <div className="story-reader-heading">
            <span className="story-orb" style={{ '--story': selected.color }}>
              ✳
            </span>
            <div>
              <span className="eyebrow">{isArabic ? 'قصة تفاعلية' : 'INTERACTIVE CUBE STORY'}</span>
              <h2>{name(selected)}</h2>
              <p>{isArabic ? selected.arabicLead : selected.lead}</p>
            </div>
          </div>
          <p className="story-description">{description(selected)}</p>
          <div className="story-chapters">
            {selected.chapters.map((chapter, index) => (
              <article className="chapter-card" key={`${selected.id}-${index}`}>
                <div className="chapter-number">0{index + 1}</div>
                <div className="chapter-content">
                  <span className="eyebrow">
                    {isArabic ? `الفصل ${index + 1}` : `CHAPTER ${index + 1}`}
                  </span>
                  <h3>{isArabic ? chapter.arabicTitle : chapter.title}</h3>
                  <div className="chapter-moves">
                    {chapter.moves.map((move, moveIndex) => (
                      <i key={`${move}-${moveIndex}`}>{move}</i>
                    ))}
                  </div>
                </div>
                <button className="primary-button" onClick={() => onPlay(chapter.moves)}>
                  {isArabic ? 'العب الفصل' : 'Play chapter'} <span>↗</span>
                </button>
              </article>
            ))}
          </div>
          <div className="story-note">
            {isArabic
              ? 'قصص أصلية من تصميم RUBIK AI، وليست أعمالاً مولّدة أو محفوظة من مستخدمين.'
              : 'Original RUBIK AI stories. These are curated sequences, not generated or user-saved artwork.'}
          </div>
        </section>
      ) : (
        <div className="story-shelf">
          {cubeStories.map((story, index) => (
            <button className="story-card" key={story.id} onClick={() => setSelectedId(story.id)}>
              <span className="story-card-count">STORY / 0{index + 1}</span>
              <div className="story-card-art" style={{ '--story': story.color }}>
                <div className="story-wire" />
                <div className="story-cube">
                  {Array.from({ length: 9 }, (_, i) => (
                    <i key={i} />
                  ))}
                </div>
                <span>R / U / F</span>
              </div>
              <div className="story-card-copy">
                <span className="eyebrow">
                  {isArabic
                    ? 'تسلسلان · حالة حقيقية'
                    : `${story.chapters.length} CHAPTERS · REAL CUBE MOVES`}
                </span>
                <h2>{name(story)}</h2>
                <p>{isArabic ? story.arabicLead : story.lead}</p>
                <span className="story-open">
                  {isArabic ? 'افتح القصة' : 'Open story'} <b>↗</b>
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </main>
  )
}
