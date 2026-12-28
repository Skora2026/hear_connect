import GalleryCarousel from "../components/GalleryCarousel.jsx";
import usePageMeta from "../usePageMeta.js";

export default function Gallery() {
  usePageMeta("Gallery", "Hear Connect clinic gallery featuring real clinic photos");

  return (
    <>
      <h1 className="sr-only">Clinic gallery</h1>
      <GalleryCarousel standalone />
    </>
  );
}