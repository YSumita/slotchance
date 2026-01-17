# スロットマシンの位置関係分析

## HTML構造
```
.slot-reel-wrapper
  └─ .slot-reel-frame (padding: 15px, height: 300px)
      ├─ .slot-reel-content (translateY(-finalPosition)で移動)
      │   └─ .slot-reel-item × 245個（5サイクル × 49名）
      │       ├─ height: 100px
      │       └─ border-bottom: 2px solid rgba(255, 215, 0, 0.3)
      └─ .reel-indicator (position: absolute, top: 0, margin-top: 100px)
          ├─ height: 100px
          ├─ border-top: 4px solid #ffd700
          └─ border-bottom: 4px solid #ffd700
```

## サイズ・位置情報（フレーム上端を基準点0pxとする）

### スロットウィンドウ（.slot-reel-frame）
- **height**: 300px
- **padding**: 15px（上下左右すべて）
- **border**: 3px solid #ffd700（box-sizing: border-boxなので内側にpaddingが含まれる）
- **コンテンツ領域の実際の高さ**: 300px - 30px（上下padding）= 270px（理論上）
- ただし、box-sizing: border-boxなので、コンテンツ領域は270px

### コンテンツ（.slot-reel-content）
- **位置**: フレーム上端から15px下（padding分）
- **コンテンツ上端の位置（フレーム基準）**: 15px
- **最小高さ**: 300px（実際は5サイクル × 49名 × 100px = 24,500px）
- **translateY(-finalPosition)** で移動する

### アイテム（.slot-reel-item）
- **高さ**: 100px
- **border-bottom**: 2px solid rgba(255, 215, 0, 0.3)
- **各アイテムの位置（コンテンツ上端基準）**:
  - 1番目のアイテム: 上端 0px, 下端 100px, 境界線位置 100px
  - 2番目のアイテム: 上端 100px, 下端 200px, 境界線位置 200px
  - 3番目のアイテム: 上端 200px, 下端 300px, 境界線位置 300px
  - ...
  - n番目のアイテム: 上端 (n-1)*100px, 下端 n*100px, 境界線位置 n*100px

### インジケーター（.reel-indicator）
- **position**: absolute（フレーム基準）
- **top**: 0px
- **margin-top**: 100px
- **left**: 15px, **right**: 15px（padding分の幅）
- **height**: 100px
- **インジケーター上端の位置（フレーム基準）**: 100px
- **インジケーター上端の位置（コンテンツ上端基準）**: 100px - 15px = **85px**
- **インジケーター中央の位置（フレーム基準）**: 100px + 50px = 150px
- **インジケーター中央の位置（コンテンツ上端基準）**: 85px + 50px = **135px**
- **インジケーター下端の位置（フレーム基準）**: 100px + 100px = 200px
- **インジケーター下端の位置（コンテンツ上端基準）**: 85px + 100px = **185px**
- **border-top**: 4px solid #ffd700（インジケーター上端に描かれる）
- **border-bottom**: 4px solid #ffd700（インジケーター下端に描かれる）

## 現在の停止位置決定ロジック

```typescript
// 1. ランダムに当選者を選ぶ
const randomIndex = Math.floor(Math.random() * participants.length) // 0-48の値

// 2. 基本パラメータ
const itemHeight = 100 // アイテムの高さ
const totalHeight = participants.length * itemHeight // 49名 × 100px = 4900px（1サイクル）
const windowHeight = 300 // フレームの高さ
const padding = 15 // フレームのpadding

// 3. インジケーターの位置（コンテンツ上端基準）
const indicatorTop = 100 - padding // 85px
const indicatorCenter = 150 - padding // 135px
const indicatorBottom = 200 - padding // 185px

// 4. finalPositionの計算
// 各サイクル（2-4サイクル目）で、randomIndexのアイテムの中央がインジケーター中央（135px）に来るように計算
for (let cycle = 2; cycle <= 4; cycle++) {
  // このサイクルでの選択アイテムの中央位置（コンテンツ上端基準）
  const selectedItemCenter = cycle * totalHeight + randomIndex * itemHeight + itemHeight / 2
  // 例: cycle=2, randomIndex=25の場合
  // selectedItemCenter = 2*4900 + 25*100 + 50 = 9800 + 2500 + 50 = 12350px
  
  // アイテムの中央がインジケーターの中央（135px）に来るようにfinalPositionを計算
  // translateY(-finalPosition)で移動するので:
  // selectedItemCenter - finalPosition = indicatorCenter
  // よって: finalPosition = selectedItemCenter - indicatorCenter
  const candidatePosition = selectedItemCenter - indicatorCenter
  // 例: candidatePosition = 12350 - 135 = 12215px
}

// 5. 実際の位置（translateY(-finalPosition)適用後）
// アイテムの中央 = finalPosition + indicatorCenter = 12215 + 135 = 12350px（元の位置）
// しかし、translateY(-12215)で移動するので:
// 実際のアイテムの中央位置（コンテンツ上端基準） = 12350 - 12215 = 135px ✓
// アイテムの下端 = 135 - 50 = 85px
// アイテムの境界線（border-bottom）の位置 = 85px + 100px = 185px

// 6. インジケーターの境界線の位置
// インジケーター上端 = 85px
// border-topは上端に描かれるので、境界線位置 = 85px（上端）
// border-bottomは下端に描かれるので、境界線位置 = 185px（下端）

// 7. 問題点
// 現在のロジックでは:
// - アイテムの中央を135pxに配置
// - アイテムの下端は85px
// - アイテムの境界線（border-bottom）は下端（100px）の位置 = 185px
// - インジケーターの上端境界線（border-top）は85px
// 
// → アイテムの境界線（185px）とインジケーターの上端境界線（85px）が一致していない！
// → アイテムの境界線は185pxにあり、インジケーターの下端境界線（185px）と重なる可能性がある
// → しかし、ユーザーは「名前と名前の間の線」と言っているので、アイテムの下端の境界線を指している可能性が高い

## 問題の原因

アイテムの`border-bottom`は、アイテムの**下端**に描かれます。
- アイテムの下端 = アイテムの上端 + 100px
- border-bottomの位置 = アイテムの下端（= アイテムの上端 + 100px）

現在のロジックでは：
- アイテムの中央を135pxに配置
- アイテムの上端 = 135 - 50 = 85px
- アイテムの下端 = 85 + 100 = 185px
- **アイテムの境界線（border-bottom）の位置 = 185px**
- **インジケーターの上端境界線（border-top）の位置 = 85px**

→ **境界線が一致していない！**

インジケーターの上端境界線（85px）にアイテムの境界線を重ねるには：
- アイテムの境界線（border-bottom）を85pxに配置する必要がある
- アイテムの境界線はアイテムの下端にあるので、アイテムの下端を85pxに配置する必要がある
- アイテムの下端を85pxにするには、アイテムの上端を85px - 100px = -15pxに配置する必要がある
- アイテムの上端を-15pxにするには、アイテムの中央を-15px + 50px = 35pxに配置する必要がある
- しかし、これだとインジケーターの中央（135px）に名前が来なくなる

**解決策**: 
アイテムの**境界線（border-bottom）がインジケーターの上端境界線（85px）に来る**ように配置する。
つまり、アイテムの下端を85pxに配置する。

