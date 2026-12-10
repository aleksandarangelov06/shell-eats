import { foodIcon, foodIconUrl } from '../data/foodIcon.js'

export default function FoodIcon({ name, size = 40 }) {
  return (
    <span className="food-icon" style={{ width: size, height: size }} aria-hidden="true">
      <img src={foodIconUrl(foodIcon(name))} alt="" width={size * 0.66} height={size * 0.66} loading="lazy" decoding="async" />
    </span>
  )
}
