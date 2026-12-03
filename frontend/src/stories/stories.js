export const cubeStories = [
  {
    id: 'first-light',
    title: 'The First Light',
    arabicTitle: 'الضوء الأول',
    lead: 'A small turn opens a wider world.',
    arabicLead: 'حركة صغيرة تفتح عالماً أوسع.',
    description:
      'Begin with a solved cube, then let one careful sequence break the stillness. Notice how order becomes a new kind of color.',
    arabicDescription:
      'ابدأ بمكعب محلول، ثم دع تسلسلاً هادئاً يبدد السكون. لاحظ كيف يتحول النظام إلى لون جديد.',
    color: '#f1c95c',
    chapters: [
      { title: 'A quiet beginning', arabicTitle: 'بداية هادئة', moves: ['R', 'U', "R'", "U'"] },
      {
        title: 'The light returns',
        arabicTitle: 'عودة الضوء',
        moves: ['F', 'U', 'R', "U'", "R'", "F'"],
      },
    ],
  },
  {
    id: 'color-orbit',
    title: 'Orbit of Six',
    arabicTitle: 'مدار الألوان الستة',
    lead: 'A palette finds its own gravity.',
    arabicLead: 'تجد الألوان جاذبيتها الخاصة.',
    description:
      'Trace a loop across the faces. The world grows more complex with each exchange, while the cube keeps its own rhythm.',
    arabicDescription:
      'تتبّع مساراً عبر الأوجه. يزداد العالم تعقيداً مع كل تبديل، ويحافظ المكعب على إيقاعه.',
    color: '#78e2b1',
    chapters: [
      {
        title: 'Set the orbit',
        arabicTitle: 'ارسم المدار',
        moves: ['F', 'R', 'U', "R'", "U'", "F'"],
      },
      {
        title: 'Pull the colors closer',
        arabicTitle: 'قرّب الألوان',
        moves: ['U', 'R', 'U', "R'", 'U', 'R', 'U', "R'"],
      },
    ],
  },
  {
    id: 'homeward',
    title: 'A Way Home',
    arabicTitle: 'طريق العودة',
    lead: 'Find a familiar pattern inside the noise.',
    arabicLead: 'اعثر على نمط مألوف وسط التشويش.',
    description:
      'Start from a shuffled state or build your own. These chapters nudge the cube toward a quieter arrangement, one face at a time.',
    arabicDescription:
      'ابدأ بحالة مبعثرة أو اصنع حالتك. تقرّب هذه الفصول المكعب من ترتيب أهدأ، وجهاً بعد وجه.',
    color: '#91baff',
    chapters: [
      { title: 'Follow the edge', arabicTitle: 'اتبع الحافة', moves: ['U', 'R', "U'", "R'"] },
      {
        title: 'Keep the signal',
        arabicTitle: 'حافظ على الإشارة',
        moves: ['F', "U'", 'F', 'U', 'R', "U'", "R'"],
      },
    ],
  },
]
