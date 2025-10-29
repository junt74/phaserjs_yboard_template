import Phaser from 'phaser'
import * as CANNON from 'cannon-es'

// --- 1. 3D物理エンジンのセットアップ ---
const physicsWorld = new CANNON.World({
  gravity: new CANNON.Vec3(0, 0, -10), // Z軸の奥→手前方向に重力（Y-BOARD風）
})
const physicsTimeStep = 1 / 60 // 物理演算のステップ時間 (60fps)

// --- 2. 2D描画 (Phaser) のセットアップ ---
class GameScene extends Phaser.Scene {
  private cannonBodies: CANNON.Body[] = []
  private phaserSprites: Phaser.GameObjects.Sprite[] = []

  // 仮想カメラ（視点）の設定
  private cameraDistance = 300 // 視点から投影面(スクリーン)までの距離

  preload() {
    // 敵機スプライト
    this.load.image(
      'enemy',
      'https://labs.phaser.io/assets/sprites/space-baddie.png'
    )
  }

  create() {
    // 画面の中心座標を取得（ランダム初期位置の範囲計算に利用）
    const { width, height } = this.scale

    // 物理空間にオブジェクト（敵機）を追加するデモ
    // 1秒ごとに新しい敵機を奥から発進させる
    this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => {
        // 1. 物理オブジェクト (Cannon-es) を作成
        const body = new CANNON.Body({
          mass: 1,
          // 初期位置: Z軸の奥深く、X軸/Y軸はランダム
          position: new CANNON.Vec3(
            Phaser.Math.Between(-width / 2, width / 2),
            Phaser.Math.Between(-height / 2, height / 2),
            -1000 // Z軸の奥
          ),
          // 初速: 手前（Z+方向）に向かってくる
          velocity: new CANNON.Vec3(0, 0, 300),
        })
        body.addShape(new CANNON.Sphere(10)) // 簡易的な衝突判定 (球)
        physicsWorld.addBody(body)
        this.cannonBodies.push(body)

        // 2. 描画オブジェクト (Phaser) を作成
        const sprite = this.add.sprite(0, 0, 'enemy')
        this.phaserSprites.push(sprite)
      },
    })
  }

  update(_time: number, delta: number) {
    // --- 3. 物理演算の更新 ---
    physicsWorld.step(physicsTimeStep, delta / 1000)

    // --- 4. 物理 -> 描画 への投影ループ ---
    const screenCenterX = this.scale.width / 2
    const screenCenterY = this.scale.height / 2

    for (let i = this.cannonBodies.length - 1; i >= 0; i--) {
      const body = this.cannonBodies[i]
      const sprite = this.phaserSprites[i]

      const z = body.position.z

      // Z座標（奥行き）に基づいてスケールを計算 (透視投影)
      const scale = this.cameraDistance / (this.cameraDistance - z)

      // 画面外（奥や手前過ぎる）のオブジェクトは破棄
      if (scale < 0 || z > this.cameraDistance) {
        physicsWorld.removeBody(body)
        this.cannonBodies.splice(i, 1)
        sprite.destroy()
        this.phaserSprites.splice(i, 1)
        continue
      }

      // 投影計算 (3D座標 -> 2Dスクリーン座標)
      sprite.x = screenCenterX + body.position.x * scale
      sprite.y = screenCenterY - body.position.y * scale // PhaserのY軸は下向き
      sprite.setScale(scale)

      // Z座標（奥）にあるものほど後ろに描画する
      sprite.setDepth(scale)
    }
  }
}

// Phaserゲームの設定
const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO, // WebGL優先
  width: window.innerWidth, // 画面幅
  height: window.innerHeight, // 画面高さ
  scene: [GameScene],
  backgroundColor: '#000033', // 濃い青
}

// ゲームの起動
new Phaser.Game(config)
