/** 今日のクラゲ。写真は #12 でフリー素材を選んで入れる(いまは枠だけ)。 */
export function PhotoGallery() {
  return (
    <section className="home-section" aria-labelledby="today-jf">
      <h2 id="today-jf" className="home-h2">
        今日のクラゲ
      </h2>
      <ul className="photo-grid">
        {[1, 2, 3].map((n) => (
          <li key={n} className="card photo-slot">
            写真を準備中です
          </li>
        ))}
      </ul>
    </section>
  );
}
