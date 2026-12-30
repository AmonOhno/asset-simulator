# UI仕様書 - 会計＆資産シミュレーター

## 目次
- [1. 画面全体像](#1-画面全体像)
- [2. デスクトップ版](#2-デスクトップ版)
- [3. モバイル版](#3-モバイル版)
- [4. フォームバリデーション仕様](#4-フォームバリデーション仕様)
- [5. データフロー](#5-データフロー)
- [6. 期間セレクター仕様](#6-期間セレクター仕様)

---

## 1. 画面全体像

`client/src/main.tsx` がエントリーポイント。`client/src/utils/deviceDetect.ts` の `isMobileDevice()` で端末を判定し、`React.lazy` で該当 UI を読み込む。

```
client/src/main.tsx
├─ isMobileDevice() === false → lazy(() => import('./DesktopApp'))  → @web/App (desktop/src/App.tsx)
└─ isMobileDevice() === true  → lazy(() => import('@mobile/App'))   → mobile/app/src/App.tsx
```

`isMobileDevice()` の判定ロジック（`client/src/utils/deviceDetect.ts`）:
- UA に `Mobi|Android|iPhone|iPod` を含み、かつ `iPad` を含まない → モバイル扱い
- iPad は常にデスクトップ UI 扱い（タブレット）
- Safari の「デスクトップ用サイトを表示」で UA が書き換わるケースのフォールバックとして、`navigator.maxTouchPoints > 1 && window.screen.width <= 430` （iPhone 14 Pro Max 相当以下の幅）もモバイル判定に含める

`client/src/DesktopApp.tsx` は Bootstrap CSS を読み込んだ上で `@web/App` を re-export するラッパー。

---

## 2. デスクトップ版

エントリー: `desktop/src/App.tsx`。Bootstrap ベースの UI。

### 2.1 タブ構成

| タブ ID | 表示名 | 内容 |
|--------|-------|------|
| `transactions` | 取引入力 | `JournalEntryForm` + `MainCalendar` |
| `import` | CSV一括取り込み | `JournalImport` |
| `export` | CSV出力 | `JournalExport` |
| `JournalDashboard` | ダッシュボード | `JournalDashboard`（BS/PL） |
| `recurring` | 定期取引 | `RecurringTransactionCard`（一覧・「期限到来分を実行」・FAB で追加ダイアログ。行タップで編集ダイアログ、行の「⋮」で編集／今すぐ実行／削除） |
| `masters` | 勘定科目管理 | `JournalAccountManager` |
| `events` | イベント入力 | `EventScheduleForm` + `EventScheduleManager` |

`transactions` / `import` / `export` / `recurring` は同じドロップダウングループ（`transactionGroupActive`）に属し、ナビゲーションの見た目上は1つのボタン＋ドロップダウンとして表示される。

### 2.2 コンポーネントツリー

```
App (desktop/src/App.tsx)
├─ [transactions] JournalEntryForm, MainCalendar
│    └─ MainCalendar → JournalEntriesModal（仕訳編集モーダル）
├─ [import] JournalImport
├─ [export] JournalExport
├─ [JournalDashboard] JournalDashboard
│    └─ DateRangePicker（common/DateRangePicker.tsx）
├─ [recurring] RecurringTransactionManager
│    └─ RecurringTransactionFormModal
├─ [masters] JournalAccountManager
└─ [events] EventScheduleForm, EventScheduleManager
     └─ EventScheduleManager → EventScheduleForm（編集モーダル内で再利用）
```

### 2.3 各コンポーネントの責務

| コンポーネント | ファイル | 責務 | 使用するストアアクション/クエリ |
|---------------|---------|------|------------------------|
| `App` | `src/App.tsx` | 認証状態監視・タブ切り替え・初回データ取得 | `fetchJournalAccounts`, `fetchRegularJournalEntries`, `fetchEvents` |
| `JournalEntryForm` | `components/journal/JournalEntryForm.tsx` | 仕訳の新規登録フォーム。カードヘッダークリックで折りたたみ。「よく使う入力」サジェスト（直近仕訳の頻出セット）をタップするとフォームに反映。交通費の行き（摘要が「出発地〜目的地」などの経路）を入力すると、登録後に再取得したサジェストの先頭に「帰り」バッジ付きで帰り（目的地〜出発地・同じ科目/金額）を表示 | `addJournalEntry`（アクション）, `fetchFrequentEntrySets`（`@asset-simulator/shared` の純粋クエリ、直接 import）（`journalAccounts` を購読） |
| `JournalImport` | `components/journal/JournalImport.tsx` | CSV 一括取り込み（テンプレートのダウンロード・ファイル選択・確認表での科目修正と登録対象の選択）。仕様は [4.1](#41-仕訳入力) を参照 | `importJournalEntries`, `fetchJournalAccounts`（アクション）, `prepareJournalImport`（純粋クエリ、直接 import） |
| `JournalExport` | `components/journal/JournalExport.tsx` | 取引データ（期間指定）・勘定科目リストの CSV 出力。仕様は [4.1](#41-仕訳入力) を参照 | `exportJournalEntries`, `exportJournalAccounts`（純粋クエリ、直接 import） |
| `MainCalendar` | `components/MainCalendar.tsx` | `react-calendar` による月間カレンダー。日別の仕訳・イベント表示、借方/貸方フィルタ、費用/収益サマリー | `fetchCalendarJournalEntries`（純粋クエリ、直接 import。月が変わるたびに再取得）, `updateJournalEntry`（アクション、編集モーダル保存時） |
| `JournalEntriesModal` | `components/journal/JournalEntriesModal.tsx` | `MainCalendar` から開く仕訳編集モーダル（フィールド編集のみ、保存は呼び出し元） | なし（props 経由の callback） |
| `JournalDashboard` | `components/journal/JournalDashboard.tsx` | BS/PL の表示。期間・基準日は `localStorage` に `userId` ごとに永続化 | `fetchBalanceSheet`, `fetchProfitLoss`（いずれも純粋クエリ、直接 import） |
| `DateRangePicker` | `components/common/DateRangePicker.tsx` | 週/月/年/カスタムのプリセット選択 UI。shared の `computePeriodRange`/`shiftPeriodRange` を呼ぶ | ストア未使用（shared/utils のみ） |
| `RecurringTransactionManager` | `components/journal/RecurringTransactionManager.tsx` | 定期取引の一覧・フィルタ・ソート・実行。マウント時+10分間隔で期限到来分を自動実行 | `fetchRegularJournalEntries`, `addRegularJournalEntry`, `updateRegularJournalEntry`, `deleteRegularJournalEntry`, `executeRegularJournalEntry`, `executeDueRegularJournalEntries` |
| `RecurringTransactionFormModal` | `components/journal/RecurringTransactionFormModal.tsx` | 定期取引の新規作成・編集用モーダル（頻度に応じて入力項目が切り替わる） | なし（`RecurringTransactionManager` から `formData`/`onChange`/`onSave` を受け取る） |
| `JournalAccountManager` | `components/journal/JournalAccountManager.tsx` | 勘定科目の追加・編集一覧。`isSystemAccount()`（`acc_`/`card_` プレフィックス）はカテゴリ編集を禁止 | `addJournalAccount`, `updateJournalAccount`, `fetchJournalAccounts` |
| `EventScheduleForm` | `components/event/EventScheduleForm.tsx` | イベントの新規登録・編集フォーム（`editingEvent` props があれば編集モード） | `addEvent`（新規時のみ。編集時は親の `onSave` 経由で `updateEvent`） |
| `EventScheduleManager` | `components/event/EventScheduleManager.tsx` | イベント一覧（すべて/今後/過去フィルタ）、編集・削除 | `updateEvent`, `deleteEvent`（`events` を購読） |

### 2.4 その他

- `desktop/src/hooks/useScrollToTop.tsx`: `JournalAccountManager` の編集開始時に `#journal-account-manager .card-body` を先頭へスクロールするための共通フック
- `desktop/src/App.test.tsx`: ヘッダー文言（「会計＆資産シミュレーター」）が表示されることのみを確認するスモークテスト

---

## 3. モバイル版

エントリー: `mobile/app/src/App.tsx`。インラインスタイル（`CSSProperties`）ベースの UI で、マテリアルデザイン（MUI 準拠）の画面構成。

**画面の骨組み**（全タブ共通）
- 上部: `TopAppBar`（MUI AppBar color="primary"）。タイトルは現在のタブ名、右端の「⋮」メニューに「CSV一括取り込み」「CSV出力」「ログアウト」
- 中央: 各タブの内容。折りたたみカードではなく、`Section`（MUI Card 相当）や `List` を直接並べる。最大幅 600px で中央寄せ。タブ切り替え時は先頭にスクロールを戻す
- 右下: `Fab`（MUI Fab extended）でその画面の主要な追加操作（取引タブ: 取引を追加〔選択中の日付〕／定期取引タブ: 定期取引を追加／勘定科目タブ: 勘定科目を追加）
- 下部: `BottomNavigation`
- 一覧は `List` 形式。行（本文部分）のタップで編集、末尾の「⋮」（`OverflowMenu`）に編集・削除などの操作をまとめる
- 入力画面は全画面ダイアログ（`Dialog` の既定。上部に × とタイトル）。入力欄は枠線上にラベルを出す MUI TextField（outlined）準拠
- 確認とお知らせは `FeedbackProvider` の `confirm`（MUI Dialog）と `notify`（MUI Snackbar）。`window.alert` / `window.confirm` は使わない。削除は確認ダイアログを経て行う

### 3.1 タブ構成

| タブ ID | 表示名 | 内容 |
|--------|-------|------|
| `transaction` | 取引 | `CalendarCard`（月カレンダー＋選択日の取引一覧）+ `GoalCard`（支出目標）。FAB / 日付ダブルタップ / 行タップで取引入力・編集ダイアログ（`TransactionEntryCard`） |
| `pl-bs` | PL/BS | `Section`「期間」（`PeriodSelector`、PL 期間・BS 基準日を一括同期）+ `PanelButton` × 2（純利益/純資産）→ 展開で `ProfitLossStatementCard` / `BalanceSheetCard`（いずれも科目ごとの `List`） |
| `recurring` | 定期取引 | `RecurringTransactionCard` |
| `accounts` | 勘定科目 | `AccountMasterCard`（区分ごとの一覧。行の目のアイコンで「取引入力の選択肢に表示／非表示」を切り替え（非表示は斜線入りの目・名前を薄く表示）。「⋮」で削除。FAB で追加ダイアログ） |

タブバーは MUI の BottomNavigation 準拠の `BottomNavigation`（`mobile/components/BottomNavigation.tsx`）。高さ 56px・Paper 背景・elevation 3、各タブは Material Icons（CalendarMonth / Assessment / Autorenew / ListAlt）＋ラベル。非選択は `text.secondary`、選択中は `primary.main` でラベルを 12px → 14px に拡大。iOS のホームインジケーター分は `safe-area-inset-bottom` で余白を取る。ヘッダーは AppBar（color="inherit"・elevation 1）相当。

#### 配色（テーマトークン）

配色は MUI のデフォルトテーマ（light）に準拠し、`mobile/components/theme.css` に MUI の CSS 変数名（`--mui-*`）で定義する。アプリ（`mobile/app/src/App.css` で読み込み。本番の `client/` は `mobile/app/src/main.tsx` を通らず `App` を直接読み込むため、グローバルなスタイルは `main.tsx` 側ではなく `App` が読み込む `App.css` に置く）・`ErrorBoundary`（`App` の読み込み前に表示されうるため自身で読み込み）と Storybook（`.storybook/preview.ts` で読み込み）で共通。インラインスタイルでは色コードを直書きせず `var(--mui-palette-text-secondary)` のように参照し、半透明色は `rgba(var(--mui-palette-primary-mainChannel) / 0.08)` の形で使う。

| 用途 | トークン | 値 |
|------|---------|----|
| 主色（ボタン・選択中・リンク） | `primary.main` / `primary.dark` | `#1976d2` / `#1565c0` |
| エラー・マイナス金額・目標超過 | `error.main` | `#d32f2f` |
| プラス金額・達成 | `success.main` | `#2e7d32` |
| 本文 / 補足 / 無効・プレースホルダー | `text.primary` / `text.secondary` / `text.disabled` | `rgba(0,0,0,.87)` / `.6` / `.38` |
| 画面背景 / カード | `background.default` / `background.paper` | `#f5f5f5`（MUI 既定の `#fff` ではなく grey[100]）/ `#fff` |
| 区切り線 / 入力枠 | `divider` / OutlinedInput 枠 | `rgba(0,0,0,.12)` / `rgba(0,0,0,.23)` |
| 影 | `shadows[1]`（カード・一覧）/ `shadows[3]`（タブバー）/ `shadows[4]`（アプリバー）/ `shadows[6]`（FAB）/ `shadows[8]`（メニュー）/ `shadows[24]`（ダイアログ） | MUI elevation |

`CommonButton` は MUI Button 準拠（primary = contained、secondary = outlined。角丸 4px・fontWeight 500）。`sizeVariant` の幅は `Full` 以外は最小幅として扱い、ラベルは折り返さない。

**操作できる要素の見分けやすさ**: 入力欄・区切り線（グレー）とボタンを区別するため、MUI 既定（outlined の枠線は主色 50% 透過）から次の点を強めている。
- outlined のボタン（`CommonButton` secondary・カレンダーの前月/次月・期間セレクターの ←/→・金額の ± など）は主色の不透明な枠線＋主色の文字
- カレンダーの日付は MUI PickersDay 準拠の円（今日は輪郭線、選択日は主色で塗りつぶし、取引のある日は点）
- 開閉できるカード（`Card` ヘッダーの ▼、`PanelButton` の「内訳を表示 ▼ / 内訳を閉じる ▲」）は主色で開閉の手がかりを出す
- `App.css` で全ボタン共通に押下時の暗転（`:active`）とキーボードフォーカスの枠（`:focus-visible`）を当てる

未ログイン時は `LoginScreen`（Supabase Auth UI、Google/GitHub プロバイダ）を表示。

### 3.2 各カードの責務

| コンポーネント | ファイル | 責務 | 使用するストアアクション/クエリ |
|---------------|---------|------|------------------------|
| `App` | `mobile/app/src/App.tsx` | 認証監視・タブ切り替え（`CalendarCard` は常時マウントし `display` で表示のみ切り替えることで、タブ移動後もフィルタ・表示月・選択日を保持）・PL/BS 期間の一括管理・支出目標用の月次期間（`goalMonthRange`）の導出（月単位プリセット選択中は表示中の期間、それ以外は期間設定に基づく現在の月次期間）・取引入力/編集ダイアログの開閉 | `fetchJournalAccounts`, `fetchRegularJournalEntries`, `fetchEvents`（アクション）, `fetchProfitLoss`, `fetchBalanceSheet`（純粋クエリ、直接 import） |
| `LoginScreen` | `LoginScreen.tsx` | 未ログイン時のログイン画面（Supabase Auth UI） | なし（`useAuthStore` の `client` のみ） |
| `CalendarCard` | `CalendarCard.tsx` | 月表示のカレンダー。日付タップで選択、ダブルタップで取引入力ダイアログを開く。選択日の取引一覧・編集/削除。勘定科目セレクト（初期値「すべて」）で取引を絞り込み（借方・貸方のどちらかが一致、日付セルのドット表示にも反映） | `fetchCalendarJournalEntries`（純粋クエリ、直接 import）, `deleteJournalEntry`（アクション）（`journalAccounts` を購読） |
| `TransactionEntryCard` | `TransactionEntryCard.tsx` | 取引の新規登録／編集（`entry` props の有無でモード切替）。新規登録モードでは「よく使う入力」サジェスト（直近仕訳の頻出セット）を登録ボタンの下に表示し、タップで摘要・借方・貸方・金額をフォームに反映。登録のたびに再取得し、交通費の行き（摘要が「出発地〜目的地」などの経路）を登録すると先頭に「帰り」バッジ付きで帰り（目的地〜出発地・同じ科目/金額）を表示 | `addJournalEntry`, `updateJournalEntry`, `fetchJournalAccounts`（アクション、残高反映のため再取得）, `fetchFrequentEntrySets`（純粋クエリ、直接 import、新規モードのみ） |
| `JournalImportCard` | `JournalImportCard.tsx` | CSV 一括取り込み。アプリバーの「⋮」から全画面ダイアログで開く。仕様は [4.1](#41-仕訳入力) を参照 | `importJournalEntries`, `fetchJournalAccounts`（アクション）, `prepareJournalImport`（純粋クエリ、直接 import） |
| `JournalExportCard` | `JournalExportCard.tsx` | 取引データ（期間指定）・勘定科目リストの CSV 出力。アプリバーの「⋮」から全画面ダイアログで開く。仕様は [4.1](#41-仕訳入力) を参照 | `exportJournalEntries`, `exportJournalAccounts`（純粋クエリ、直接 import） |
| `ProfitLossStatementCard` | `ProfitLossStatementCard.tsx` | 収益・費用の科目別一覧と合計・当期純利益（`List`）。期間は画面上部の `PeriodSelector` に従う | なし（`rows` を props で受け取る） |
| `BalanceSheetCard` | `BalanceSheetCard.tsx` | 資産・負債・純資産の明細サマリーリスト（基準日プリセット: 今日/今月末/先月末） | なし（`rows` は props） |
| `RecurringTransactionCard` | `RecurringTransactionCard.tsx` | 定期取引の一覧（2 行目は「毎月 N 日 ・ 借方 → 貸方」を 1 行で省略表示）・追加／編集（同じダイアログ、行タップまたは「⋮」→編集）・実行・削除・期限到来分一括実行 | `addRegularJournalEntry`, `updateRegularJournalEntry`, `deleteRegularJournalEntry`, `executeRegularJournalEntry`, `executeDueRegularJournalEntries` |
| `AccountMasterCard` | `AccountMasterCard.tsx` | 勘定科目の追加・一覧・入力時表示の切り替え・**削除**（desktop の勘定科目管理は編集のみで削除なし） | `addJournalAccount`, `updateJournalAccount`, `deleteJournalAccount` |
| `GoalCard` | `GoalCard.tsx` | **複数の費用科目の合計**に対する期間（日次/月次）ごとの支出目標の設定（ダイアログ: 目標名（任意）・費用科目の複数選択（`MultiSelectInput`）・期間・金額）・一覧・進捗表示（1 行目に目標名、2 行目に進捗バー、3 行目に「期間区分 実績 / 目標」と残額/超過額。対象科目一覧・対象期間は編集ダイアログで確認する。超過時のみ error 色）・編集・削除（確認ダイアログあり）。同一の対象科目セット・期間の目標が既にある場合は新規追加せず既存を更新する（`isSameAccountSet` で判定）。実績は対象科目の合計（`computeGoalProgress`）、表示名は `name` 未入力時に対象科目名から生成（`formatGoalLabel`）。月次の対象期間は props の `monthRange`（ダッシュボードの月次指定期間と同期、`App` が導出）、日次は当日。`refreshSignal` の変化で実績を再取得。`transaction` タブに表示。保存・削除に失敗した場合は `describeSupabaseError` でエラーコードを原因説明に変換して表示する（通信断のときのみ通信環境の確認を促す） | `fetchGoals`, `addGoal`, `updateGoal`, `deleteGoal`（アクション）, `fetchProfitLoss`（純粋クエリ、直接 import、実績取得） |

モバイル版には勘定科目の「編集」機能はない（追加・削除のみ）。desktop 版には「削除」機能がない（追加・編集のみ）。

### 3.3 コンポーネントライブラリ（mobile/components、Storybook 対象）

`mobile/.storybook/` に各コンポーネントの `.stories.tsx` があり、Storybook でカタログ表示・確認できる。

| コンポーネント | ファイル | props 概要 |
|---------------|---------|-----------|
| `Card` / `CardBodyHead` / `CardBodyMain` | `Card.tsx` | `isExpanded`, `onToggle`, `title`, `subInfo?`, `maxHeight?`。折りたたみ可能なカードコンテナ |（現在のアプリ画面では未使用）
| `CommonButton` | `CommonButton.tsx` | `label`, `sizeVariant?`(S/M/L/LL/Full), `colorVariant?`(primary/secondary/text/danger), `fontSize?`(S/M/L), `icon?`, `onClick?`, `disabled?` |
| `DataGrid<T>` | `DataGrid.tsx` | `data: T[]`, `columns: {label,key,width?,align?}[]`, `colorVariant?`(blue/red/gray)。ジェネリックなテーブル表示 |
| `DateInput` | `DateInput.tsx` | `label?`, `value`, `onChange`, `onBlur?`, `readOnly?`, `sizeVariant?`(S/M/L/Full), `fontSize?`。`min="2000-01-01"` `max="2100-12-31"` 固定 |
| `Dialog` | `Dialog.tsx` | `isOpen`, `onClose`, `title?`, `children?`, `fullScreen?`（既定 true: 全画面＋上部 × バー。false: 中央の小ダイアログ）。`createPortal` で `document.body` に描画、Esc キーで閉じる |
| `ErrorBoundary` | `ErrorBoundary.tsx` | `children`, `fallback?`。レンダリング中の例外を捕捉するクラスコンポーネント。`fallback` 未指定時は「再読み込み」と「保存データを削除して再読み込み」（`localStorage.clear()`）のボタン付きエラー画面を表示する。`client/src/main.tsx` と `mobile/app/src/main.tsx` の両エントリーでアプリ全体を包む |
| `MultiSelectInput` | `MultiSelectInput.tsx` | `options: {label,value}[]`, `values: string[]`, `onChange`, `sizeVariant?`(S/M/L/Full。リストの最大高さ), `fontSize?`, `emptyMessage?`。チェックボックスによる複数選択（`select multiple` はモバイルで操作しにくいためリスト形式）。`onChange` は `options` の並び順で返す |
| `NumericInput` | `NumericInput.tsx` | `label?`, `value`, `unit?`, `min?`, `max?`, `error?`, `placeholder?`, `allowNegative?`（±ボタン表示）, `onBlur?`, `sizeVariant?`, `fontSize?`。ローカル文字列 state を持ち `onBlur` でのみ確定 |
| `PanelButton` | `PanelButton.tsx` | `title`, `value`, `onClick`, `subText?`。金額サマリーの大きなボタン（純利益/純資産パネルなどで使用） |
| `PeriodSelector` | `PeriodSelector.tsx` | `range: PeriodRange`, `onChange`, `defaultPreset?`, `defaultSettings?`。週/月/年/カスタムの期間選択（shared の `computePeriodRange`/`shiftPeriodRange` を内部使用） |
| `SelectInput` | `SelectInput.tsx` | `label?`, `options: {label,value}[]`, `value`, `onChange`, `sizeVariant?`, `fontSize?`, `id?`（`label` の `htmlFor` 紐付け用） |
| `TextInput` | `TextInput.tsx` | `label?`, `placeholder?`, `value`, `onChange?`, `onBlur?`, `sizeVariant?`, `fontSize?` |
| `OutlinedField` | `OutlinedField.tsx` | `label?`, `width?`, `helperText?`, `error?`, `children`。MUI TextField（outlined）のラベルを枠線上に表示するラッパー。`TextInput` / `SelectInput` / `DateInput` / `NumericInput` の `label` で使われる |
| `TopAppBar` | `TopAppBar.tsx` | `title`, `actions?`。MUI AppBar（primary）+ Toolbar |
| `Fab` | `Fab.tsx` | `label`, `onClick`, `icon?`。MUI Fab（extended）。下部タブバーの上に固定表示 |
| `List` / `ListItem` / `ListSubheader` / `ListEmpty` | `List.tsx` | `List`: `flat?`（Section 内で影なし）。`ListItem`: `primary`, `secondary?`, `trailing?`, `onClick?`（本文部分がタップ領域）, `noDivider?` |
| `OverflowMenu` | `OverflowMenu.tsx` | `items: {label,onClick,destructive?}[]`, `label?`, `color?`。「⋮」ボタン＋ MUI Menu。メニューは `Section` 等の `overflow: hidden` に切り取られないよう `document.body` 直下に描画し、下に収まらなければ上向きに開く。クリックは親へ伝えない |
| `IconButton` | `IconButton.tsx` | `icon`, `label`（必須・aria-label）, `onClick?`, `color?`, `edge?` |
| `Switch` | `Switch.tsx` | `checked`, `onChange`, `label`（aria-label）, `disabled?`。MUI Switch |
| `Section` | `Section.tsx` | `title?`, `action?`, `children?`, `disablePadding?`。MUI Card（CardHeader + CardContent）相当の面 |
| `FeedbackProvider` / `useFeedback` | `Feedback.tsx` | `notify(message)`（Snackbar）と `confirm({title,message?,confirmLabel?,destructive?})`（確認ダイアログ、Promise<boolean>）。Provider 外ではブラウザ標準に退避 |
| `MaterialIcon` / `materialIconPaths` | `icons.tsx` | Material Icons（Apache 2.0）の SVG パス |

`mobile/components/periodSelector.utils.ts` は `packages/shared/src/utils/period.ts` を re-export するだけのファイル（ロジックの実体は shared 側の一箇所に集約）。

---

## 4. フォームバリデーション仕様

コード上の実際の `validate`/`alert` に基づく（推測ではなくソース確認済み）。

### 4.1 仕訳入力

| フォーム | ファイル | 必須項目 | 実装 |
|---------|---------|---------|------|
| desktop `JournalEntryForm` | `desktop/src/components/journal/JournalEntryForm.tsx` | 日付・摘要・借方勘定科目・貸方勘定科目・金額 | `handleSubmit` で全項目の truthy チェックのみ。不足時は `alert('すべての項目を入力してください。')` |
| mobile `TransactionEntryCard` | `mobile/app/src/TransactionEntryCard.tsx` | 日付・摘要・借方勘定科目・貸方勘定科目（借方と異なること）・金額（0以外） | `validate()` が項目ごとに個別の `alert` を出す（例:「貸方勘定科目を選択してください（借方と異なる科目）」「金額を入力してください（0 以外）」） |

desktop 版は借方・貸方が同一科目でも登録をブロックしない点がモバイル版と異なる。

#### CSV 一括取り込み（desktop `JournalImport` / mobile `JournalImportCard`）

判定ロジックは `packages/shared/src/utils/journalImport.ts` に一本化している。

- **ファイル**: 見出し `日付,摘要,借方科目,貸方科目,金額` を持つ CSV（列の順序は任意、余分な列は無視）。UTF-8 / Shift_JIS、1MB・500 行まで。見出し不足・上限超過はファイル全体のエラー
- **日付**: `YYYY-MM-DD` / `YYYY/M/D` / `YYYY.M.D` / `YYYY年M月D日` / `YYYYMMDD`。**金額**: 0 以外の数値（`1,234`・`¥1,234`・`1,234円`・負数・全角可）
- **科目**: 登録済みの科目名と一致すればその科目。空欄・未登録・同名の科目が複数ある場合は、同じ摘要の直近仕訳で最も多い科目（同数なら新しい方）を推測し、その旨を表示する。推測できなければ画面で選択する
- **登録できない行**: 日付・摘要・金額の不備（ファイルを直して選び直す）、科目が未選択、借方と貸方が同じ科目
- **重複の可能性**: 登録済みの仕訳と日付・金額が同じで、口座（資産・負債）の科目が同じ側で一致する行。口座を含まない仕訳は借方・貸方とも一致した場合。警告を表示して初期状態で除外し、チェックを入れれば登録できる。同一ファイル内の同じ内容の行は別取引とみなし、警告しない
- **列ずれの検出**: 引用符なしの `1,234` のように、1〜3 桁の金額の直後に 3 桁の数字の列がある行はエラーにする（余分な見出しがあると列数では検知できないため）
- **登録**: チェックの入った行だけを 1 トランザクションで登録する。登録中は、結果の見逃しや二重登録を防ぐため、mobile はダイアログを閉じられず、desktop はタブの切り替えとログアウトができない

#### CSV 出力（desktop `JournalExport` / mobile `JournalExportCard`）

いずれも UTF-8（BOM 付き）・CRLF。0 件の場合はファイルを作らず、その旨を表示する。

- **取引データ**: 期間（両端を含む。初期値は当月 1 日〜本日）を指定し、日付順に出力する。列は一括取り込みのテンプレートと同じ `日付,摘要,借方科目,貸方科目,金額` で、そのまま取り込める（500 行を超える場合は分割が必要）。ファイル名は `journal_entries_<開始日>_<終了日>.csv`。開始日・終了日が未入力または逆転している場合は出力できない
- **勘定科目リスト**: 登録済みの全科目を `科目名,区分,取引入力時の表示` の列で、区分（資産→負債→純資産→収益→費用）・科目名の順に出力する。入力時に非表示の科目も含む。ファイル名は `journal_accounts_<出力日>.csv`

### 4.2 定期取引

| フォーム | 必須/制約 | 実装 |
|---------|----------|------|
| desktop `RecurringTransactionManager`/`RecurringTransactionFormModal` | `name`, `debitAccountId`, `creditAccountId` が必須 | `handleSave` で `alert('必須項目を入力してください')` |
| mobile `RecurringTransactionCard` | 取引名称必須、借方必須、貸方必須（借方と異なる科目）、金額 > 0、`monthly` は `dateOfMonth` 1〜31、`yearly` は `dateOfYear` が `MM-DD` 正規表現 (`/^\d{2}-\d{2}$/`) に一致 | `addRecurring()` が項目ごとに個別の `alert` |

### 4.3 イベント入力

`desktop/src/components/event/EventScheduleForm.tsx` の `handleSubmit`:

- `title`, `startDate`, `endDate` は必須（いずれか欠落で `alert('必須項目を入力してください。')`）
- `startDate > endDate` はエラー（`alert('開始日は終了日より前である必要があります。')`）
- `title.length > 100` はエラー（`alert('タイトルは100文字以内である必要があります。')`。input 側も `maxLength={100}` で制限）
- `allDayFlg === false` かつ（`startTime` または `endTime` が空）はエラー（`alert('終日イベントには開始時間と終了時間の設定ができません。')` — メッセージは終日/時間指定が逆転しているが実装上のロジックは「時間指定モードなのに時刻未入力」を指す）
- `allDayFlg === true` かつ（`startTime` または `endTime` が入力済み）はエラー（`alert('時間指定のイベントには開始時間と終了時間が必要です。')` — 同様にメッセージ文言と実際の条件が逆になっている点に注意）

モバイル版には現状イベント入力 UI（`EventScheduleForm` 相当）は存在しない。

### 4.4 勘定科目

| フォーム | 必須/制約 | 実装 |
|---------|----------|------|
| desktop `JournalAccountManager` | `name` は `required`（HTML バリデーションのみ）。編集時、`isSystemAccount(id)`（`acc_`/`card_` プレフィックス）はカテゴリ `<select>` を `disabled` にする | フォームの JS 側バリデーションはなし |
| mobile `AccountMasterCard` | `name` 必須 | `addAccount()` で `alert('勘定科目名を入力してください')` |

---

## 5. データフロー

### 5.1 ストア構成

`packages/shared/src/stores/` の Zustand ストア（`@asset-simulator/shared` からインポート）:

| ストア | 主な state | 主なアクション |
|-------|-----------|---------------|
| `useFinancialStore` | `journalAccounts`, `regularJournalEntries`, `goals` | 詳細は [`docs/api/specification.md`](../api/specification.md#ストアアクション一覧) |
| `useEventsStore` | `events` | `fetchEvents`, `addEvent`, `updateEvent`, `deleteEvent` |
| `useAuthStore` | `session`, `userId`, `client` | `setSession`, `refreshSession`, `signOut` |

`useFinancialStore` は `persist` ミドルウェアで `localStorage`（キー `financial-store`）に永続化される。`partialize` で永続化対象を `journalAccounts` / `regularJournalEntries` / `goals` の3つに限定している。

永続データにはスキーマバージョン（現在 `version: 1`）を持たせている。**永続化対象の型を破壊的に変更する場合は必ず `version` を上げ、`migrate` に変換処理を追加すること。** 古い形式のまま復元されると、レンダリング中に例外が発生してアプリ全体が白画面になる（#148）。`version: 1` の `migrate` は #147 以前の目標（`accountId` 単数・`name` なし）を `accountIds: [accountId]` / `name: ''` に変換する（`migrateLegacyGoal`）。

カレンダー仕訳取得・「よく使う入力」サジェスト取得・BS/PL 取得は state を持たない読み取り専用クエリのため `useFinancialStore` のアクションではなく、`packages/shared/src/queries/`（`fetchCalendarJournalEntries` / `fetchFrequentEntrySets` / `fetchBalanceSheet` / `fetchProfitLoss`）から `@asset-simulator/shared` 経由で直接 import して呼ぶ。詳細は [`docs/api/specification.md`](../api/specification.md#純粋クエリ一覧packagessharedsrcqueries) を参照。

### 5.2 リフレッシュルール

**ミューテーション後は変更したリソースのアクションだけを呼ぶ。** 広範囲な「全データ再取得」関数は存在しない。

- 仕訳登録・更新後: `fetchJournalAccounts()`（残高が変わるため）を呼ぶ実装が多い（例: mobile `TransactionEntryCard`）
- 定期取引実行後: `executeRegularJournalEntry`/`executeDueRegularJournalEntries` の内部で `fetchJournalAccounts()` + `fetchRegularJournalEntries()` を呼び直す
- イベント CRUD 後: `addEvent`/`updateEvent`/`deleteEvent` が自身で state を更新するため、`fetchEvents()` の再呼び出しは不要（コード内コメントにも明記）

### 5.3 初回データ取得（desktop / mobile 共通パターン）

```
App
├─ useEffect（認証監視）
│   └─ refreshSession() → setSession() / onAuthStateChange → setSession()
├─ useEffect（session 依存, ref で一度だけ）
│   └─ fetchJournalAccounts() + fetchRegularJournalEntries()（初回のみ）
│   └─ fetchEvents()（毎回）
└─ 各タブ/カード
    └─ ストアの state を購読、必要に応じて自身で個別データ（カレンダー月別データ・BS/PL 等、shared/queries の純粋クエリを直接呼ぶ）を取得
```

- desktop: `activeTab` が `calendar`/`events` のときは `fetchEvents()` を再実行（実際のタブ ID は `transactions`/`events` などのため、この判定は現状ヒットしにくい実装になっている点に留意）
- mobile: `entriesVersion`（取引の登録・更新・削除でインクリメント）を依存配列に含めることで、PL/BS の再取得とカレンダーの再取得をトリガーする

### 5.4 仕訳入力フロー（例: mobile）

```
TransactionEntryCard.registerEntry()
└─ addJournalEntry()  … RPC create_journal_entry
   └─ fetchJournalAccounts()  … 残高反映
      └─ onEntryAdded?.()  … App の entriesVersion をインクリメント
         └─ CalendarCard / PL・BS カードが再取得・再描画
```

---

## 6. 期間セレクター仕様

実体は `packages/shared/src/utils/period.ts` に一本化されている（`mobile/components/periodSelector.utils.ts` は re-export のみ）。desktop の `DateRangePicker`、mobile の `PeriodSelector` は共にこの関数を呼び出す。

### 6.1 設定値（`PeriodSettings`）

| フィールド | 意味 | デフォルト |
|-----------|------|-----------|
| `startDayOfWeek` | 週プリセットの開始曜日（0:日 〜 6:土） | 1（月曜） |
| `startDayOfMonth` | 月プリセットの開始日（1〜31） | 25 |
| `holidayAdjustment` | 月/年プリセットの休日ずらし（`'none'`/`'before'`/`'after'`） | `'none'`（`DEFAULT_PERIOD_SETTINGS` 上。desktop `DateRangePicker` の初期 UI 値は `'before'`） |
| `startMonth` | 年プリセットの開始月（1〜12） | 1 |
| `startMonthDay` | 年プリセットの開始日（1〜31） | 1 |

### 6.2 プリセット計算（`computePeriodRange`）

- **week**: `today` から `startDayOfWeek` 基準で当該週の開始日を逆算し、+6日を終了日とする
- **month**: 当月の `startDayOfMonth` 日を仮の開始日とし、それが `today` より未来なら前月にずらす。**終了日は「翌期間の（休日調整後）開始日の前日」**として計算し、開始日自体も同じ `holidayAdjustment` で調整する（#106 修正: 月単位の休日ずらしで期間終了日が次期間開始日に重なる不具合の修正。詳細は下記6.4）
- **year**: `startMonth`/`startMonthDay` を仮の開始日とし、`today` より未来なら前年にずらす。終了日は翌年の同日の前日
- **custom**: `null` を返す（呼び出し側は既存の値を維持）

### 6.3 期間移動（`shiftPeriodRange`）

`current`（現在の期間）と `direction`（`'prev'`/`'next'`）を受け取り、隣接する期間を計算する。month の場合、`currentStart`（調整後の開始日）から `settings.startDayOfMonth` を使って調整前の基準日を再構成し、月をオフセットしてから改めて休日調整をかける（調整後の日付をそのまま月シフトすると誤差が生じるための対応）。

### 6.4 月次開始日 + 休日ずらしの重複・欠落防止（Issue #106）

修正前は月の終了日を「次の開始日と同じ日」など単純な計算にしていたため、休日調整によって隣接する期間が重複したり1日欠落したりする不具合があった。

修正後のロジック（`computePeriodRange`/`shiftPeriodRange` 共通）:

1. 翌期間の開始日（調整前）を計算
2. その日付に `holidayAdjustment` を適用（＝翌期間の実際の開始日）
3. その **前日** を今期間の終了日とする
4. 今期間の開始日にも同じ `holidayAdjustment` を適用する

これにより「今期間の終了日 + 1日 = 次期間の開始日」が常に成立し、重複・欠落が起きない。`packages/shared/src/utils/__tests__/period.test.ts` に `#106 回帰テスト` として、`startDayOfMonth: 25`・`holidayAdjustment: 'before'/'after'` の両パターンで境界日が連続することを検証するテストがある。

### 6.5 UI 差異

- desktop `DateRangePicker`: プリセットは `'1-week'`/`'1-month'`/`'1-year'`/`'custom'`という別名で保持し、内部で `PeriodPreset`（`'week'`/`'month'`/`'year'`/`'custom'`）にマッピングしてから shared 関数を呼ぶ
- mobile `PeriodSelector`: `PeriodPreset` をそのまま state に持つ。前後移動ボタンは custom 以外で表示

### 6.6 支出目標（月次）との同期（mobile）

mobile の `GoalCard`（支出目標）の月次目標は、ダッシュボードの月次指定期間と同じ期間で実績を集計する。`App` が `goalMonthRange` を導出して `GoalCard` に渡す:

- 月単位プリセット選択中: 表示中の期間（前後移動した期間を含む）をそのまま使用
- 週/年/カスタム選択中: 現在の `PeriodSettings`（`startDayOfMonth`・`holidayAdjustment`）で `computePeriodRange('month', settings)` を計算して使用

日次目標の対象期間は常に当日。

---

## 更新日時

最終更新: 2026-08-11
