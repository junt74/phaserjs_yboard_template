# **🤖 CursorIDE セットアップ指示書**

## **🎯 プロジェクトのゴール**

Vite (TypeScript) \+ PhaserJS \+ Cannon-es を使用した、Y-BOARD風ゲーム開発環境を構築する。

## **🛠️ セットアップ手順**

### **1\. Viteプロジェクトの初期化**

まず、Viteを使ってTypeScriptベースのプロジェクトを作成します。  
ターミナルで以下のコマンドを実行してください。  
\# 'my-yboard-game' の部分は好きなプロジェクト名に変更してください  
npm create vite@latest my-yboard-game \-- \--template vanilla-ts  
cd my-yboard-game

### **2\. 依存関係のインストール**

Phaser (描画・ゲームエンジン) と Cannon-es (3D物理演算) をインストールします。

npm install phaser cannon-es

### **3\. 不要なファイルの削除**

Viteテンプレートにデフォルトで含まれる不要なファイルを削除します。

* src/counter.ts  
* src/style.css (または内容を空にする)  
* public/vite.svg

### **4\. index.html の編集**

index.html を編集し、Phaserゲームの描画エリアを準備します。

\<\!-- index.html \--\>  
\<\!doctype html\>  
\<html lang="en"\>  
  \<head\>  
    \<meta charset="UTF-8" /\>  
    \<meta name="viewport" content="width=device-width, initial-scale=1.0" /\>  
    \<title\>Phaser \+ Cannon-es\</title\>  
    \<style\>  
      /\* 画面全体にゲームを表示するための最小限のCSS \*/  
      body {  
        margin: 0;  
        background-color: \#000;  
        overflow: hidden; /\* スクロールバーを消す \*/  
      }  
    \</style\>  
  \</head\>  
  \<body\>  
    \<\!-- Phaserはこのスクリプトから自動的にCanvasを挿入します \--\>  
    \<script type="module" src="/src/main.ts"\>\</script\>  
  \</body\>  
\</html\>

### **5\. src/main.ts の作成 (Phaser \+ Cannon-es 連携)**

src/main.ts を以下の内容で作成します。これがプロジェクトのメインファイルとなります。  
Phaserのシーン内でCannon-esの物理演算を動かし、その結果をPhaserのスプライトに（疑似3D投影して）反映させる最小限のコードです。  
// src/main.ts  
import Phaser from 'phaser'  
import \* as CANNON from 'cannon-es'

// \--- 1\. 3D物理エンジンのセットアップ \---  
const physicsWorld \= new CANNON.World({  
  gravity: new CANNON.Vec3(0, 0, \-10), // Z軸奥から手前に重力（Y-BOARD風）  
})  
const physicsTimeStep \= 1 / 60 // 物理演算のステップ時間 (60fps)

// \--- 2\. 2D描画 (Phaser) のセットアップ \---  
class GameScene extends Phaser.Scene {  
  private cannonBodies: CANNON.Body\[\] \= \[\]  
  private phaserSprites: Phaser.GameObjects.Sprite\[\] \= \[\]

  // 仮想カメラ（視点）の設定  
  private cameraDistance \= 300 // 視点から投影面(スクリーン)までの距離

  preload() {  
    // Y-BOARD風のスプライト画像を読み込む（例: アフターバーナーの敵機）  
    // ここではPhaser標準のデバッグ用スプライトを使います  
    this.load.image('enemy', '\[https://labs.phaser.io/assets/sprites/space-baddie.png\](https://labs.phaser.io/assets/sprites/space-baddie.png)')  
  }

  create() {  
    // 画面の中心座標を取得  
    const { width, height } \= this.scale

    // 物理空間にオブジェクト（敵機）を追加するデモ  
    // 1秒ごとに新しい敵機を奥から発進させる  
    this.time.addEvent({  
      delay: 1000,  
      loop: true,  
      callback: () \=\> {  
        // 1\. 物理オブジェクト (Cannon-es) を作成  
        const body \= new CANNON.Body({  
          mass: 1,  
          // 初期位置: Z軸の奥深く、X軸/Y軸はランダム  
          position: new CANNON.Vec3(  
            Phaser.Math.Between(-width / 2, width / 2),  
            Phaser.Math.Between(-height / 2, height / 2),  
            \-1000 // Z軸の奥  
          ),  
          // 初速: 手前（Z+方向）に向かってくる  
          velocity: new CANNON.Vec3(0, 0, 300),  
        })  
        body.addShape(new CANNON.Sphere(10)) // 簡易的な衝突判定 (球)  
        physicsWorld.addBody(body)  
        this.cannonBodies.push(body)

        // 2\. 描画オブジェクト (Phaser) を作成  
        // 初期位置は(0,0)でOK (updateで同期するため)  
        const sprite \= this.add.sprite(0, 0, 'enemy')  
        this.phaserSprites.push(sprite)  
      },  
    })  
  }

  update(time: number, delta: number) {  
    // \--- 3\. 物理演算の更新 \---  
    physicsWorld.step(this.physicsTimeStep, delta / 1000\)

    // \--- 4\. 物理 \-\> 描画 への投影ループ \---  
    const screenCenterX \= this.scale.width / 2  
    const screenCenterY \= this.scale.height / 2

    for (let i \= this.cannonBodies.length \- 1; i \>= 0; i--) {  
      const body \= this.cannonBodies\[i\]  
      const sprite \= this.phaserSprites\[i\]

      const z \= body.position.z

      // Z座標（奥行き）に基づいてスケールを計算 (透視投影)  
      const scale \= this.cameraDistance / (this.cameraDistance \- z)

      // 画面外（奥や手前過ぎる）のオブジェクトは破棄  
      if (scale \< 0 || z \> this.cameraDistance) {  
        physicsWorld.removeBody(body)  
        this.cannonBodies.splice(i, 1\)  
        sprite.destroy()  
        this.phaserSprites.splice(i, 1\)  
        continue  
      }

      // 投影計算 (3D座標 \-\> 2Dスクリーン座標)  
      sprite.x \= screenCenterX \+ body.position.x \* scale  
      sprite.y \= screenCenterY \- body.position.y \* scale // PhaserのY軸は下向き  
      sprite.setScale(scale)

      // Z座標（奥）にあるものほど後ろに描画する  
      sprite.setDepth(scale)  
    }  
  }  
}

// Phaserゲームの設定  
const config: Phaser.Types.Core.GameConfig \= {  
  type: Phaser.AUTO, // WebGL優先  
  width: window.innerWidth, // 画面幅  
  height: window.innerHeight, // 画面高さ  
  scene: \[GameScene\],  
  backgroundColor: '\#000033', // 濃い青  
}

// ゲームの起動  
new Phaser.Game(config)

### **6\. 開発サーバーの起動**

ターミナルで以下のコマンドを実行します。

npm run dev

ブラウザで表示されたURL（例: http://localhost:5173）を開いてください。  
画面奥から敵機（space-baddie.png）が手前に向かって飛んでくる、Y-BOARD風の疑似3D描画が確認できるはずです。

### **7\. CursorIDEでの次のステップ**

* このファイル (setup\_guide.md) に書かれている src/main.ts のコードを main.ts ファイルとして保存・実行してください。  
* main.ts をAIに読み込ませ、「プレイヤー機をキー入力で操作できるようにしてください」や「この投影計算に回転も加えてください」と指示して開発を進めてください。