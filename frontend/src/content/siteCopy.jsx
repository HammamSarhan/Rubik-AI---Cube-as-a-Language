export function getSiteCopy(isArabic) {
  return isArabic
    ? {
        studio: 'الاستوديو',
        gallery: 'المعرض',
        scan: 'مسح مكعب',
        chat: 'محادثة AI',
        stories: 'قصص المكعب',
        signIn: 'تسجيل الدخول',
        homeEyebrow: 'لغة جديدة للإبداع',
        heroTitle: (
          <>
            حرّك المكعب.
            <br />
            <em>شكّل الذكاء.</em>
          </>
        ),
        heroDescription:
          'كل حركة إشارة، وكل نمط احتمال. اكتشف آلة إبداعية جديدة يتحول فيها اللغز المألوف إلى عالم نابض بالحياة.',
        start: 'ابدأ الإبداع',
        explore: 'استكشف المعرض',
        studioTitle: 'استوديو المكعب',
        galleryTitle: (
          <>
            أعمالك <em>المحفوظة.</em>
          </>
        ),
        galleryDescription: 'حالات مكعب حقيقية وأعمال محفوظة في معرضك الشخصي.',
        backStudio: 'العودة إلى الاستوديو',
        scanTitle: (
          <>
            أحضر المكعب <em>إلى المشهد.</em>
          </>
        ),
        scanDescription: 'معاينة بالكاميرا واختيار يدوي للألوان. التعرف التلقائي غير مفعّل.',
      }
    : {
        studio: 'Studio',
        gallery: 'Gallery',
        scan: 'Scan',
        chat: 'AI chat',
        stories: 'Stories',
        signIn: 'Sign in',
        homeEyebrow: 'A NEW LANGUAGE FOR CREATION',
        heroTitle: (
          <>
            Move the cube.
            <br />
            <em>Shape intelligence.</em>
          </>
        ),
        heroDescription:
          'Every turn is a signal. Every pattern, a possibility. Explore a new kind of creative instrument, where a familiar puzzle becomes a world in motion.',
        start: 'Start creating',
        explore: 'Explore the gallery',
        studioTitle: 'Cube Studio',
        galleryTitle: (
          <>
            Saved <em>studies.</em>
          </>
        ),
        galleryDescription: 'Real cube states and studio renders saved to your account.',
        backStudio: 'Back to studio',
        scanTitle: (
          <>
            Bring a cube <em>into view.</em>
          </>
        ),
        scanDescription:
          'Camera preview plus manual color capture. Automatic recognition is not enabled.',
      }
}
