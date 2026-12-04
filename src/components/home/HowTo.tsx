const STEPS = [
  { title: "推しを見つける", body: "一覧から気になるクラゲをタップ。写真とプロフィールが見られます。" },
  { title: "「応援する」を押す", body: "ログイン不要。1日3票まで、同じ子にも入れられます。" },
  { title: "開票を待つ", body: "結果発表は第10位から順にめくる演出で発表します。" },
] as const;

export function HowTo() {
  return (
    <section className="home-section" aria-labelledby="howto">
      <h2 id="howto" className="home-h2">
        投票のしかた
      </h2>
      <ol className="howto-list">
        {STEPS.map(({ title, body }, i) => (
          <li key={title} className="card howto">
            <div className="howto-num" aria-hidden="true">
              {i + 1}
            </div>
            <div className="howto-title">{title}</div>
            <p className="howto-body">{body}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
