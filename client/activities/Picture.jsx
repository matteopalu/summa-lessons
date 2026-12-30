// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
/** An image with points on it, each { x, y } as a fraction of the image, so it fits any screen. */
export default function Picture({ image, alt, points = [], ...rest }) {
  return (
    <div className="picture" {...rest}>
      <img src={image} alt={alt} draggable={false} />
      {points.map((p, i) => (
        <span key={i} aria-hidden="true" className="point" style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }} />
      ))}
    </div>
  )
}
