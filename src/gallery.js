/**
 * Clinic gallery. Only real photos go here — no stock rooms and no generated
 * images, because a gallery of places the clinic does not have would mislead
 * patients.
 *
 * To add a photo: put the file in `public/media/gallery/` and add one object
 * below with its path, a category for the chip, a short title, alt text and a
 * one-line caption. Keep each file unique.
 */
export const GALLERY = [
  {
    src: "/media/gallery/clinic-6.jpeg",
    alt: "Clinic entrance with a glass door, bench seating and a hearing aid poster",
    category: "Reception",
    title: "Reception & Entrance",
    caption: "The glass entrance, bench seating and the way through to the consulting rooms.",
  },
  {
    src: "/media/gallery/clinic-5.jpeg",
    alt: "Waiting corner with hearing aid posters and a small wall shrine",
    category: "Waiting area",
    title: "Patient Waiting Area",
    caption: "A quiet corner with hearing aid information and seating before an appointment.",
  },
  {
    src: "/media/gallery/clinic-1.jpeg",
    alt: "Consultation room doors with hearing awareness posters on the wall",
    category: "Consultation",
    title: "Consultation & Test Rooms",
    caption: "The doors through to the assessment and fitting rooms, with patient information on the wall.",
  },
  {
    src: "/media/gallery/clinic-3.jpeg",
    alt: "Hearing assessment desk with a laptop, audiometer headphones and blue chairs",
    category: "Assessment",
    title: "Hearing Assessment Room",
    caption: "Where pure-tone audiometry, speech testing and hearing aid programming take place.",
  },
  {
    src: "/media/gallery/clinic-4.jpeg",
    alt: "Speech therapy room with a rug, toys, a low cabinet and child-sized blue chairs",
    category: "Therapy",
    title: "Speech & Language Therapy Room",
    caption: "A child-friendly room set up for speech, language and communication sessions.",
  },
  {
    src: "/media/brand/founder-abhishek.webp",
    alt: "Abhishek Kumar Mishra, audiologist and speech language pathologist at Hear Connect",
    category: "Our team",
    title: "Abhishek Kumar Mishra, Audiologist",
    caption: "Audiologist & Speech Language Pathologist, and founder of Hear Connect.",
    position: "center 24%",
    width: 960,
    height: 1280,
  },
];
