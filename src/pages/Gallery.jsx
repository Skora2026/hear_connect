import GalleryCarousel from "../components/GalleryCarousel.jsx";
import usePageMeta from "../usePageMeta.js";

export default function Gallery() {
  usePageMeta("Gallery", "Hear Connect clinic gallery featuring real clinic photos");

  return (
    <GalleryCarousel />
  );
}