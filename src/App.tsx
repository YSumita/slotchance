import { useState, useEffect, useRef } from 'react'
import * as XLSX from 'xlsx'
import './App.css'

function App() {
  const [participants, setParticipants] = useState<string[]>([
    '田中太郎',
    '佐藤花子',
    '鈴木一郎',
    '高橋美咲',
    '伊藤健太'
  ])
  const [newName, setNewName] = useState('')
  const [isSpinning, setIsSpinning] = useState([false, false]) // 各リールの回転状態
  const [reelPositions, setReelPositions] = useState([0, 0])
  const [reelStopped, setReelStopped] = useState([false, false]) // 各リールが停止したか
  const [selectedIndices, setSelectedIndices] = useState<number[]>([0, 0]) // 各リールで選ばれたインデックス
  const [isParticipantsExpanded, setIsParticipantsExpanded] = useState(false) // 参加者一覧の展開状態
  const animationFrameRef = useRef<number | null>(null)
  const startTimeRef = useRef<number>(0)
  const initialPositionsRef = useRef<number[]>([0, 0])

  const addParticipant = () => {
    if (newName.trim() && !participants.includes(newName.trim())) {
      setParticipants([...participants, newName.trim()])
      setNewName('')
    }
  }

  const removeParticipant = (index: number) => {
    setParticipants(participants.filter((_, i) => i !== index))
  }

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const fileName = file.name.toLowerCase()
    const isCSV = fileName.endsWith('.csv')
    const isExcel = fileName.endsWith('.xlsx') || fileName.endsWith('.xls')

    if (!isCSV && !isExcel) {
      alert('CSVまたはExcelファイルを選択してください。')
      return
    }

    const reader = new FileReader()

    if (isCSV) {
      reader.onload = (e) => {
        const text = e.target?.result as string
        const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0)
        
        // CSVの各行から名前を抽出（カンマ区切り、最初の列を名前として扱う）
        const names: string[] = []
        lines.forEach(line => {
          // カンマで分割し、最初の列を取得
          const columns = line.split(',').map(col => col.trim().replace(/^"|"$/g, ''))
          if (columns[0] && columns[0].length > 0) {
            names.push(columns[0])
          }
        })

        if (names.length > 0) {
          // 重複を除去して追加
          const uniqueNames = [...new Set([...participants, ...names])]
          setParticipants(uniqueNames)
          alert(`${names.length}人の参加者を追加しました。`)
        } else {
          alert('有効な名前が見つかりませんでした。')
        }
      }
      reader.readAsText(file, 'UTF-8')
    } else if (isExcel) {
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer)
          const workbook = XLSX.read(data, { type: 'array' })
          
          // 最初のシートを取得
          const firstSheetName = workbook.SheetNames[0]
          const worksheet = workbook.Sheets[firstSheetName]
          
          // シートをJSON形式に変換
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 })
          
          // 各行から名前を抽出
          // 2列の場合は連結してフルネームにする、1列の場合はそのまま使用
          const names: string[] = []
          jsonData.forEach((row: any) => {
            if (Array.isArray(row)) {
              const col1 = row[0] ? String(row[0]).trim() : ''
              const col2 = row[1] ? String(row[1]).trim() : ''
              
              if (col1.length > 0) {
                // 2列目も存在する場合は連結
                if (col2.length > 0) {
                  names.push(`${col1} ${col2}`)
                } else {
                  // 1列のみの場合はそのまま使用
                  names.push(col1)
                }
              }
            }
          })

          if (names.length > 0) {
            // 重複を除去して追加
            const uniqueNames = [...new Set([...participants, ...names])]
            setParticipants(uniqueNames)
            alert(`${names.length}人の参加者を追加しました。`)
          } else {
            alert('有効な名前が見つかりませんでした。')
          }
        } catch (error) {
          console.error('Excelファイルの読み込みエラー:', error)
          alert('Excelファイルの読み込みに失敗しました。')
        }
      }
      reader.readAsArrayBuffer(file)
    }

    // ファイル入力をリセット
    event.target.value = ''
  }

  const startSpin = () => {
    if (participants.length === 0) {
      alert('参加者を追加してください')
      return
    }

    // 全リールを回転開始
    setIsSpinning([true, true])
    setReelStopped([false, false])
    
    const itemHeight = 100
    const totalHeight = participants.length * itemHeight
    
    // 各リールの初期位置を設定
    const newPositions = [
      Math.random() * totalHeight,
      Math.random() * totalHeight,
    ]
    
    setReelPositions(newPositions)
    initialPositionsRef.current = newPositions
    startTimeRef.current = Date.now()
    
    // アニメーションループを開始
    const animate = () => {
      if (!isSpinning.some(spinning => spinning)) {
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current)
        }
        return
      }
      
      const elapsed = Date.now() - startTimeRef.current
      const speed = 20 // ピクセル/フレーム
      
      setReelPositions(prev => {
        const itemHeight = 100
        const totalHeight = participants.length * itemHeight
        return prev.map((pos, index) => {
          if (isSpinning[index] && !reelStopped[index]) {
            const newPos = pos + speed
            // 1サイクルを超えたら最初に戻す
            return newPos >= totalHeight * 5 ? newPos - totalHeight * 5 : newPos
          }
          return pos
        })
      })
      
      animationFrameRef.current = requestAnimationFrame(animate)
    }
    
    animate()
  }

  const stopReel = (reelIndex: number) => {
    if (!isSpinning[reelIndex] || reelStopped[reelIndex]) return

    // ランダムに当選者を選ぶ
    const randomIndex = Math.floor(Math.random() * participants.length)
    const itemHeight = 100
    const totalHeight = participants.length * itemHeight
    const windowHeight = 300 // スロットウィンドウの高さ（.slot-reel-frame の高さ）
    const padding = 15 // .slot-reel-frame の padding
    
    // extendedParticipantsは5回繰り返されているので、最大5サイクル分まで使用可能
    // ただし、最後のサイクルは表示範囲を考慮して使わない（安全マージン）
    const maxCycles = 5
    const maxSafePosition = totalHeight * (maxCycles - 1) // 4サイクル目まで安全に使用可能
    
    // スロットウィンドウの中央位置（.slot-reel-frame の上端からの距離）
    const windowCenter = windowHeight / 2 // 150px
    
    // .slot-reel-content は .slot-reel-frame の中にあり、padding: 15px がある
    // コンテンツの上端は .slot-reel-frame の上端から 15px 下の位置
    // スロットウィンドウの中央（150px）は、コンテンツの上端から見ると 150px - 15px = 135px
    // 30px上にずらすため、105pxにする（25px + 5px）
    // さらに200px上にずらすため、-95pxにする
    const targetCenter = windowCenter - padding - 30 - 200 // -95px（コンテンツの上端からの距離）
    
    // 選択項目の上端が同じy座標で止まるように計算
    // 目標：選択項目の上端が targetTop に来るようにする
    const targetTop = targetCenter - itemHeight / 2 // 選択項目の上端の目標位置
    
    // 現在の位置を取得
    const currentPosition = reelPositions[reelIndex]
    
    // 選択項目の上端が targetTop に来るために必要な finalPosition を計算
    // 現在の位置から下向き（正の方向）に移動して目標位置に到達できるようにする
    // 各サイクルで選択項目が targetTop に来る位置を計算し、現在の位置より大きく、かつ範囲内のものを選ぶ
    
    let finalPosition = 0
    let found = false
    
    // 2サイクル目から4サイクル目までを試す（安全な範囲内）
    for (let cycle = 2; cycle <= 4; cycle++) {
      const selectedItemTop = cycle * totalHeight + randomIndex * itemHeight
      const candidatePosition = selectedItemTop - targetTop
      
      // 現在の位置より大きく、かつ範囲内の場合
      if (candidatePosition > currentPosition && candidatePosition <= maxSafePosition) {
        finalPosition = candidatePosition
        found = true
        break
      }
    }
    
    // 見つからなかった場合（現在の位置が非常に大きい場合）、最小限のサイクルを使用
    if (!found) {
      // 現在の位置から1サイクル分だけ進んだ位置で、選択項目がtargetTopに来るようにする
      const nextCycle = Math.ceil((currentPosition + totalHeight) / totalHeight)
      const safeCycle = Math.min(nextCycle, 4) // 最大4サイクル目まで
      const selectedItemTop = safeCycle * totalHeight + randomIndex * itemHeight
      finalPosition = selectedItemTop - targetTop
      
      // 範囲チェック：maxSafePositionを超えないようにする
      if (finalPosition > maxSafePosition) {
        // 4サイクル目の最後の項目を使用
        const lastItemTop = 4 * totalHeight + (participants.length - 1) * itemHeight
        finalPosition = lastItemTop - targetTop
      }
    }
    
    // finalPositionから実際に表示される位置を逆算して、正しいrandomIndexを計算
    // インジケーターの実際の位置を考慮する必要がある
    // インジケーターの中央位置：margin-top: 100px、高さ: 100px
    // スロットウィンドウの上端からの距離で、中央は150px
    // コンテンツの上端からの距離に変換（padding: 15pxを考慮）
    const indicatorCenter = 150 - padding // 135px（コンテンツの上端からの距離）
    
    // translateY(-finalPosition)で移動後、インジケーターの中央（135px）に来るアイテムの位置を計算
    // アイテムの中央がインジケーターの中央に来るように設定されている
    // つまり: itemCenter - finalPosition = indicatorCenter
    // よって: itemCenter = finalPosition + indicatorCenter
    // itemCenter = itemTop + itemHeight / 2 なので
    // itemTop = itemCenter - itemHeight / 2 = finalPosition + indicatorCenter - itemHeight / 2
    const actualItemTop = finalPosition + indicatorCenter - itemHeight / 2
    
    // actualItemTopから、どのサイクルのどのインデックスかを直接計算
    // actualItemTopは、extendedParticipants内でのアイテムの上端位置（コンテンツの上端からの距離）
    // これをtotalHeightで割ると、サイクル数とサイクル内の位置が分かる
    const cycleNumber = Math.floor(actualItemTop / totalHeight)
    const positionInCycle = actualItemTop - (cycleNumber * totalHeight)
    
    // サイクル内でのインデックスを計算（itemHeightで割る）
    // Math.floorを使用して、より正確に計算
    const indexInCycle = Math.floor(positionInCycle / itemHeight)
    
    // 実際に表示されるインデックス（participants配列のインデックス）
    // indexInCycleが負の値になる可能性があるため、正の値に調整
    const adjustedIndex = indexInCycle < 0 ? indexInCycle + participants.length : indexInCycle
    const actualSelectedIndex = adjustedIndex % participants.length
    
    // リールを停止（下向きの回転を維持したまま目標位置に到達）
    const newPositions = [...reelPositions]
    newPositions[reelIndex] = finalPosition
    setReelPositions(newPositions)

    const newIsSpinning = [...isSpinning]
    newIsSpinning[reelIndex] = false
    setIsSpinning(newIsSpinning)

    const newStopped = [...reelStopped]
    newStopped[reelIndex] = true
    setReelStopped(newStopped)

    const newSelected = [...selectedIndices]
    newSelected[reelIndex] = actualSelectedIndex
    setSelectedIndices(newSelected)
  }
  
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
    setParticipants(['田中太郎', '佐藤花子', '鈴木一郎', '高橋美咲', '伊藤健太'])
    setReelPositions([0, 0])
    setIsSpinning([false, false])
    setReelStopped([false, false])
    setSelectedIndices([0, 0])
  }

  // 参加者リストを複数回繰り返してスクロール効果を作る
  const extendedParticipants = [...participants, ...participants, ...participants, ...participants, ...participants]

  // 両方のリールが停止したかチェック
  const allStopped = reelStopped.every(stopped => stopped)

  return (
    <div className="app">
      <h1>🎰 Slot Chance 🎰</h1>
      
      <div className="container">
        <div className="input-section">
          <h2>参加者を追加</h2>
          <div className="input-group">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addParticipant()}
              placeholder="名前を入力"
              className="name-input"
            />
            <button onClick={addParticipant} className="add-button">
              追加
            </button>
          </div>

          <div className="file-upload-section">
            <label htmlFor="file-upload" className="file-upload-label">
              <span className="file-upload-icon">📁</span>
              CSV/Excelファイルから参加者を追加
            </label>
            <input
              id="file-upload"
              type="file"
              accept=".csv,.xlsx,.xls"
              onChange={handleFileUpload}
              className="file-upload-input"
            />
            <p className="file-upload-hint">
              CSV形式：1行に1名、またはカンマ区切りで最初の列が名前
            </p>
          </div>

          {participants.length > 0 && (
            <div className="participants-list">
              <h3 
                onClick={() => setIsParticipantsExpanded(!isParticipantsExpanded)}
                className="participants-list-header"
                style={{ cursor: 'pointer' }}
              >
                参加者一覧 ({participants.length}人) {isParticipantsExpanded ? '▼' : '▶'}
              </h3>
              {isParticipantsExpanded && (
                <div className="participants">
                  {participants.map((name, index) => (
                    <div key={index} className="participant-tag">
                      {name}
                      <button
                        onClick={() => removeParticipant(index)}
                        className="remove-button"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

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
                    <div
                      className="slot-reel-content"
                      style={{
                        transform: `translateY(-${reelPositions[reelIndex]}px)`,
                        transition: isSpinning[reelIndex] && !reelStopped[reelIndex]
                          ? 'none'
                          : `transform 0.5s cubic-bezier(0.17, 0.67, 0.12, 0.99)`,
                      }}
                    >
                      {participants.length > 0 ? (
                        extendedParticipants.map((name, index) => (
                          <div key={index} className="slot-reel-item">
                            {name}
                          </div>
                        ))
                      ) : (
                        <div className="slot-reel-item empty">参加者を追加</div>
                      )}
                    </div>
                  </div>
                  <div className="reel-indicator"></div>
                  <button
                    onClick={() => stopReel(reelIndex)}
                    disabled={!isSpinning[reelIndex] || reelStopped[reelIndex]}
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
                  disabled={isSpinning.some(spinning => spinning) || participants.length === 0}
                  className="casino-spin-button"
                >
                  <span className="spin-text">START</span>
                </button>
              </div>
            </div>
          </div>

          {participants.length > 0 && (
            <button onClick={reset} className="reset-button">
              リセット
            </button>
          )}

          {allStopped && (
            <div className="winner-section">
              <div className="winner-card">
                <h2>🎊 当選者 🎊</h2>
                <div className="winner-names">
                  <div className="winner-name">{participants[selectedIndices[0]]}さん</div>
                  <div className="winner-separator">×</div>
                  <div className="winner-name">{participants[selectedIndices[1]]}さん</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default App
