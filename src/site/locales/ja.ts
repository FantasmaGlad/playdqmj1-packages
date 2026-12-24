import type { Locale } from "./text.ts";

export const JA: Locale = {
  lang: "ja",
  territory: "ja_JP",
  name: "日本語",
  missing: "このページは存在しません。",
  share: { title: "PlayDQMJ1 パッケージ", lines: ["Linux、macOS、Windows", "アップデートはシステムにおまかせ"] },
  title: "PlayDQMJ1 パッケージ",
  head: "PlayDQMJ1 パッケージ（Linux、macOS、Windows）",
  description:
    "APT、DNF、Zypper、pacman、Portage、Homebrew、Scoop で PlayDQMJ1 のビューアをインストールし、更新できます。バトルはまだ遊べません。",
  lead: "PlayDQMJ1 を一度インストールすれば、その後の更新はお使いのシステムがほかのソフトとまとめて行います。",
  progress: [
    "対応済み：お持ちの ROM の読み込み、モデル表示、音楽再生、設定。",
    "未対応：バトル、探索、セーブ。",
    "予定：バトル、一人用のゲーム、オンライン対戦、リプレイ。",
  ],
  version: { current: "バージョン", notes: "変更点" },
  key: {
    file: "署名鍵：",
    fingerprint: "フィンガープリント",
    expires: "有効期限",
    compare: "DNF と Zypper は、最初のインストールの前にこのフィンガープリントを表示します。同じ場合にだけ鍵を受け入れてください。",
  },
  steps: { install: "インストール", update: "更新", rollback: "前のバージョンに戻す", remove: "削除" },
  notes: {
    homebrew:
      "このアプリには Apple の署名がないため、macOS はバージョンごとに最初の起動を拒否します。一度開いてメッセージを閉じ、「システム設定」の「プライバシーとセキュリティ」で「このまま開く」を選んでください。",
    portage: "最初のコマンドには app-eselect/eselect-repository が必要です。",
    scoop: "設定は、削除した後も %APPDATA%\\PlayDQMJ1 に残ります。",
  },
  returns: {
    scoop: "前のバージョンに戻した場合は、そのままでは更新されません。更新を受け取るには、削除してからもう一度インストールしてください。",
  },
  installers: { text: "パッケージマネージャーを使わない場合：", link: "各バージョンのインストーラーとアーカイブ" },
  copy: ["コピー", "コピーしました"],
  footer: {
    label: "サイトマップ",
    rights:
      "ファンによる非公式のプロジェクトであり、SQUARE ENIX とは関係ありません。『ドラゴンクエストモンスターズ ジョーカー』とその音楽の権利は、すべて ARMOR PROJECT、BIRD STUDIO、SQUARE ENIX、SUGIYAMA KOBO に帰属します。",
    game: {
      title: "ゲーム",
      play: "ビューアを開く",
      leaderboards: "ランキング",
      replays: "リプレイ",
      status: "サーバーの稼働状況",
    },
    project: {
      title: "プロジェクト",
      about: "プロジェクトについて",
      source: "ソースコード",
      copy: "Codeberg のバックアップ",
      decompilation: "逆コンパイル",
      music: "作曲ツール",
      packages: "パッケージ",
      contribute: "開発に参加する",
      report: "脆弱性を報告する",
    },
    languages: "言語",
  },
};
