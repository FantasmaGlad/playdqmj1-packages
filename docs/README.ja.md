<p align="center">
  <img src="cover.png" width="240" alt="ドラゴンクエストモンスターズ ジョーカーのパッケージ画像">
</p>

<h1 align="center">playdqmj1-packages</h1>

<p align="center">
  <a href="../README.md">English</a> · <a href="README.fr.md">Français</a> · <b>日本語</b>
</p>

<p align="center">
  PlayDQMJ1 クライアントの署名付き APT・DNF・Zypper・pacman リポジトリです。
</p>

<p align="center">
  対応済み：お持ちの ROM の読み込み、モデル表示、音楽再生、設定。<br>
  未対応：バトル、探索、セーブ。<br>
  予定：バトル、一人用のゲーム、オンライン対戦、リプレイ。
</p>

<p align="center">
  <a href="https://packages.dqmj1.wiki/ja/"><b>packages.dqmj1.wiki</b></a> ·
  <a href="https://play.dqmj1.wiki/ja/"><b>ビューアを開く</b></a> ·
  <a href="https://security.dqmj1.wiki/ja/">セキュリティ</a>
</p>

<p align="center">
  <a href="https://codeberg.org/FantasmaGlad/playdqmj1-packages"><picture><source media="(prefers-color-scheme: dark)" srcset="icons/codeberg-white.svg"><img src="icons/codeberg.svg" width="16" height="16" valign="middle" alt="Codeberg"></picture></a>&nbsp;バックアップ：<a href="https://codeberg.org/FantasmaGlad/playdqmj1-packages">codeberg.org/FantasmaGlad/playdqmj1-packages</a>
</p>

<p align="center">
  <a href="https://github.com/FantasmaGlad/playdqmj1-packages/actions/workflows/ci.yml"><img src="https://github.com/FantasmaGlad/playdqmj1-packages/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI"></a>
  <a href="../LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue" alt="ライセンス：MIT"></a>
</p>

## インストール

| パッケージマネージャー | アーキテクチャ |
| :--- | :--- |
| <img src="icons/debian.svg" width="20" height="20" valign="middle" alt="Debian">&nbsp;**[APT](https://packages.dqmj1.wiki/ja/#apt)** (Debian 12+, Ubuntu 24.04+) | x86_64、ARM64 |
| <img src="icons/fedora.svg" width="20" height="20" valign="middle" alt="Fedora">&nbsp;**[DNF](https://packages.dqmj1.wiki/ja/#dnf)** (Fedora 45+, RHEL 10, AlmaLinux 10) | x86_64、ARM64 |
| <img src="icons/opensuse.svg" width="20" height="20" valign="middle" alt="openSUSE">&nbsp;**[Zypper](https://packages.dqmj1.wiki/ja/#zypper)** (openSUSE Leap 16, Tumbleweed) | x86_64、ARM64 |
| <img src="icons/arch.svg" width="20" height="20" valign="middle" alt="Arch Linux">&nbsp;**[pacman](https://packages.dqmj1.wiki/ja/#pacman)** (Arch Linux) | x86_64 |
| <img src="icons/gentoo.svg" width="20" height="20" valign="middle" alt="Gentoo">&nbsp;**[Portage](https://packages.dqmj1.wiki/ja/#portage)** (Gentoo) | x86_64、ARM64 |
| <img src="icons/homebrew.svg" width="20" height="20" valign="middle" alt="Homebrew">&nbsp;**[Homebrew](https://packages.dqmj1.wiki/ja/#homebrew)** (macOS 14.2+) | x86_64、ARM64 |
| <img src="icons/windows.svg" width="20" height="20" valign="middle" alt="Windows">&nbsp;**[Scoop](https://packages.dqmj1.wiki/ja/#scoop)** (Windows 10+) | x86_64、ARM64 |

インストール、更新、前のバージョンへの戻し方、削除のコマンドと、署名鍵のフィンガープリントは [packages.dqmj1.wiki](https://packages.dqmj1.wiki/ja/) にあります。

## 開発に参加する

はじめに[貢献ガイド](CONTRIBUTING.md)と[行動規範](CODE_OF_CONDUCT.md)（英語）をお読みください。

## 関連リポジトリ

| リポジトリ | 内容 |
| :--- | :--- |
| [playdqmj1-client](https://github.com/FantasmaGlad/playdqmj1-client) | パソコンとブラウザ用のクライアント |
| [playdqmj1-web](https://github.com/FantasmaGlad/playdqmj1-web) | [play.dqmj1.wiki](https://play.dqmj1.wiki/ja/) |
| [playdqmj1-server](https://github.com/FantasmaGlad/playdqmj1-server) | 対戦サーバーと公開 API |
| [playdqmj1-core](https://github.com/FantasmaGlad/playdqmj1-core) | データ形式、バトル、通信プロトコル |
| [playdqmj1-reverse](https://github.com/FantasmaGlad/playdqmj1-reverse) | ROM 用ツールと検証 |
| [playdqmj1-decomp](https://github.com/FantasmaGlad/playdqmj1-decomp) | [reverse.dqmj1.wiki](https://reverse.dqmj1.wiki/ja/) |
| [playdqmj1-music](https://github.com/FantasmaGlad/playdqmj1-music) | [music.dqmj1.wiki](https://music.dqmj1.wiki/ja/) |
| [playdqmj1-security](https://github.com/FantasmaGlad/playdqmj1-security) | 脆弱性の報告とリリース鍵 |
| [playdqmj1-wiki](https://github.com/FantasmaGlad/playdqmj1-wiki) | [dqmj1.wiki](https://dqmj1.wiki/ja/) |

## ライセンス

MIT：[LICENSE](../LICENSE)。パッケージ画像、ゲームのアイコン、ゲーム『ドラゴンクエストモンスターズ ジョーカー』は、このライセンスの対象外です。これらの権利と音楽の権利は、すべて ARMOR PROJECT、BIRD STUDIO、SQUARE ENIX、SUGIYAMA KOBO に帰属します。PlayDQMJ1 はファンによる非公式のプロジェクトであり、SQUARE ENIX とは関係ありません。各ロゴの権利は、それぞれの所有者に帰属します。
