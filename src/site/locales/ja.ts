import type { Locale } from "./text.ts";

export const JA: Locale = {
  lang: "ja",
  territory: "ja_JP",
  name: "日本語",
  missing: "このページは存在しません。",
  share: { title: "PlayDQMJ1 パッケージ", lines: ["Linux、macOS、Windows", "アップデートはシステムにおまかせ"] },
  title: "PlayDQMJ1 パッケージ",
  description: "APT、DNF、Zypper、pacman、Portage、Homebrew で PlayDQMJ1 をインストールできます。その後の更新は、お使いのシステムがほかのソフトとまとめて行います。",
  lead: "PlayDQMJ1 を一度インストールすれば、その後の更新はお使いのシステムがほかのソフトとまとめて行います。",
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
  sites: "プロジェクトのサイト",
  source: "ソースコード",
  mirror: "Codeberg のミラー",
  report: "脆弱性を報告する",
  rights:
    "ファンによる非公式のプロジェクトであり、SQUARE ENIX とは関係ありません。『ドラゴンクエストモンスターズ ジョーカー』とその音楽の権利は、すべて ARMOR PROJECT、BIRD STUDIO、SQUARE ENIX、SUGIYAMA KOBO に帰属します。",
};
