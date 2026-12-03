/** 背景の海・空(星・月・太陽・夕焼け)。見た目だけなので読み上げない。色の切り替えは CSS 変数で行う。 */
export function ThemeBackdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <div className="sea sea-night" />
      <div className="sea sea-day" />
      <div className="sky">
        <div className="dusk" />
        <div className="stars" />
        <div className="moon" />
        <div className="sun" />
      </div>
    </div>
  );
}
