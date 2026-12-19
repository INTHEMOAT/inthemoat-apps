# Supabase バックアップ（暗号化済み）

毎月2日に GitHub Actions が `scores` / `flashcard_users` /
`flashcard_progress` をCSV化し、パスフレーズで暗号化してここに置きます。
中身は暗号化されているので、公開リポジトリでも読めません。

## 復元（解読）方法

パスフレーズはリポジトリの Secrets「BACKUP_PASSPHRASE」に登録したもの。
忘れると復元できません。パスワード管理アプリ等に控えてください。

```sh
openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 \
  -in supabase-YYYY-MM-DD.tar.gz.enc \
  -out supabase-backup.tar.gz
# パスフレーズを聞かれるので入力
tar -xzf supabase-backup.tar.gz
# sb-backup/ の中に scores.csv など3ファイル
```

## 仕組み

- ワークフロー: `.github/workflows/supabase-maintenance.yml`
- 毎週月曜朝に軽い読み取り（無料枠の一時停止回避）
- 毎月2日朝にバックアップ＋コミット
- 手動実行: GitHub の Actions タブ → Supabase maintenance → Run workflow
