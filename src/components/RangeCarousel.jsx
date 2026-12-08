import { Link } from "react-router-dom";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectCoverflow, Pagination } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-coverflow";
import "swiper/css/pagination";
import { sizedMedia } from "../api.js";
import { formatPrice } from "../format.js";
import { isOnRequest } from "../catalog.js";

/**
 * The range as the reference's coverflow carousel: 300 × 350 image cards on
 * their own axis, the centred one square to the viewer and its neighbours
 * turned 40° back into depth. Enough slides that the loop never shows a seam,
 * slow autoplay that pauses under the cursor, drag or dots to move.
 */
export default function RangeCarousel({ products }) {
  if (!products || products.length === 0) return null;

  return (
    <Swiper
      modules={[EffectCoverflow, Autoplay, Pagination]}
      effect="coverflow"
      grabCursor
      centeredSlides
      loop={products.length > 3}
      loopAdditionalSlides={3}
      observer
      observeParents
      slidesPerView="auto"
      spaceBetween={16}
      coverflowEffect={{ rotate: 40, stretch: 0, depth: 100, modifier: 1, slideShadows: false }}
      pagination={{ clickable: true }}
      autoplay={{ delay: 2200, disableOnInteraction: false, pauseOnMouseEnter: true }}
      className="range-carousel"
    >
      {products.map((product) => (
        <SwiperSlide key={product.id} className="range-carousel__slide">
          <Link className="range-card" to={`/products/${product.slug}`}>
            <img
              className="range-card__img"
              src={sizedMedia(product.image, 800)}
              alt={product.name}
              loading="lazy"
              width={300}
              height={350}
            />
            <span className="range-card__label">
              <span className="range-card__name">{product.name}</span>
              <span className="range-card__price">
                {isOnRequest(product) ? "Price on request" : formatPrice(product.price)}
              </span>
            </span>
          </Link>
        </SwiperSlide>
      ))}
    </Swiper>
  );
}
