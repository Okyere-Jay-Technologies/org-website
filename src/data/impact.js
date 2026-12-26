/**
 * Impact page content.
 *
 * EVERYTHING HERE IS A PLACEHOLDER. Each section is marked "To be supplied" and every figure is an
 * example (placeholder: true), shown with a "Placeholder figure" badge. Turn all example figures off
 * with `showPlaceholderFigures` in src/data/site.js. Replace with verified figures before launch.
 */
export const impact = {
  intro:
    "We measure progress by what changes for the people and organizations we work with. This page will report our community work, the training we deliver and our sustainability commitments as each figure is verified.",
  sections: [
    {
      key: "community",
      title: "Community",
      icon: "heart",
      placeholder: true,
      text: "Programs and partnerships that bring technology skills, mentoring and access to the communities we work in.",
      stats: [
        { value: "12", label: "Community programs supported", placeholder: true },
        { value: "30+", label: "Mentoring sessions held", placeholder: true },
      ],
    },
    {
      key: "training",
      title: "Training delivered",
      icon: "book",
      placeholder: true,
      text: "Workshops, courses and bootcamps that help teams and individuals build practical technology skills.",
      stats: [
        { value: "500+", label: "People trained", placeholder: true },
        { value: "20", label: "Organizations upskilled", placeholder: true },
        { value: "8", label: "Training programs run", placeholder: true },
      ],
    },
    {
      key: "sustainability",
      title: "Sustainability",
      icon: "spark",
      placeholder: true,
      text: "Choosing efficient infrastructure, reducing waste in the systems we build and helping clients understand their digital footprint.",
      stats: [
        { value: "3", label: "Sustainability initiatives in progress", placeholder: true },
        { value: "60%", label: "Paperless internal workflows", placeholder: true },
      ],
    },
  ],
};
