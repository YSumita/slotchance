import { useState, useEffect, useRef } from 'react'
import './App.css'

function App() {
  const [participants] = useState<string[]>([
    '住田 聡樹',
    '住田 典子',
    '住田 将人',
    '住田 遼人',
    '寒河江 慈知',
    '岩田 和也',
    '北尾 太一',
    '笹野 皓太',
    '谷浦 翔紀',
    '永見 琉輝',
    '二木 温',
    '永谷 智実',
    '山田 隆太郎',
    '八代 歴',
    '戸髙 純平',
    '窪田 大樹',
    '三浦 崇寛',
    '佐藤 快',
    '林 拓海',
    '若島 久幸',
    '杉浦 昇太',
    '今村 紘',
    '鈴木 直輝',
    '正司 敦士',
    '十河 千裕',
    'ヘレン 紗知',
    '磯田 知輝',
    '片脇 卓',
    '大崎 実紗',
    '高 宇豐',
    '細田 寛人',
    '西村 駿佑',
    '佐々木 浩平',
    '中野 智基',
    '善田 俊宏',
    '嶋田 嵩大',
    '仲 思成',
    '竹内 貴紀',
    '西村 悠',
    '中田 涼音',
    '片山 晴菜',
    '高吉 慧',
    '濱本 ひかる',
    'Yan Jiacheng',
    '高橋 佑介',
    '君塚 大樹',
    '梶谷 さやか',
    '髙市 桃子',
    'ソン スンファン',
    '褚 婉菲',
    '芝田 律',
    '藤井 奏子',
    '趙 瀚清',
    '鳥谷 実樹',
    '李 诗韵',
    '蔡 华刚'
  ])
  const [isSpinning, setIsSpinning] = useState([false, false]) // 各リールの回転状態
  const [reelPositions, setReelPositions] = useState([0, 0])
  const [reelStopped, setReelStopped] = useState([false, false]) // 各リールが停止したか
  const [selectedIndices, setSelectedIndices] = useState<number[]>([0, 0]) // 各リールで選ばれたインデックス
  const [hasStarted, setHasStarted] = useState(false) // リールが開始されたかどうか
  const animationFrameRef = useRef<number | null>(null)
  const startTimeRef = useRef<number>(0)
  const bgmAudioRef = useRef<HTMLAudioElement | null>(null)
  const drumrollStartAudioRef = useRef<HTMLAudioElement | null>(null)
  const drumrollEndAudioRef = useRef<HTMLAudioElement | null>(null)
  const celebrationAudioRef = useRef<HTMLAudioElement | null>(null)
  // reelStoppedの最新状態を保持するためのref
  const reelStoppedRef = useRef<boolean[]>([false, false])

  // 音声ファイルの初期化
  useEffect(() => {
    // ドラムロール終了音が終わった時に祝いの音を再生するハンドラー
    // 両方のリールが停止している場合のみcelebrationを再生
    const handleDrumrollEnd = () => {
      // 最新のreelStopped状態をチェック
      if (reelStoppedRef.current.every(stopped => stopped)) {
        if (celebrationAudioRef.current) {
          celebrationAudioRef.current.currentTime = 0
          celebrationAudioRef.current.play().catch(err => {
            console.log('祝いの音の再生に失敗しました:', err)
          })
        }
      }
    }
    
    try {
      // BGM（常時ループ再生）
      bgmAudioRef.current = new Audio(`${import.meta.env.BASE_URL}sounds/casino_bgm.mp3`)
      bgmAudioRef.current.loop = true
      bgmAudioRef.current.volume = 0.3 // 他のSEと重ならないように少し低めに設定
      bgmAudioRef.current.preload = 'auto'
      // BGMを自動再生開始
      bgmAudioRef.current.play().catch(err => {
        console.log('BGMの再生に失敗しました:', err)
      })
      
      // ドラムロール開始音（ループ再生用）
      drumrollStartAudioRef.current = new Audio(`${import.meta.env.BASE_URL}sounds/drumroll（start).mp3`)
      drumrollStartAudioRef.current.loop = true
      drumrollStartAudioRef.current.volume = 0.5
      drumrollStartAudioRef.current.preload = 'auto'
      
      // ドラムロール終了音（1回再生）
      drumrollEndAudioRef.current = new Audio(`${import.meta.env.BASE_URL}sounds/drumroll(end).mov`)
      drumrollEndAudioRef.current.loop = false
      drumrollEndAudioRef.current.volume = 0.5
      drumrollEndAudioRef.current.preload = 'auto'
      
      // ドラムロール終了音が終わった時に祝いの音を再生（両方停止時のみ）
      drumrollEndAudioRef.current.addEventListener('ended', handleDrumrollEnd)
      
      // 祝いの音（再生のみ）
      celebrationAudioRef.current = new Audio(`${import.meta.env.BASE_URL}sounds/celebration.mp3`)
      celebrationAudioRef.current.volume = 0.7
      celebrationAudioRef.current.preload = 'auto'
    } catch (error) {
      console.error('音声ファイルの初期化に失敗しました:', error)
    }
    
    // クリーンアップ
    return () => {
      if (bgmAudioRef.current) {
        bgmAudioRef.current.pause()
        bgmAudioRef.current = null
      }
      if (drumrollStartAudioRef.current) {
        drumrollStartAudioRef.current.pause()
        drumrollStartAudioRef.current = null
      }
      if (drumrollEndAudioRef.current) {
        drumrollEndAudioRef.current.removeEventListener('ended', handleDrumrollEnd)
        drumrollEndAudioRef.current.pause()
        drumrollEndAudioRef.current = null
      }
      if (celebrationAudioRef.current) {
        celebrationAudioRef.current.pause()
        celebrationAudioRef.current = null
      }
    }
  }, [])

  const startSpin = () => {
    // リール開始フラグを立てる
    setHasStarted(true)
    
    // 全リールを回転開始
    setIsSpinning([true, true])
    setReelStopped([false, false])
    
    // ドラムロール開始音を再生開始（ループ）
    if (drumrollStartAudioRef.current) {
      drumrollStartAudioRef.current.currentTime = 0
      drumrollStartAudioRef.current.play().catch(err => {
        console.log('ドラムロール開始音の再生に失敗しました:', err)
      })
    }
    
    const itemHeight = 100
    const totalHeight = participants.length * itemHeight
    
    // 各リールの初期位置を設定
    const newPositions = [
      Math.random() * totalHeight,
      Math.random() * totalHeight,
    ]
    
    setReelPositions(newPositions)
    startTimeRef.current = Date.now()
  }

  const stopReel = (reelIndex: number) => {
    if (!isSpinning[reelIndex] || reelStopped[reelIndex]) return

    // ランダムに当選者を選ぶ（既に選ばれた参加者を除外）
    let availableIndices: number[]
    if (reelIndex === 0) {
      // 1つ目のリール: すべての参加者から選ぶ
      availableIndices = participants.map((_, index) => index)
    } else {
      // 2つ目のリール: 1つ目のリールで既に選ばれた人を除外
      // 1つ目のリールが停止している場合のみ除外処理を行う
      if (reelStopped[0]) {
        const firstSelectedIndex = selectedIndices[0]
        availableIndices = participants
          .map((_, index) => index)
          .filter(index => index !== firstSelectedIndex)
      } else {
        // 1つ目のリールがまだ停止していない場合は、すべての参加者から選ぶ
        // （通常は発生しないが、念のため）
        availableIndices = participants.map((_, index) => index)
      }
    }
    
    // 利用可能な参加者からランダムに選ぶ
    const randomIndex = availableIndices[Math.floor(Math.random() * availableIndices.length)]
    const itemHeight = 100
    const totalHeight = participants.length * itemHeight
    const padding = 0 // .slot-reel-frame の padding
    
    // extendedParticipantsは5回繰り返されているので、最大5サイクル分まで使用可能
    // ただし、最後のサイクルは表示範囲を考慮して使わない（安全マージン）
    const maxCycles = 5
    const maxSafePosition = totalHeight * (maxCycles - 1) // 4サイクル目まで安全に使用可能
    
    // インジケーターの位置（コンテンツの上端からの距離）
    // インジケーターは margin-top: 100px、高さ: 100px
    // padding: 0pxなので、インジケーターの上端はフレーム上端から100px、コンテンツ上端からも100px
    // インジケーターの下端: フレーム上端から200px、コンテンツ上端からも200px
    const indicatorTop = 100 - padding // 100px（コンテンツの上端からの距離）
    
    // 選ばれたアイテムの上端を100px、下端を200pxに停止させる
    // 現在の位置を取得
    const currentPosition = reelPositions[reelIndex]
    
    // 両方のスロットで常に同じサイクルを使用することで、位置のランダム性を解消
    // 両方のスロットのcurrentPositionの最小値を基準にサイクルを決定することで、
    // 両方のスロットで同じサイクルが選ばれるようにする
    const minCurrentPosition = Math.min(...reelPositions)
    
    // 常に3サイクル目を試す
    const fixedCycle = 3
    const cycle3Position = fixedCycle * totalHeight + randomIndex * itemHeight - indicatorTop
    
    // 最小のcurrentPositionを基準にサイクルを決定することで、
    // 両方のスロットで同じサイクルが選ばれる
    let useCycle = fixedCycle
    if (cycle3Position <= minCurrentPosition || cycle3Position > maxSafePosition) {
      useCycle = 4
    }
    
    // 選択したサイクルでのアイテムの上端位置（コンテンツの上端からの距離）
    const selectedItemTop = useCycle * totalHeight + randomIndex * itemHeight
    
    // アイテムの上端がインジケーターの上端（100px）に来るようにする
    // translateY(-finalPosition) で移動するので
    // selectedItemTop - finalPosition = indicatorTop
    // よって: finalPosition = selectedItemTop - indicatorTop
    let finalPosition = selectedItemTop - indicatorTop
    
    // 両方のスロットで同じロジックを使用するため、最小位置を基準に調整
    // ただし、このスロットの現在の位置より大きくする必要がある
    if (finalPosition <= minCurrentPosition || finalPosition > maxSafePosition) {
      // 4サイクル目を使用
      const nextCycle = 4
      const selectedItemTopNext = nextCycle * totalHeight + randomIndex * itemHeight
      finalPosition = selectedItemTopNext - indicatorTop
      
      // 範囲チェック
      if (finalPosition > maxSafePosition) {
        finalPosition = 4 * totalHeight + (participants.length - 1) * itemHeight - indicatorTop
      }
    }
    
    // このスロットの現在の位置より大きくする必要がある場合は、さらに調整
    if (finalPosition <= currentPosition) {
      // 現在の位置から1サイクル分進んだ位置で、選択したサイクルのアイテムが来るようにする
      const adjustedCycle = Math.ceil((currentPosition + indicatorTop + totalHeight) / totalHeight)
      const safeCycle = Math.min(adjustedCycle, 4)
      const adjustedItemTop = safeCycle * totalHeight + randomIndex * itemHeight
      finalPosition = adjustedItemTop - indicatorTop
      
      // 最終的な範囲チェック
      if (finalPosition > maxSafePosition) {
        finalPosition = 4 * totalHeight + (participants.length - 1) * itemHeight - indicatorTop
      }
    }
    
    // リールを停止（下向きの回転を維持したまま目標位置に到達）
    const newPositions = [...reelPositions]
    newPositions[reelIndex] = finalPosition
    setReelPositions(newPositions)

    const newIsSpinning = [...isSpinning]
    newIsSpinning[reelIndex] = false
    setIsSpinning(newIsSpinning)

    const newStopped = [...reelStopped]
    newStopped[reelIndex] = true

    // finalPositionから実際にインジケーター中央（150px）に表示される名前のインデックスを計算
    // translateY(-finalPosition)で移動後、インジケーターの中央（150px）に来るアイテムを特定
    // インジケーターの中央位置: 100px + 50px = 150px（コンテンツの上端からの距離）
    const indicatorCenter = 150 // インジケーターの中央位置（padding: 0なので）
    // アイテムの中央 = finalPosition + indicatorCenter
    const itemCenter = finalPosition + indicatorCenter
    // アイテムの上端 = itemCenter - itemHeight / 2
    const itemTop = itemCenter - itemHeight / 2
    // どのサイクルのどのインデックスかを計算
    const cycleNumber = Math.floor(itemTop / totalHeight)
    const positionInCycle = itemTop - (cycleNumber * totalHeight)
    const indexInCycle = Math.floor(positionInCycle / itemHeight)
    // 実際にインジケーター中央（100-200pxの範囲）に表示される名前のインデックス（49名固定）
    const displayedIndex = (indexInCycle + participants.length) % participants.length
    
    // インジケーター位置（100-200px）に表示されている名前をそのまま当選者として使用
    const winnerIndex = displayedIndex
    const newSelected = [...selectedIndices]
    newSelected[reelIndex] = winnerIndex
    setSelectedIndices(newSelected)
    
    // 状態を更新
    setReelStopped(newStopped)
    reelStoppedRef.current = newStopped
    
    // どちらのリールが停止した時でも、drumroll(end)を再生
    // 両方のリールが停止した場合は、drumroll(start)も停止
    const allStoppedNow = newStopped.every(stopped => stopped)
    if (allStoppedNow) {
      // drumroll(start)を停止（両方のリールが停止した場合のみ）
      if (drumrollStartAudioRef.current) {
        drumrollStartAudioRef.current.pause()
        drumrollStartAudioRef.current.currentTime = 0
      }
    }
    
    // drumroll(end)を再生（どちらのリールが停止した時でも）
    if (drumrollEndAudioRef.current) {
      // 既に再生中の場合は一度停止してから再開
      drumrollEndAudioRef.current.pause()
      drumrollEndAudioRef.current.currentTime = 0
      drumrollEndAudioRef.current.play().catch(err => {
        console.log('ドラムロール終了音の再生に失敗しました:', err)
        // .movファイルが再生できない場合は、両方停止時のみ直接celebrationを再生
        if (allStoppedNow && celebrationAudioRef.current) {
          celebrationAudioRef.current.currentTime = 0
          celebrationAudioRef.current.play().catch(celebErr => {
            console.log('祝いの音の再生に失敗しました:', celebErr)
          })
        }
      })
    }
  }
  
  // reelStoppedの状態をrefに同期
  useEffect(() => {
    reelStoppedRef.current = reelStopped
  }, [reelStopped])

  // 回転状態が変わったときにアニメーションを更新
  useEffect(() => {
    if (isSpinning.some(spinning => spinning)) {
      const animate = () => {
        if (!isSpinning.some(spinning => spinning)) {
          if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current)
          }
          return
        }
        
        const speed = 20 // ピクセル/フレーム
        
        setReelPositions(prev => {
          const itemHeight = 100
          const totalHeight = participants.length * itemHeight
          return prev.map((pos, index) => {
            if (isSpinning[index] && !reelStopped[index]) {
              const newPos = pos + speed
              // 5サイクル分を超えたら最初に戻す
              return newPos >= totalHeight * 5 ? newPos - totalHeight * 5 : newPos
            }
            return pos
          })
        })
        
        animationFrameRef.current = requestAnimationFrame(animate)
      }
      
      animationFrameRef.current = requestAnimationFrame(animate)
    } else {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
    
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [isSpinning, reelStopped, participants.length])


  const reset = () => {
    // すべての音声を停止（BGMは継続再生）
    if (drumrollStartAudioRef.current) {
      drumrollStartAudioRef.current.pause()
      drumrollStartAudioRef.current.currentTime = 0
    }
    if (drumrollEndAudioRef.current) {
      drumrollEndAudioRef.current.pause()
      drumrollEndAudioRef.current.currentTime = 0
    }
    if (celebrationAudioRef.current) {
      celebrationAudioRef.current.pause()
      celebrationAudioRef.current.currentTime = 0
    }
    // BGMは停止しない（常時再生のため）
    
    setReelPositions([0, 0])
    setIsSpinning([false, false])
    setReelStopped([false, false])
    reelStoppedRef.current = [false, false]
    setSelectedIndices([0, 0])
    setHasStarted(false)
  }

  // 参加者リストを複数回繰り返してスクロール効果を作る
  const extendedParticipants = [...participants, ...participants, ...participants, ...participants, ...participants]

  return (
    <div className="app">
      <h1>🎰 Slot Chance 🎰</h1>
      
      <div className="container">
        <div className="slot-section">
          <div className="slot-machine">
            <div className="slot-machine-top">
              <div className="slot-machine-title">JACKPOT</div>
              <div className="slot-machine-lights">
                <span className="light"></span>
                <span className="light"></span>
                <span className="light"></span>
              </div>
            </div>
            
            <div className="slot-reels-container">
              {[0, 1].map((reelIndex) => (
                <div key={reelIndex} className="slot-reel-wrapper">
                  <div className="slot-reel-frame">
                    {hasStarted ? (
                      <div
                        className="slot-reel-content"
                        style={{
                          transform: `translateY(-${reelPositions[reelIndex]}px)`,
                          transition: isSpinning[reelIndex] && !reelStopped[reelIndex]
                            ? 'none'
                            : `transform 0.5s cubic-bezier(0.17, 0.67, 0.12, 0.99)`,
                        }}
                      >
                        {extendedParticipants.map((name, index) => (
                          <div key={index} className="slot-reel-item">
                            {name}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="slot-reel-placeholder">
                        <div className="start-message">STARTを<br />押して下さい</div>
                      </div>
                    )}
                  </div>
                  <div className="reel-indicator"></div>
                  <button
                    onClick={() => stopReel(reelIndex)}
                    disabled={!hasStarted || !isSpinning[reelIndex] || reelStopped[reelIndex]}
                    className="stop-button"
                  >
                    {reelStopped[reelIndex] ? '停止済み' : 'ストップ'}
                  </button>
                </div>
              ))}
            </div>

            <div className="slot-machine-bottom">
              <div className="slot-machine-controls">
                  <button
                    onClick={startSpin}
                    disabled={isSpinning.some(spinning => spinning)}
                    className="casino-spin-button"
                  >
                  <span className="spin-text">START</span>
                </button>
              </div>
            </div>
          </div>

          <button onClick={reset} className="reset-button">
            リセット
          </button>
        </div>

        <div className="winner-section">
          <div className={`winner-card ${reelStopped.every(stopped => stopped) ? 'has-winner' : ''}`}>
            <h2>🎊 当選者 🎊</h2>
            {reelStopped.every(stopped => stopped) && (
              <div className="winner-names">
                <div className="winner-name">{participants[selectedIndices[0]]}さん</div>
                <div className="winner-name">{participants[selectedIndices[1]]}さん</div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
