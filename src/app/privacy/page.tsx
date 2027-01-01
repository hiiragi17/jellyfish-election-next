import type { Metadata } from "next";
import Link from "next/link";
import { IP_HOURLY_CAP, VOTER_DAILY_CAP, VOTER_INTERVAL_SEC } from "@/lib/comments/limits";
import { THEME_STORAGE_KEY } from "@/lib/theme/resolve";
import { TANK_STORAGE_KEY } from "@/lib/tank/storage";
import { IP_BURST_CAP, IP_DAILY_CAP } from "@/lib/vote/cast";
import { VOTER_COOKIE } from "@/lib/vote/handler";
import { turnstileSiteKey } from "@/lib/vote/turnstile";

export const metadata: Metadata = {
  title: "プライバシーポリシー",
  description: "クラゲ総選挙が投票やコメントのときに扱う情報(Cookie・IP アドレスのハッシュ・コメント)の説明です。",
};

const CREDITS_URL = "https://github.com/hiiragi17/jellyfish-election-next/blob/main/docs/credits.md";

/** プライバシーポリシー(静的)。説明は実装(`src/lib/vote/`)に合わせる。 */
export default function PrivacyPage() {
  return (
    <main className="vote-page legal-page">
      <h1 className="vote-title">
        プライバシー<wbr />
        ポリシー
      </h1>
      <p className="vote-lead">
        クラゲ総選挙は、名前やメールアドレスを集めません。投票の重複やコメントの連投を防ぐために、次の情報だけを扱います。
      </p>

      <section className="legal-section">
        <h2>Cookie</h2>
        <p>
          投票の受付中に投票ページ(一覧・各クラゲのページ)を開くと、ランダムな ID を入れた Cookie(<code>{VOTER_COOKIE}</code>)を保存します。
          1日の票数や、コメントの連投を数えるためのもので、有効期限は1年です。広告やアクセス解析の Cookie は使っていません。
        </p>
      </section>

      <section className="legal-section">
        <h2>IP アドレス</h2>
        <p>
          同じ回線からの大量の投票を止めるために、投票のときの IP アドレスを使います(1分に{IP_BURST_CAP}票、1日に
          {IP_DAILY_CAP}票まで)。学校などで1つの回線を大勢で使う場合を考えて、上限は1人分より多くしています。
          コメントも同じように、1つの回線から1時間に{IP_HOURLY_CAP}件までにしています。
          不正な投票が見つかった回線は、投票できないようにすることがあります。そのために、その IP アドレスのハッシュを、解除するまで保存します。
        </p>
      </section>

      {turnstileSiteKey() ? (
        <section className="legal-section">
          <h2>ボット対策</h2>
          <p>
            自動の投票を防ぐために、投票のページでは Cloudflare の Turnstile を使います。お使いのブラウザが Cloudflare
            に直接つながり、IP アドレスやブラウザの情報などが Cloudflare に送られます。くわしくは
            <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noreferrer">
              Cloudflare のプライバシーポリシー
            </a>
            をご覧ください。
          </p>
        </section>
      ) : null}

      <section className="legal-section">
        <h2>コメント</h2>
        <ul>
          <li>
            コメントを書くと、ニックネーム(書いた場合)・本文・書いた日時・どのクラゲへのコメントかを保存し、クラゲのページで誰でも見られるようにします。
            名前や連絡先など、個人が分かることは書かないでください。
          </li>
          <li>
            連投を防ぐために、Cookie の ID と IP アドレスのハッシュもいっしょに保存します(同じ人は{VOTER_INTERVAL_SEC}秒に1件・1日に
            {VOTER_DAILY_CAP}件まで)。ハッシュは公開しません。
          </li>
          <li>不適切なコメントは、運営者が予告なく消すことがあります。</li>
          <li>
            荒らしをくり返す人や回線は、書きこめないようにすることがあります。そのために、その人の Cookie の ID か IP アドレスのハッシュと、きっかけになったコメントの本文の先頭40文字(運営者が見分けるための控え)を、ブロックを解除するまで保存します。コメント自体は消しますが、この控えは解除するまで残ります。控えは公開しません(生の IP アドレスは保存しません)。
          </li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>保存のしかた</h2>
        <ul>
          <li>
            Cookie の ID も IP アドレスも、そのままでは保存しません。秘密の鍵を使ったハッシュ(元に戻せない文字列)に変えてから保存します。
          </li>
          <li>
            投票で保存するのは、そのハッシュと、どのクラゲに投票したか、投票した日時だけです。日時は、1日の票数と、1分あたりの連投の上限を数えるのに使います。
          </li>
          <li>投票の記録は、過去の回の結果を残すために、サイトを続けているあいだ保存します。</li>
          <li>法律で求められた場合をのぞき、第三者には渡しません。</li>
        </ul>
      </section>

      <section className="legal-section">
        <h2>アクセス解析</h2>
        <p>
          サイトの改善のために、ホスティング先の Vercel が提供する Vercel Web Analytics を使い、どのページが何回見られたか・どの国や端末から見られたかを集計しています。
          Cookie は使いません。管理用のページは数えず、ページの URL に付いた値(<code>?</code> 以降)は送りません。集計の結果はまとめた数字だけを見ていて、閲覧した人を特定することはしません。
          くわしくは{" "}
          <a href="https://vercel.com/docs/analytics" target="_blank" rel="noopener noreferrer">
            Vercel Web Analytics の説明(英語)
          </a>
          をご覧ください。
        </p>
      </section>

      <section className="legal-section">
        <h2>昼・夕方・夜の表示</h2>
        <p>
          公開ページの昼・夕方・夜の見た目は、お使いの端末の時刻で決めています。そのためにブラウザへ保存するものや、サーバーへ送るものはありません。
        </p>
        <p>
          管理画面で運営者が手で選んだ見た目だけは、そのブラウザの localStorage(<code>{THEME_STORAGE_KEY}</code>)に保存します。管理画面の中でだけ使い、サーバーへは送りません。
        </p>
      </section>

      <section className="legal-section">
        <h2>水槽づくりの保存</h2>
        <p>
          「水槽をつくる」で選んだクラゲと水槽の設定(名前を含む)は、そのブラウザの localStorage(<code>{TANK_STORAGE_KEY}</code>)にだけ保存します。シェアしないかぎり、サーバーへは送らず、運営者にも見えません(シェアしたときのことは、次の段落のとおりです)。ブラウザの設定で消すか、「ぜんぶ外す」を押すと消えます。
        </p>
        <p>
          「水槽をシェア」を押すと、その水槽の中身(選んだクラゲ・水槽の設定・つけた名前)が、共有リンクの中に入ります。リンクを知っている人は、同じ水槽を見られます。リンクは X やコピーした先に残るので、名前に個人情報を書かないでください。リンクを開くと、その中身はサーバーに届きますが、水槽の表示に使うだけで、運営者は保存しません(アクセス記録には残ることがあります)。
        </p>
      </section>

      <section className="legal-section">
        <h2>サイトを動かしているサービス</h2>
        <p>
          サイトは Vercel、データベースは Neon で動かしています。これらのサービスが、運営のためにアクセスの記録をとることがあります。
        </p>
      </section>

      <section className="legal-section">
        <h2>Cookie を消したいとき</h2>
        <p>
          ブラウザの設定から、いつでも消せます。消しても、保存ずみの投票の記録(ハッシュ)は結果の集計に残ります。
        </p>
      </section>

      <section className="legal-section">
        <h2>写真・素材の出典</h2>
        <p>
          写真や素材の出典・作者・ライセンスは、
          <a href={CREDITS_URL} target="_blank" rel="noopener noreferrer">
            クレジット一覧(GitHub)
            <span className="sr-only">(新しいタブで開きます)</span>
          </a>
          にまとめています。クラゲの説明で参考にしたサイトは<Link href="/references">参考サイト</Link>にあります。
        </p>
      </section>

      <section className="legal-section">
        <h2>このポリシーの変更</h2>
        <p>扱う情報が変わったときは、このページを書き直して知らせます。</p>
      </section>

      <p className="legal-date">2026年12月8日 制定 / 2026年12月12日 改定(コメントについて追加) / 2026年12月13日 改定(アクセス解析・コメントのブロックについて追加) / 2026年12月15日 改定(水槽づくりの保存について追加) / 2026年12月17日 改定(水槽の共有リンクについて追加)</p>
    </main>
  );
}
