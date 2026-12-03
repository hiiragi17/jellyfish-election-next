import { Bubbles } from "./Bubbles";
import { DriftingJellyfish } from "./DriftingJellyfish";

/** 全ページの背景に漂う、泡と小さなクラゲ。 */
export function Ambient() {
  return (
    <>
      <Bubbles />
      <DriftingJellyfish />
    </>
  );
}
