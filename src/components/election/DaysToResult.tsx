/** 開票までの日数。トップと開票結果で、同じ文言にする。`days` は終了日の翌日までの日数(最終日なら 1)。 */
export function DaysToResult({ days }: { days: number }) {
  if (days <= 1) return <>きょうが投票の最終日</>;
  return (
    <>
      開票まで あと <strong className="home-note-num">{days}</strong> 日
    </>
  );
}
