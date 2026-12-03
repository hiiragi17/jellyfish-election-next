# クラゲ総選挙 🪼

クラゲの選抜メンバー上位を、ファンの皆様の投票によって決定します！

Next.js (App Router) + Vercel のリニューアル版です。旧 Rails 版は別リポジトリ [`hiiragi17/jellyfish-election`](https://github.com/hiiragi17/jellyfish-election) に残しています。

## デザイン方針
- 昼 / 夕方 / 夜 を時刻で自動切り替え(6:00–15:59 昼、16:00–18:59 夕方、それ以外 夜)
- クラゲがふわふわ漂うアニメーション(`prefers-reduced-motion` では停止)
- デザインモックは [`design/mock/`](./design/mock) (Claude Design の `.dc.html`。`theme.css` / `theme.js` が昼夜テーマの元)

## 開発

```bash
npm install
npm run dev
```

## 画像
クラゲ写真は `public/jellyfish/` に置きます(フリー素材。利用条件・クレジットは各サイトで確認)。
DB にはファイル名だけ保存します。

## 作業の決めごと
技術スタック、ブランチ、コミット、PR、イシューのルールは [`CLAUDE.md`](./CLAUDE.md) に書いています。

## TODO
- [ ] 画面実装(トップ / 投票一覧 / 詳細 / 開票結果)
- [ ] 投票の保存(Neon Postgres)
- [ ] 管理画面
